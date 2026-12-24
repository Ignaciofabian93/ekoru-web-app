import { NextResponse, type NextRequest } from "next/server";
import {
  COUNTRY_COOKIE,
  hasCountry,
  hasLocale,
  LANGUAGE_COOKIE,
  type SupportedLanguage,
} from "@/constants/settings";
import {
  languageOf,
  negotiateLocale,
  parseAcceptLanguage,
  resolveLocale,
} from "@/i18n/locale";
import { FEATURES } from "@/constants/features";
import { COOKIE_MAX_AGE_SECONDS, SESSION_COOKIES } from "@/utils/cookies";

/**
 * Routes a disabled feature owns, evaluated AFTER the leading `/[lang]` segment
 * is stripped. Blocking here (rather than only hiding the links) is what makes
 * a switched-off capability unreachable by typing its URL — and it costs one
 * line to bring back when the flag flips. See `constants/features.ts`.
 */
const DISABLED_PATTERNS: RegExp[] = [
  ...(FEATURES.cart.available
    ? []
    : FEATURES.serviceQuotes.available
      ? // Quote payments return through /cart/confirmation (the gateway's one
        // return page), so it stays open while the rest of the cart is off.
        [/^\/cart\/?$/, /^\/cart\/checkout(\/|$)/]
      : [/^\/cart(\/|$)/]),
  ...(FEATURES.community.available ? [] : [/^\/community(\/|$)/]),
  ...(FEATURES.blog.available ? [] : [/^\/blog(\/|$)/]),
];

// Patterns evaluated AFTER the leading `/[lang]` segment is stripped.
const PROTECTED_PATTERNS: RegExp[] = [
  /^\/profile(\/|$)/,
  /^\/cart\/checkout(\/|$)/,
  /^\/cart\/confirmation(\/|$)/,
  /^\/publish(\/|$)/,
];

/**
 * A leading segment that is a language tag but not a shipped locale as
 * written: a link from before locales carried a region (`/es/...`), the wrong
 * case (`/es-cl/...`), or a variant we don't ship (`/es-MX/...`).
 */
const LANGUAGE_TAG_SEGMENT = /^[a-z]{2}([-_][a-z]{2})?$/i;

/**
 * Headers carrying the visitor's ISO country, in priority order. Which one (if
 * any) is present depends on what fronts the container — Cloudflare adds
 * `cf-ipcountry` to every proxied request; nginx needs the GeoIP2 module. When
 * none are set, detection degrades to the browser's Accept-Language.
 */
const COUNTRY_HEADERS = [
  "cf-ipcountry", // Cloudflare
  "x-vercel-ip-country", // Vercel
  "cloudfront-viewer-country", // AWS CloudFront
  "x-geo-country", // nginx GeoIP2 / custom reverse proxy
] as const;

// Cloudflare sends XX when the IP can't be resolved and T1 for Tor exit nodes.
const UNKNOWN_COUNTRIES = new Set(["XX", "T1"]);

/**
 * The visitor's market: the country resolved from their location on first
 * contact wins (see `useLocaleDetection`), then whatever the edge reports about
 * their IP. `null` when neither is available.
 */
function getCountry(request: NextRequest): string | null {
  const saved = request.cookies.get(COUNTRY_COOKIE)?.value?.trim().toUpperCase() ?? "";
  if (hasCountry(saved)) return saved;

  for (const header of COUNTRY_HEADERS) {
    const value = request.headers.get(header)?.trim().toUpperCase();
    if (value && !UNKNOWN_COUNTRIES.has(value)) return value;
  }
  return null;
}

/**
 * Seeds the market cookie on first contact so a guest's search results are
 * scoped to where they actually are instead of the `CL` default. Skipped once
 * the cookie holds a real choice, and for countries outside the served markets
 * (a visitor from Mexico keeps falling back to the default).
 *
 * Attributes mirror `utils/cookies.ts` so the client's own write overwrites
 * this value in place rather than creating a second cookie of the same name.
 */
function seedCountry(
  request: NextRequest,
  response: NextResponse,
  country: string | null,
): NextResponse {
  const saved = request.cookies.get(COUNTRY_COOKIE)?.value?.trim().toUpperCase() ?? "";
  if (hasCountry(saved)) return response;
  if (!country || !hasCountry(country)) return response;

  response.cookies.set(COUNTRY_COOKIE, country, {
    path: "/",
    maxAge: COOKIE_MAX_AGE_SECONDS,
    sameSite: "lax",
  });
  return response;
}

/** The locale the visitor saved, read leniently: cookies set before locales carried a region hold a bare language (`es`). */
function getSavedLocale(
  request: NextRequest,
  country: string | null,
): SupportedLanguage | null {
  return resolveLocale(request.cookies.get(LANGUAGE_COOKIE)?.value ?? "", country);
}

function getLocale(request: NextRequest, country: string | null): SupportedLanguage {
  // An explicit choice always wins over anything we infer.
  const saved = getSavedLocale(request, country);
  if (saved) return saved;

  // The browser's own preference decides the language; where the visitor is
  // only picks the variant when the browser doesn't (`es` in Argentina is
  // `es-AR`), and the language when it names nothing we ship.
  return negotiateLocale(
    parseAcceptLanguage(request.headers.get("Accept-Language")),
    country,
  );
}

/**
 * The locale an outdated prefix stands for, or `null` when the segment isn't a
 * language we ship. The prefix keeps its language; for the region, a saved
 * choice in that language wins (`/es/...` with `es-AR` saved stays Argentine).
 */
function getLocaleForPrefix(
  request: NextRequest,
  segment: string,
  country: string | null,
): SupportedLanguage | null {
  if (!LANGUAGE_TAG_SEGMENT.test(segment)) return null;
  const resolved = resolveLocale(segment, country);
  if (!resolved) return null;
  if (resolved.toLowerCase() === segment.replace("_", "-").toLowerCase()) return resolved;

  const saved = getSavedLocale(request, country);
  return saved && languageOf(saved) === languageOf(resolved) ? saved : resolved;
}

/** Redirect headers: the target depends on who's asking, so an edge cache must not replay it for the next visitor. */
function varyByVisitor(response: NextResponse): NextResponse {
  response.headers.set("Vary", "Cookie, Accept-Language, CF-IPCountry");
  return response;
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  // Resolved once and threaded through: every branch seeds the market cookie,
  // since plenty of visitors land straight on `/en-US/...` from search or a shared
  // link and never pass through the redirect below.
  const country = getCountry(request);

  const segments = pathname.split("/");
  const maybeLang = segments[1] ?? "";
  const hasLangPrefix = hasLocale(maybeLang);

  if (!hasLangPrefix) {
    // An outdated prefix is swapped rather than prefixed, so old links and
    // bookmarks still open the page they point at (`/es/stores` → `/es-CL/stores`).
    const replacement = getLocaleForPrefix(request, maybeLang, country);
    if (replacement) {
      segments[1] = replacement;
      request.nextUrl.pathname = segments.join("/");
    } else {
      request.nextUrl.pathname = `/${getLocale(request, country)}${pathname}`;
    }
    const redirect = varyByVisitor(NextResponse.redirect(request.nextUrl));
    return seedCountry(request, redirect, country);
  }

  const rest = `/${segments.slice(2).join("/")}`;

  // A route behind a switched-off feature doesn't exist for now: send the
  // visitor home rather than to a page whose controls are all disabled.
  if (DISABLED_PATTERNS.some((rx) => rx.test(rest))) {
    const home = request.nextUrl.clone();
    home.pathname = `/${maybeLang}`;
    home.search = "";
    return seedCountry(request, NextResponse.redirect(home), country);
  }

  const isProtected = PROTECTED_PATTERNS.some((rx) => rx.test(rest));
  if (!isProtected) return seedCountry(request, NextResponse.next(), country);

  // Either cookie is enough: if only `refreshToken` is present, the axios
  // client will exchange it for a fresh `token` on the first 401.
  const hasSession = SESSION_COOKIES.some((name) => request.cookies.has(name));
  if (hasSession) return seedCountry(request, NextResponse.next(), country);

  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = `/${maybeLang}/login`;
  loginUrl.search = "";
  loginUrl.searchParams.set("redirectTo", pathname + search);
  return seedCountry(request, NextResponse.redirect(loginUrl), country);
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};

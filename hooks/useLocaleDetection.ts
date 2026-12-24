"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

import { COUNTRY_COOKIE, LANGUAGE_COOKIE } from "@/constants/settings";
import { getCountryFromCoordinates } from "@/constants/country-locations";
import { negotiateLocale } from "@/i18n/locale";
import { useCountry } from "@/hooks/useCountry";
import { getCookie, setCookie } from "@/utils/cookies";

/**
 * `getCurrentPosition`'s timeout starts ticking while the browser's permission
 * prompt is still on screen, so the budget has to cover a person noticing the
 * prompt and answering it — not just the lookup. Mirrors the reasoning in
 * `features/recycle/hooks/useUserLocation`.
 */
const PROMPT_TIMEOUT_MS = 60000;

/**
 * Street-level accuracy buys nothing when the answer is a country, and the
 * coarse wifi/IP fix comes back far faster. A day-old fix is just as good.
 */
const GEO_OPTIONS: PositionOptions = {
  enableHighAccuracy: false,
  maximumAge: 24 * 60 * 60 * 1000,
  timeout: PROMPT_TIMEOUT_MS,
};

/**
 * The locale for this visitor, negotiated exactly as the proxy does from the
 * Accept-Language header: the browser's languages decide, and the country only
 * picks the regional variant (or the language, when the browser names nothing
 * we ship).
 */
function preferredLocaleFor(country: string | null): string {
  if (typeof navigator === "undefined") return negotiateLocale([], country);
  const languages = navigator.languages?.length
    ? navigator.languages
    : [navigator.language ?? ""];
  return negotiateLocale(languages, country);
}

/**
 * Settles the locale for a first-time visitor once we know where they are.
 *
 * Runs once per visitor: it asks for the geolocation permission, resolves the
 * fix to a country and switches to that country's variant of the browser's
 * language (also seeding the market cookie when we serve that country).
 * Denied, dismissed, unsupported or unresolvable all fall back to the country
 * the proxy inferred from the request, if any.
 *
 * Both outcomes write the language cookie, which is also what an explicit pick
 * in the LanguageSwitcher writes — so the prompt never appears twice, and a
 * visitor who has chosen a language is never overridden.
 */
export function useLocaleDetection(): void {
  const router = useRouter();
  const pathname = usePathname();
  const [, changeCountry] = useCountry();

  useEffect(() => {
    if (getCookie(LANGUAGE_COOKIE)) return;

    let cancelled = false;

    const apply = (language: string, country?: string | null) => {
      if (cancelled) return;
      // No-ops for countries outside the served markets, which keep the default.
      if (country) changeCountry(country);
      setCookie(LANGUAGE_COOKIE, language);

      const segments = pathname.split("/");
      if (segments[1] === language) return;
      segments[1] = language; // swap the leading `/[lang]` segment
      router.replace(`${segments.join("/")}${window.location.search}`);
    };

    // The market cookie the proxy seeded from the edge's IP country, when it
    // could: the best guess at where the visitor is without asking.
    const fallback = () => apply(preferredLocaleFor(getCookie(COUNTRY_COOKIE)));

    if (typeof navigator === "undefined" || !navigator.geolocation) {
      fallback();
      return;
    }

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const country = getCountryFromCoordinates(coords.latitude, coords.longitude);
        if (!country) {
          fallback();
          return;
        }
        apply(preferredLocaleFor(country), country);
      },
      // Denied, position unavailable or timed out — all the same answer.
      fallback,
      GEO_OPTIONS,
    );

    return () => {
      cancelled = true;
    };
  }, [pathname, router, changeCountry]);
}

import { FEATURES } from "@/constants/features";
import {
  DEFAULT_LANGUAGE,
  DEFAULT_LOCALE_BY_LANGUAGE,
  SUPPORTED_LANGUAGES,
} from "@/constants/settings";

import { ENVIRONMENT } from "./environment";

/** The app's own origin per deployment, like the API origins in `endpoints.ts`. */
const ORIGINS: Record<string, string> = {
  production: "https://app.ekoru.cl",
  staging: "https://staging-app.ekoru.cl",
};

/**
 * Canonical origin for metadata, hreflang, the sitemap and robots. It follows
 * NEXT_PUBLIC_ENVIRONMENT because NEXT_PUBLIC_* values are fixed at build time
 * and the Docker build only receives that one. NEXT_PUBLIC_SITE_URL still
 * overrides it where the build can see it (`.env.local` in development).
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? ORIGINS[ENVIRONMENT] ?? ORIGINS.production
).replace(/\/$/, "");

export const SITE_NAME = "Ekoru";

/**
 * OpenGraph's `language_TERRITORY` form of a locale (`es_CL`). The locale itself
 * is already the BCP 47 tag hreflang and `<html lang>` want.
 */
export const ogLocale = (locale: string): string => locale.replace("-", "_");

/**
 * Public, indexable routes (relative to `/{lang}`). The empty string is the
 * locale home page. Private areas (auth, profile, cart) are intentionally
 * excluded from the sitemap and disallowed in robots.txt. Sections behind a
 * switched-off feature (`constants/features.ts`) are left out until it flips.
 */
export const PUBLIC_PATHS: readonly string[] = [
  "",
  "marketplace",
  "stores",
  "services",
  "publish",
  ...(FEATURES.community.available ? ["community"] : []),
  ...(FEATURES.blog.available ? ["blog"] : []),
  "recycle",
  "contact",
  "about-ekoru",
  "terms-and-conditions",
];

/** Path segments that must never be indexed (matched per-language in robots). */
export const PRIVATE_PATH_SEGMENTS = ["profile", "cart", "login", "register"] as const;

/** Builds an absolute URL for a given language + relative path. */
export const localizedUrl = (lang: string, path = ""): string => {
  const suffix = path ? `/${path}` : "";
  return `${SITE_URL}/${lang}${suffix}`;
};

/**
 * hreflang alternates for a relative path: one per locale, plus a bare
 * language entry (`es` → `es-CL`) so a Spanish speaker in a country we don't
 * ship a variant for is still pointed at Spanish, and x-default.
 */
export const buildLanguageAlternates = (path = ""): Record<string, string> => {
  const languages: Record<string, string> = {};
  for (const lang of SUPPORTED_LANGUAGES) {
    languages[lang] = localizedUrl(lang, path);
  }
  for (const [language, locale] of Object.entries(DEFAULT_LOCALE_BY_LANGUAGE)) {
    languages[language] = localizedUrl(locale, path);
  }
  languages["x-default"] = localizedUrl(DEFAULT_LANGUAGE, path);
  return languages;
};

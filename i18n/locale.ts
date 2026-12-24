import {
  DEFAULT_LANGUAGE,
  DEFAULT_LOCALE_BY_LANGUAGE,
  SUPPORTED_LANGUAGES,
  type BaseLanguage,
  type SupportedLanguage,
} from "@/constants/settings";
import { LANGUAGES_BY_COUNTRY } from "@/constants/language-data";

/**
 * Locale resolution. The proxy runs it on a visitor's Accept-Language header
 * and `useLocaleDetection` on `navigator.languages`, so both land the same
 * person on the same locale. Pure and dependency-free: it runs at the edge, on
 * the server and in the browser.
 */

/** Values of the API's GraphQL `Language` enum. */
export type ApiLanguage = "ES" | "EN" | "FR" | "PT";

const API_LANGUAGE: Record<BaseLanguage, ApiLanguage> = {
  es: "ES",
  en: "EN",
  fr: "FR",
  pt: "PT",
};

const BASE_LANGUAGES = new Set<string>(Object.keys(DEFAULT_LOCALE_BY_LANGUAGE));

const isBaseLanguage = (code: string): code is BaseLanguage => BASE_LANGUAGES.has(code);

const DEFAULT_API_LANGUAGE = API_LANGUAGE[DEFAULT_LANGUAGE.split("-")[0] as BaseLanguage];

const LOCALES_BY_LOWERCASE = new Map<string, SupportedLanguage>(
  SUPPORTED_LANGUAGES.map((locale) => [locale.toLowerCase(), locale]),
);

/** Lowercased language half of any tag: `es` for `es-CL`, `ES_ar` or `es`. */
export function languageOf(tag: string): string {
  return tag.trim().split(/[-_]/)[0]?.toLowerCase() ?? "";
}

/**
 * The API's `language` argument for a route locale. Bare and legacy codes
 * (`es`, from a cookie written before locales carried a region) map too, and
 * anything unrecognised gets the default locale's language.
 */
export function apiLanguage(tag: string | null | undefined): ApiLanguage {
  const language = languageOf(tag ?? "");
  return isBaseLanguage(language) ? API_LANGUAGE[language] : DEFAULT_API_LANGUAGE;
}

/** The shipped locale a tag names exactly, ignoring case and `_` for `-`. */
function exactLocale(tag: string): SupportedLanguage | null {
  return LOCALES_BY_LOWERCASE.get(tag.trim().replace("_", "-").toLowerCase()) ?? null;
}

/**
 * The variant of a language to use: the visitor's own country's when we ship
 * it (Spanish in Argentina is `es-AR`), otherwise the language's default.
 */
function localeForLanguage(
  language: BaseLanguage,
  country: string | null | undefined,
): SupportedLanguage {
  const regional = country ? exactLocale(`${language}-${country}`) : null;
  return regional ?? DEFAULT_LOCALE_BY_LANGUAGE[language];
}

/**
 * The shipped locale one tag points at, or `null` when its language isn't
 * shipped at all. An exact match wins (`es-AR`, `es-ar`); otherwise the
 * language decides and `country` picks the region, so `es` and `es-MX` land on
 * `es-CL`, or on `es-AR` for a visitor in Argentina.
 */
export function resolveLocale(
  tag: string,
  country?: string | null,
): SupportedLanguage | null {
  const exact = exactLocale(tag);
  if (exact) return exact;
  const language = languageOf(tag);
  return isBaseLanguage(language) ? localeForLanguage(language, country) : null;
}

/** Tags from an Accept-Language header, most preferred first. `q=0` means "not this one" and is dropped. */
export function parseAcceptLanguage(header: string | null | undefined): string[] {
  return (header ?? "")
    .split(",")
    .map((part, index) => {
      const [tag = "", ...params] = part.split(";");
      const q = params
        .map((param) => param.trim())
        .find((param) => param.startsWith("q="));
      const quality = q === undefined ? 1 : Number(q.slice(2));
      return { tag: tag.trim(), quality: Number.isNaN(quality) ? 0 : quality, index };
    })
    .filter((entry) => entry.tag && entry.tag !== "*" && entry.quality > 0)
    .sort((a, b) => b.quality - a.quality || a.index - b.index)
    .map((entry) => entry.tag);
}

/**
 * The UI locale for a visitor, from their language preferences (Accept-Language
 * or `navigator.languages`, most preferred first) and, when known, the country
 * they're in:
 *
 *  1. The first preference whose language we ship decides the language. A tag
 *     we ship exactly is used as is (`es-AR`). A bare or unshipped one (`es`,
 *     `es-MX`) takes a more specific preference of the same language listed
 *     after it (`es, es-AR;q=0.9`), else the country's variant, else the
 *     language's default.
 *  2. Nothing in the preferences is shipped: the country's first shipped
 *     language (a German browser in Brazil gets `pt-BR`).
 *  3. Otherwise {@link DEFAULT_LANGUAGE}.
 */
export function negotiateLocale(
  preferences: readonly string[],
  country?: string | null,
): SupportedLanguage {
  for (let index = 0; index < preferences.length; index++) {
    const tag = preferences[index];
    const exact = exactLocale(tag);
    if (exact) return exact;

    const language = languageOf(tag);
    if (!isBaseLanguage(language)) continue;

    const variant = preferences
      .slice(index + 1)
      .map(exactLocale)
      .find((locale) => locale !== null && languageOf(locale) === language);
    return variant ?? localeForLanguage(language, country);
  }

  const native = country ? (LANGUAGES_BY_COUNTRY[country.toUpperCase()] ?? []) : [];
  const spoken = native.find(isBaseLanguage);
  return spoken ? localeForLanguage(spoken, country) : DEFAULT_LANGUAGE;
}

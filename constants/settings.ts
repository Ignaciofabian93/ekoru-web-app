/**
 * UI locales the app ships, as BCP 47 `language-REGION` tags. The `[lang]`
 * route segment is always one of these, and every dictionary keeps one file per
 * locale (`locales/es-CL.json`, `locales/es-AR.json`, …) so wording can follow
 * the country, not just the language: Chile and Argentina both read Spanish,
 * but not the same Spanish.
 *
 * Adding one: append it here and to {@link LOCALE_NAMES}, then give every
 * `locales/` folder its file. The loaders' `satisfies` checks fail the build on
 * a missing loader, and `i18n/locales.test.ts` on a missing file or key.
 */
export const SUPPORTED_LANGUAGES = [
  "es-CL",
  "es-AR",
  "en-US",
  "en-CA",
  "fr-CA",
  "pt-BR",
] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const DEFAULT_LANGUAGE: SupportedLanguage = "es-CL";

/** The language half of a locale tag: `es` for `es-CL` and `es-AR` alike. */
export type BaseLanguage = SupportedLanguage extends `${infer L}-${string}` ? L : never;

/**
 * Where a language lands when nothing says which variant to use: a bare `es`
 * from the browser, or a region we don't ship yet such as `es-MX`.
 */
export const DEFAULT_LOCALE_BY_LANGUAGE: Record<BaseLanguage, SupportedLanguage> = {
  es: "es-CL",
  en: "en-US",
  fr: "fr-CA",
  pt: "pt-BR",
};

export const LANGUAGE_STORAGE_KEY = "app_language";
/** Cookie that persists the user's locale choice so middleware can read it server-side. */
export const LANGUAGE_COOKIE = "NEXT_LOCALE";

export const hasLocale = (locale: string): locale is SupportedLanguage =>
  (SUPPORTED_LANGUAGES as readonly string[]).includes(locale);

/** Each locale named in itself, as the language switcher lists it. */
const LOCALE_NAMES: Record<SupportedLanguage, string> = {
  "es-CL": "Español (Chile)",
  "es-AR": "Español (Argentina)",
  "en-US": "English (US)",
  "en-CA": "English (Canada)",
  "fr-CA": "Français (Canada)",
  "pt-BR": "Português (Brasil)",
};

export const LANGUAGES_AVAILABLE = SUPPORTED_LANGUAGES.map((code) => ({
  code,
  name: LOCALE_NAMES[code],
}));

export const CURRENCIES_SUPPORTED = [
  "ARS",
  "BOB",
  "BRL",
  "CAD",
  "CLP",
  "COP",
  "EUR",
  "GBP",
  "MXN",
  "PEN",
  "PYG",
  "USD",
  "UYU",
  "VES",
] as const;

export type Currency = (typeof CURRENCIES_SUPPORTED)[number];

export const DEFAULT_CURRENCY: Currency = "USD";
/** Cookie that persists the user's currency choice. */
export const CURRENCY_COOKIE = "ekoru_currency";

export const hasCurrency = (value: string): value is Currency =>
  (CURRENCIES_SUPPORTED as readonly string[]).includes(value);

/**
 * Market currency for each supported country. Product prices are stored in the
 * seller's market currency, so display formatting derives the currency from the
 * visitor's country unless the amount carries its own (e.g. cart lines).
 */
export const CURRENCY_BY_COUNTRY: Record<SupportedCountry, Currency> = {
  CL: "CLP",
  CA: "CAD",
  AR: "ARS",
  US: "USD",
};

/** Countries the marketplace serves (ISO 3166-1 alpha-2). Extend as markets open. */
export const SUPPORTED_COUNTRIES = ["CL", "CA", "AR", "US"] as const;
export type SupportedCountry = (typeof SUPPORTED_COUNTRIES)[number];

export const DEFAULT_COUNTRY: SupportedCountry = "CL";

/**
 * Cookie persisting the user's country choice. Read client-side and sent as the
 * required `country` arg on the `search` query so results are scoped to that
 * market (for guests and authenticated users alike).
 */
export const COUNTRY_COOKIE = "ekoru_country";

/**
 * Cookie persisting the comuna the visitor is exploring, shown in the header's
 * "Exploring in" picker. A cookie rather than localStorage so server-rendered
 * listings can scope to it later, the same way they read the country.
 */
export const EXPLORE_LOCATION_COOKIE = "ekoru_location";

/** Cookie persisting how far from that comuna the "near you" listings reach. */
export const EXPLORE_RADIUS_COOKIE = "ekoru_radius";

/**
 * The radii a visitor can pick, in km. Distances are measured between comuna
 * reference points, so the smallest step effectively means "my comuna only" in
 * a city, and the largest stays under the backend's 100 km cap.
 */
export const EXPLORE_RADIUS_OPTIONS_KM = [5, 10, 25, 50] as const;

export type ExploreRadiusKm = (typeof EXPLORE_RADIUS_OPTIONS_KM)[number];

export const DEFAULT_EXPLORE_RADIUS_KM: ExploreRadiusKm = 10;

const ALL_COUNTRY_NAMES: Record<string, string> = {
  CL: "Chile",
  CA: "Canada",
  AR: "Argentina",
  FR: "France",
  US: "United States",
};

export const COUNTRIES_AVAILABLE = SUPPORTED_COUNTRIES.map((code) => ({
  code,
  name: ALL_COUNTRY_NAMES[code] ?? code,
}));

export const hasCountry = (value: string): value is SupportedCountry =>
  (SUPPORTED_COUNTRIES as readonly string[]).includes(value);

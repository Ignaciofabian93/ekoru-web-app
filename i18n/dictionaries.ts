import "server-only";

import { type SupportedLanguage } from "@/constants/settings";

const dictionaries = {
  "es-CL": () => import("./locales/es-CL.json").then((m) => m.default),
  "es-AR": () => import("./locales/es-AR.json").then((m) => m.default),
  "en-US": () => import("./locales/en-US.json").then((m) => m.default),
  "en-CA": () => import("./locales/en-CA.json").then((m) => m.default),
  "fr-CA": () => import("./locales/fr-CA.json").then((m) => m.default),
  "pt-BR": () => import("./locales/pt-BR.json").then((m) => m.default),
} satisfies Record<SupportedLanguage, () => Promise<unknown>>;

export type Dictionary = Awaited<ReturnType<typeof getDictionary>>;

export const getDictionary = async (locale: SupportedLanguage) =>
  dictionaries[locale]() as Promise<{
    metadata: { title: string; description: string };
    nav: Record<string, string>;
    tabs: Record<string, string>;
    auth: Record<string, string>;
    common: Record<string, string>;
    profile: Record<string, string>;
    screens: Record<string, Record<string, string>>;
    home: Record<string, string>;
    marketplace: Record<string, string>;
    cart: Record<string, string>;
    publish: Record<string, string>;
    location: Record<string, string>;
  }>;

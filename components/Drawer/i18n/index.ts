import type { SupportedLanguage } from "@/constants/settings";

const loaders = {
  "es-CL": () => import("./locales/es-CL.json").then((m) => m.default),
  "es-AR": () => import("./locales/es-AR.json").then((m) => m.default),
  "en-US": () => import("./locales/en-US.json").then((m) => m.default),
  "en-CA": () => import("./locales/en-CA.json").then((m) => m.default),
  "fr-CA": () => import("./locales/fr-CA.json").then((m) => m.default),
  "pt-BR": () => import("./locales/pt-BR.json").then((m) => m.default),
} satisfies Record<SupportedLanguage, () => Promise<unknown>>;

export const NAMESPACE = "drawer";

export type DrawerDictionary = {
  header: string;
  sections: {
    account: string;
    explore: string;
    support: string;
    empty: string;
  };
  home: string;
  marketplace: string;
  stores: string;
  services: string;
  community: string;
  blog: string;
  upload: string;
  help: string;
  contact: string;
  termsAndConditions: string;
  aboutEKORU: string;
  profile: string;
  settings: string;
  orders: string;
  environmentalImpact: string;
  deals: string;
  /** Chip on rows whose page hasn't shipped yet. */
  comingSoon: string;
  logOut: string;
  logIn: string;
  a11y: { close: string };
  sellerType: Record<string, string>;
};

export const getDrawerDictionary = (lang: SupportedLanguage) =>
  loaders[lang]() as Promise<DrawerDictionary>;

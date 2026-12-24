import type { SupportedLanguage } from "@/constants/settings";
import type en from "./locales/en-US.json";

const loaders = {
  "es-CL": () => import("./locales/es-CL.json").then((m) => m.default),
  "es-AR": () => import("./locales/es-AR.json").then((m) => m.default),
  "en-US": () => import("./locales/en-US.json").then((m) => m.default),
  "en-CA": () => import("./locales/en-CA.json").then((m) => m.default),
  "fr-CA": () => import("./locales/fr-CA.json").then((m) => m.default),
  "pt-BR": () => import("./locales/pt-BR.json").then((m) => m.default),
} satisfies Record<SupportedLanguage, () => Promise<unknown>>;

export const NAMESPACE = "notifications";

export type NotificationsDictionary = typeof en;

type NestedKeyOf<T extends object> = {
  [K in keyof T & string]: T[K] extends object
    ? `${K}` | `${K}.${NestedKeyOf<T[K]>}`
    : `${K}`;
}[keyof T & string];

export type NotificationsKey = NestedKeyOf<NotificationsDictionary>;

export const getNotificationsDictionary = (lang: SupportedLanguage) =>
  loaders[lang]() as Promise<NotificationsDictionary>;

import type { SupportedLanguage } from "@/constants/settings";

/**
 * The listing date, e.g. "14 ago 2026". Shared by the summary's meta line and
 * the spec table, which show the same date in the same shape.
 */
export function formatDate(value: string | undefined, lang: SupportedLanguage): string {
  if (!value) return "";
  try {
    return new Intl.DateTimeFormat(lang, {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(value));
  } catch {
    return "";
  }
}

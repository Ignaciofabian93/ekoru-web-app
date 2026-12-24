import { describe, expect, it } from "vitest";

import {
  apiLanguage,
  negotiateLocale,
  parseAcceptLanguage,
  resolveLocale,
} from "./locale";

describe("parseAcceptLanguage", () => {
  it("orders tags by quality, keeping header order on ties", () => {
    expect(parseAcceptLanguage("en;q=0.8, es-AR, fr;q=0.8, es;q=0.9")).toEqual([
      "es-AR",
      "es",
      "en",
      "fr",
    ]);
  });

  it("drops wildcards, refusals (q=0) and empty parts", () => {
    expect(parseAcceptLanguage("*, de;q=0, , pt-BR;q=0.5")).toEqual(["pt-BR"]);
  });

  it("returns nothing for a missing header", () => {
    expect(parseAcceptLanguage(null)).toEqual([]);
    expect(parseAcceptLanguage("")).toEqual([]);
  });
});

describe("negotiateLocale", () => {
  it("uses a shipped locale exactly as the browser names it", () => {
    expect(negotiateLocale(["es-AR", "es"])).toBe("es-AR");
    expect(negotiateLocale(["pt-BR"])).toBe("pt-BR");
    expect(negotiateLocale(["en-CA"], "US")).toBe("en-CA");
  });

  it("matches regardless of case or separator", () => {
    expect(negotiateLocale(["es-ar"])).toBe("es-AR");
    expect(negotiateLocale(["fr_CA"])).toBe("fr-CA");
  });

  it("lets the browser pick the language even when the country speaks another", () => {
    expect(negotiateLocale(["en-US", "es"], "CL")).toBe("en-US");
    expect(negotiateLocale(["fr-FR"], "US")).toBe("fr-CA");
  });

  it("takes the country's variant for a bare language", () => {
    expect(negotiateLocale(["es"], "AR")).toBe("es-AR");
    expect(negotiateLocale(["en"], "CA")).toBe("en-CA");
    expect(negotiateLocale(["fr"], "CA")).toBe("fr-CA");
  });

  it("falls back to the language's default variant", () => {
    expect(negotiateLocale(["es"])).toBe("es-CL");
    expect(negotiateLocale(["es"], "US")).toBe("es-CL");
    expect(negotiateLocale(["en"], "CL")).toBe("en-US");
    expect(negotiateLocale(["pt-PT"])).toBe("pt-BR");
  });

  it("treats an unshipped region like a bare language", () => {
    expect(negotiateLocale(["es-MX"])).toBe("es-CL");
    expect(negotiateLocale(["es-MX"], "AR")).toBe("es-AR");
    expect(negotiateLocale(["en-GB"], "CA")).toBe("en-CA");
  });

  it("prefers a later, more specific tag of the same language", () => {
    expect(negotiateLocale(["es", "es-AR"])).toBe("es-AR");
    expect(negotiateLocale(["en", "es-AR"])).toBe("en-US");
  });

  it("skips languages it doesn't ship", () => {
    expect(negotiateLocale(["de-DE", "it", "en"])).toBe("en-US");
  });

  it("falls back to the country's language when nothing in the preferences is shipped", () => {
    expect(negotiateLocale(["de-DE"], "BR")).toBe("pt-BR");
    expect(negotiateLocale(["ja"], "ar")).toBe("es-AR");
    expect(negotiateLocale(["de-DE"], "CH")).toBe("fr-CA");
  });

  it("lands on the default locale when nothing matches", () => {
    expect(negotiateLocale([])).toBe("es-CL");
    expect(negotiateLocale(["de-DE"], "DE")).toBe("es-CL");
    expect(negotiateLocale(["de-DE"], "ZZ")).toBe("es-CL");
  });
});

describe("resolveLocale", () => {
  it("maps a legacy bare language onto its variant", () => {
    expect(resolveLocale("es")).toBe("es-CL");
    expect(resolveLocale("es", "AR")).toBe("es-AR");
    expect(resolveLocale("en", "CA")).toBe("en-CA");
    expect(resolveLocale("fr")).toBe("fr-CA");
  });

  it("canonicalises the case of a shipped locale", () => {
    expect(resolveLocale("ES-cl", "AR")).toBe("es-CL");
  });

  it("returns null for languages it doesn't ship", () => {
    expect(resolveLocale("de")).toBeNull();
    expect(resolveLocale("")).toBeNull();
  });
});

describe("apiLanguage", () => {
  it("maps each locale to the API's language enum", () => {
    expect(apiLanguage("es-CL")).toBe("ES");
    expect(apiLanguage("es-AR")).toBe("ES");
    expect(apiLanguage("en-CA")).toBe("EN");
    expect(apiLanguage("fr-CA")).toBe("FR");
    expect(apiLanguage("pt-BR")).toBe("PT");
  });

  it("accepts legacy bare codes", () => {
    expect(apiLanguage("fr")).toBe("FR");
  });

  it("defaults to the default locale's language", () => {
    expect(apiLanguage(undefined)).toBe("ES");
    expect(apiLanguage("de-DE")).toBe("ES");
  });
});

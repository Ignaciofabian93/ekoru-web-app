// @vitest-environment node
import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";

import { proxy } from "./proxy";

function request(
  path: string,
  {
    headers = {},
    cookies = {},
  }: { headers?: Record<string, string>; cookies?: Record<string, string> } = {},
) {
  const cookie = Object.entries(cookies)
    .map(([name, value]) => `${name}=${value}`)
    .join("; ");
  return new NextRequest(`https://app.ekoru.cl${path}`, {
    headers: { ...headers, ...(cookie ? { cookie } : {}) },
  });
}

/** Path and query the proxy redirected to, or null when it let the request through. */
function redirectedTo(response: Response): string | null {
  const location = response.headers.get("location");
  if (!location) return null;
  const url = new URL(location);
  return `${url.pathname}${url.search}`;
}

describe("proxy locale routing", () => {
  it("prefixes a bare path with the locale the browser asks for", () => {
    const res = proxy(
      request("/stores", { headers: { "accept-language": "es-AR,es;q=0.9" } }),
    );
    expect(redirectedTo(res)).toBe("/es-AR/stores");
    expect(res.headers.get("vary")).toContain("Accept-Language");
  });

  it("uses the edge country to pick the variant of a bare language", () => {
    const res = proxy(
      request("/", { headers: { "accept-language": "en", "cf-ipcountry": "CA" } }),
    );
    expect(redirectedTo(res)).toBe("/en-CA");
  });

  it("lets a saved locale win over the browser", () => {
    const res = proxy(
      request("/marketplace", {
        headers: { "accept-language": "en-US" },
        cookies: { NEXT_LOCALE: "pt-BR" },
      }),
    );
    expect(redirectedTo(res)).toBe("/pt-BR/marketplace");
  });

  it("reads a saved bare language from before locales carried a region", () => {
    const res = proxy(
      request("/", {
        headers: { "accept-language": "en-US" },
        cookies: { NEXT_LOCALE: "es", ekoru_country: "AR" },
      }),
    );
    expect(redirectedTo(res)).toBe("/es-AR");
  });

  it("swaps a legacy language prefix instead of nesting it", () => {
    const res = proxy(request("/es/stores?page=2"));
    expect(redirectedTo(res)).toBe("/es-CL/stores?page=2");
  });

  it("keeps a saved variant when following a legacy link in its language", () => {
    const res = proxy(request("/es/stores", { cookies: { NEXT_LOCALE: "es-AR" } }));
    expect(redirectedTo(res)).toBe("/es-AR/stores");
  });

  it("canonicalises the case of a locale prefix", () => {
    const res = proxy(request("/pt-br/stores", { cookies: { NEXT_LOCALE: "es-CL" } }));
    expect(redirectedTo(res)).toBe("/pt-BR/stores");
  });

  it("lets a request under a shipped locale through", () => {
    const res = proxy(request("/fr-CA/stores", { headers: { "accept-language": "es" } }));
    expect(redirectedTo(res)).toBeNull();
  });
});

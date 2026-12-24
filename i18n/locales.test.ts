// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "@/constants/settings";

/**
 * Every dictionary ships one file per locale. These checks keep them in step:
 * a missing file, a key only some locales have, or a placeholder a translation
 * dropped would otherwise only show up as raw keys or `{{name}}` on screen.
 */

const ROOT = join(__dirname, "..");
const SKIP = new Set(["node_modules", ".next", ".git"]);

function findLocaleDirs(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (!entry.isDirectory() || SKIP.has(entry.name)) return [];
    const path = join(dir, entry.name);
    return entry.name === "locales" ? [path] : findLocaleDirs(path);
  });
}

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

/** Leaf paths of a dictionary, each with the `{{placeholders}}` its text uses. */
function flatten(value: Json, prefix = ""): Map<string, string[]> {
  if (typeof value === "string") {
    const placeholders = [...value.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]);
    return new Map([[prefix, placeholders.sort()]]);
  }
  if (value && typeof value === "object") {
    const entries = Array.isArray(value)
      ? value.map((item, index) => [String(index), item] as const)
      : Object.entries(value);
    return new Map(
      entries.flatMap(([key, item]) => [
        ...flatten(item, prefix ? `${prefix}.${key}` : key),
      ]),
    );
  }
  return new Map([[prefix, []]]);
}

const load = (dir: string, locale: string): Map<string, string[]> =>
  flatten(JSON.parse(readFileSync(join(dir, `${locale}.json`), "utf8")) as Json);

const dirs = findLocaleDirs(ROOT);

describe("locale files", () => {
  it("finds the dictionaries", () => {
    expect(dirs.length).toBeGreaterThan(0);
  });

  describe.each(dirs.map((dir) => [relative(ROOT, dir).replaceAll("\\", "/"), dir]))(
    "%s",
    (_name, dir) => {
      it("has exactly one file per supported locale", () => {
        const files = readdirSync(dir)
          .filter((file) => file.endsWith(".json"))
          .map((file) => file.replace(/\.json$/, ""))
          .sort();
        expect(files).toEqual([...SUPPORTED_LANGUAGES].sort());
      });

      const reference = load(dir, DEFAULT_LANGUAGE);

      it.each(SUPPORTED_LANGUAGES.filter((locale) => locale !== DEFAULT_LANGUAGE))(
        "%s has the same keys and placeholders as the default locale",
        (locale) => {
          const dictionary = load(dir, locale);
          expect([...dictionary.keys()].sort()).toEqual([...reference.keys()].sort());
          for (const [key, placeholders] of reference) {
            expect({ key, placeholders: dictionary.get(key) }).toEqual({
              key,
              placeholders,
            });
          }
        },
      );
    },
  );
});

import { LANGUAGES } from "@protonode/core";
import { describe, expect, it } from "vitest";
import { LANGUAGE_NAMES, matchLanguage, MESSAGES } from "../src/index.ts";

/** All texts with their path, for example "toolbar.new". Texts with a value are filled with "42". */
function textsOf(value: unknown, path = ""): [path: string, text: string][] {
  if (typeof value === "string") return [[path, value]];
  if (typeof value === "function") return [[path, value("42")]];
  return Object.entries(value as object).flatMap(([key, child]) => textsOf(child, path ? `${path}.${key}` : key));
}

const english = new Map(textsOf(MESSAGES.en));

describe.each(LANGUAGES)("texts in %s", (language) => {
  const texts = textsOf(MESSAGES[language]);

  it("has the same texts as English, and none is empty", () => {
    expect(texts.map(([path]) => path).sort()).toEqual([...english.keys()].sort());
    expect(texts.filter(([, text]) => text.trim() === "")).toEqual([]);
  });

  it("keeps inserted values and Markdown examples", () => {
    const missing = texts.filter(([path, text]) =>
      ["42", "**"].some((part) => english.get(path)?.includes(part) && !text.includes(part)),
    );
    expect(missing).toEqual([]);
  });

  it("uses the same labels and keys as English in the help, and all of them exist", () => {
    const tokens = (text: string) => (text.match(/\{[^}]+\}|\[[^\]]+\]/g) ?? []).sort();
    const paths = new Set(texts.map(([path]) => path));
    for (const [path, text] of texts.filter(([path]) => /^(help|tour)\./.test(path))) {
      expect([path, tokens(text)]).toEqual([path, tokens(english.get(path) ?? "")]);
      for (const token of tokens(text)) if (token.startsWith("{")) expect(paths).toContain(token.slice(1, -1));
    }
  });

  it("has a name", () => {
    expect(LANGUAGE_NAMES[language]).not.toBe("");
  });
});

describe("matchLanguage", () => {
  it("uses the first supported language", () => {
    expect(matchLanguage(["fi-FI", "pt-BR", "en-US"])).toBe("pt");
    expect(matchLanguage(["de-AT"])).toBe("de");
  });

  it("falls back to English", () => {
    expect(matchLanguage([])).toBe("en");
    expect(matchLanguage(["fi"])).toBe("en");
  });
});

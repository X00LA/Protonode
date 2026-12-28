import { LANGUAGES, type Language } from "@protonode/core";
import { cs } from "./languages/cs.ts";
import { de } from "./languages/de.ts";
import { en } from "./languages/en.ts";
import { es } from "./languages/es.ts";
import { fr } from "./languages/fr.ts";
import { it } from "./languages/it.ts";
import { ja } from "./languages/ja.ts";
import { ko } from "./languages/ko.ts";
import { nl } from "./languages/nl.ts";
import { pl } from "./languages/pl.ts";
import { pt } from "./languages/pt.ts";
import { ru } from "./languages/ru.ts";
import { tr } from "./languages/tr.ts";
import { uk } from "./languages/uk.ts";
import { zh } from "./languages/zh.ts";

/** All texts of Protonode. A missing text in a language is a type error. */
export type Messages = typeof en;

export const MESSAGES: Readonly<Record<Language, Messages>> = {
  cs,
  de,
  en,
  es,
  fr,
  it,
  ja,
  ko,
  nl,
  pl,
  pt,
  ru,
  tr,
  uk,
  zh,
};

/** Each language in its own name, so that everybody finds their own. */
export const LANGUAGE_NAMES: Readonly<Record<Language, string>> = {
  cs: "Čeština",
  de: "Deutsch",
  en: "English",
  es: "Español",
  fr: "Français",
  it: "Italiano",
  ja: "日本語",
  ko: "한국어",
  nl: "Nederlands",
  pl: "Polski",
  pt: "Português (Brasil)",
  ru: "Русский",
  tr: "Türkçe",
  uk: "Українська",
  zh: "简体中文",
};

/** The first of the preferred locales, such as "de-AT", that Protonode supports, otherwise English. */
export function matchLanguage(locales: readonly string[]): Language {
  for (const locale of locales) {
    const match = LANGUAGES.find((language) => language === locale.toLowerCase().split("-")[0]);
    if (match) return match;
  }
  return "en";
}

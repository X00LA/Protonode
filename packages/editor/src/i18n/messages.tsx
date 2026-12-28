import { LANGUAGES, type Language } from "@protonode/core";
import { createContext, useContext, type ReactNode } from "react";
import { de } from "./de.ts";
import { en } from "./en.ts";

/** All texts of the interface. A missing text in a language is a type error. */
export type Messages = typeof en;

const MESSAGES: Readonly<Record<Language, Messages>> = { en, de };

/** Each language in its own name, so that everybody finds their own. */
export const LANGUAGE_NAMES: Readonly<Record<Language, string>> = { en: "English", de: "Deutsch" };

const MessagesContext = createContext<Messages>(en);

export function MessagesProvider({ language, children }: { language: Language; children: ReactNode }) {
  return <MessagesContext value={MESSAGES[language]}>{children}</MessagesContext>;
}

export function useMessages(): Messages {
  return useContext(MessagesContext);
}

/** The first system language that Protonode supports, otherwise English. */
export function systemLanguage(): Language {
  for (const locale of navigator.languages) {
    const match = LANGUAGES.find((language) => language === locale.split("-")[0]);
    if (match) return match;
  }
  return "en";
}

import type { Language } from "@protonode/core";
import { matchLanguage, MESSAGES, type Messages } from "@protonode/i18n";
import { createContext, useContext, type ReactNode } from "react";

const LanguageContext = createContext<Language>("en");

export function MessagesProvider({ language, children }: { language: Language; children: ReactNode }) {
  return <LanguageContext value={language}>{children}</LanguageContext>;
}

export function useLanguage(): Language {
  return useContext(LanguageContext);
}

export function useMessages(): Messages {
  return MESSAGES[useLanguage()];
}

export function systemLanguage(): Language {
  return matchLanguage(navigator.languages);
}

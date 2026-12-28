import type { Language } from "@protonode/core";
import { matchLanguage, MESSAGES, type Messages } from "@protonode/i18n";
import { createContext, useContext, type ReactNode } from "react";

const MessagesContext = createContext<Messages>(MESSAGES.en);

export function MessagesProvider({ language, children }: { language: Language; children: ReactNode }) {
  return <MessagesContext value={MESSAGES[language]}>{children}</MessagesContext>;
}

export function useMessages(): Messages {
  return useContext(MessagesContext);
}

export function systemLanguage(): Language {
  return matchLanguage(navigator.languages);
}

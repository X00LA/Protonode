import type { Language } from "@protonode/core";

export interface DesktopMessages {
  readonly cancel: string;
  readonly openProject: string;
  readonly noProject: string;
  readonly chooseFolder: string;
  readonly saveHere: string;
  readonly folderHasProject: string;
  readonly replaceProject: string;
  readonly unsavedChanges: string;
  readonly unsavedChangesDetail: string;
  readonly discardChanges: string;
}

/** Texts of the system dialogs. All other texts are in the editor. */
export const MESSAGES: Readonly<Record<Language, DesktopMessages>> = {
  en: {
    cancel: "Cancel",
    openProject: "Open project folder",
    noProject: "This folder does not contain a Protonode project.",
    chooseFolder: "Choose a folder for the project",
    saveHere: "Save here",
    folderHasProject: "This folder already contains a Protonode project.",
    replaceProject: "Replace project",
    unsavedChanges: "There are unsaved changes.",
    unsavedChangesDetail: "They will be lost if you continue.",
    discardChanges: "Discard changes",
  },
  de: {
    cancel: "Abbrechen",
    openProject: "Projektordner öffnen",
    noProject: "Dieser Ordner enthält kein Protonode-Projekt.",
    chooseFolder: "Ordner für das Projekt auswählen",
    saveHere: "Hier speichern",
    folderHasProject: "Dieser Ordner enthält bereits ein Protonode-Projekt.",
    replaceProject: "Projekt ersetzen",
    unsavedChanges: "Es gibt ungespeicherte Änderungen.",
    unsavedChangesDetail: "Sie gehen verloren, wenn du fortfährst.",
    discardChanges: "Änderungen verwerfen",
  },
};

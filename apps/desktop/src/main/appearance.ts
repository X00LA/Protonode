import { LANGUAGES, THEMES, type Appearance, type Language } from "@protonode/core";
import { ipcMain, nativeTheme } from "electron";
import { CHANNELS } from "../shared/desktopBridge.ts";
import { MESSAGES, type DesktopMessages } from "./messages.ts";

let language: Language = "en";

/** Texts for the dialogs of the desktop app, in the language chosen in the editor. */
export function messages(): DesktopMessages {
  return MESSAGES[language];
}

export function registerAppearanceHandler(): void {
  ipcMain.handle(CHANNELS.setAppearance, (_event, appearance: Appearance) => {
    language = LANGUAGES.find((value) => value === appearance.language) ?? language;
    // Also applies to the window frame and to dialogs.
    nativeTheme.themeSource = THEMES.find((value) => value === appearance.theme) ?? nativeTheme.themeSource;
  });
}

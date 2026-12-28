import { LANGUAGES, THEMES, type Appearance, type Language } from "@protonode/core";
import { MESSAGES, type Messages } from "@protonode/i18n";
import { ipcMain, nativeTheme } from "electron";
import { CHANNELS } from "../shared/desktopBridge.ts";

let language: Language = "en";

/** Texts for the dialogs of the desktop app, in the language chosen in the editor. */
export function messages(): Messages["desktop"] {
  return MESSAGES[language].desktop;
}

export function registerAppearanceHandler(): void {
  ipcMain.handle(CHANNELS.setAppearance, (_event, appearance: Appearance) => {
    language = LANGUAGES.find((value) => value === appearance.language) ?? language;
    // Also applies to the window frame and to dialogs.
    nativeTheme.themeSource = THEMES.find((value) => value === appearance.theme) ?? nativeTheme.themeSource;
  });
}

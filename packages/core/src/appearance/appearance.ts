/** Languages of the interface. Each one needs texts in the editor and in the desktop app. */
export const LANGUAGES = ["en", "de"] as const;

export type Language = (typeof LANGUAGES)[number];

export const THEMES = ["system", "light", "dark"] as const;

export type Theme = (typeof THEMES)[number];

/** What the app around the editor has to know, for example for the language of its own dialogs. */
export interface Appearance {
  readonly language: Language;
  readonly theme: Theme;
}

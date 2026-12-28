/** Languages of the interface, in the order of their own names. The texts are in the i18n package. */
export const LANGUAGES = [
  "cs",
  "de",
  "en",
  "es",
  "fr",
  "it",
  "nl",
  "pl",
  "pt",
  "tr",
  "ru",
  "uk",
  "ja",
  "zh",
  "ko",
] as const;

export type Language = (typeof LANGUAGES)[number];

export const THEMES = ["system", "light", "dark"] as const;

export type Theme = (typeof THEMES)[number];

/** What the app around the editor has to know, for example for the language of its own dialogs. */
export interface Appearance {
  readonly language: Language;
  readonly theme: Theme;
}

/** Makes texts comparable that only differ in upper and lower case or in how accents are stored. */
export function normalize(text: string): string {
  return text.normalize("NFC").toLowerCase();
}

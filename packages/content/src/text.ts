import type { LocalizedText } from '@zero1/core';

const NO_BREAK = '\u00A0';
export type Text = Required<LocalizedText>;

/**
 * A text in all three languages. French sets a space before some signs; it must not
 * break, or a lonely question mark ends up on a line of its own. Apostrophes are curved.
 */
export const text = (en: string, fr: string, ar: string): Text => ({
  en: en.replace(/(?<=\p{L})'/gu, '’'),
  fr: fr.replace(/'/g, '’').replace(/ (?=[?!:;»])/g, NO_BREAK).replace(/« /g, `«${NO_BREAK}`),
  ar,
});

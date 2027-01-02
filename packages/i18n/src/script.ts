/**
 * The language of a word that somebody has typed, such as a name, for its `lang`: Arabic where it has Arabic letters or digits.
 * So it gets the letters, the spaces and the voice of Arabic, also on an English page.
 */
export const langOf = (text: string): 'ar' | undefined => (/\p{Script=Arabic}/u.test(text) ? 'ar' : undefined);

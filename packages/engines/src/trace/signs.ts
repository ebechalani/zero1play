// Which signs there are, and nothing about how they are drawn: this file is loaded when the app
// starts. The strokes lie in the folder `strokes`, which only the stage and the worksheet load.

/** In the order in which hands find them easy: straight ones, round ones, slanted ones. */
export const LETTERS = [...'litocadujnrhmbpqevwxzykfgs'];
export const ACCENTS = ['é', 'è', 'à', 'ç'];

/** The order of the alphabet, which children sing. */
export const ARABIC = [
  'alif', 'ba', 'ta', 'tha', 'jim', 'hah', 'kha', 'dal', 'dhal', 'ra', 'zay', 'sin', 'shin', 'sad', 'dad', 'tah', 'zah', 'ayn',
  'ghayn', 'fa', 'qaf', 'kaf', 'lam', 'mim', 'nun', 'ha', 'waw', 'ya',
] as const;
export type ArabicLetter = (typeof ARABIC)[number];
export const ARABIC_SIGNS: Record<ArabicLetter, string> = {
  alif: 'ا', ba: 'ب', ta: 'ت', tha: 'ث', jim: 'ج', hah: 'ح', kha: 'خ', dal: 'د', dhal: 'ذ', ra: 'ر', zay: 'ز', sin: 'س', shin: 'ش', sad: 'ص',
  dad: 'ض', tah: 'ط', zah: 'ظ', ayn: 'ع', ghayn: 'غ', fa: 'ف', qaf: 'ق', kaf: 'ك', lam: 'ل', mim: 'م', nun: 'ن', ha: 'ه', waw: 'و', ya: 'ي',
};
/** From the first strokes to the loops and deep bowls. */
export const ARABIC_EASE: readonly ArabicLetter[] = [
  'alif', 'dal', 'ra', 'ba', 'lam', 'dhal', 'zay', 'nun', 'ta', 'ha', 'waw', 'tha', 'hah', 'jim', 'kha', 'ya', 'mim', 'fa', 'qaf', 'kaf', 'tah', 'zah',
  'sin', 'shin', 'ayn', 'ghayn', 'sad', 'dad',
];
/** They never hold the hand of the letter after them, so they look the same at the beginning and alone. */
const LONELY: readonly string[] = ['alif', 'dal', 'dhal', 'ra', 'zay', 'waw'];
export const FORMS = ['initial', 'medial', 'final'] as const;
export type Form = (typeof FORMS)[number];
export const formsOf = (letter: string): readonly Form[] => (LONELY.includes(letter) ? ['final'] : FORMS);

export const DIGITS = [...'0123456789'];
export const DIGITS_EASE = [...'1740698235'];

export const SHAPES = ['circle', 'square', 'triangle', 'rectangle', 'heart', 'star', 'house', 'spiral'] as const;
export type Shape = (typeof SHAPES)[number];

/** From the first straight way to the spiral. */
export const LINES = ['straight', 'slope', 'hill', 'wave', 'waves', 'zigzag', 'stairs', 'loop', 'bounce', 'loops', 'castle', 'spiral'] as const;
export type Line = (typeof LINES)[number];

/** Where a sign is drawn: one file of strokes for each. */
export type Alphabet = 'lines' | 'shapes' | 'small' | 'capitals' | 'arabic' | 'digits' | 'arabic-digits';

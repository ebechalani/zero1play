// Texts that children read in Arabic carry all their vowel marks. This finds the words
// where one was forgotten, for the tests of everything that is written in Arabic.
const LETTER = /[\u0621-\u063A\u0641-\u064A\u0671]/;
/** Letters that are read right without a mark: long alif, madda, alif maqsura and the hamza below, which is always an i. */
const SELF_EVIDENT = 'اآىإٱ';

function isVowelled(word: string): boolean {
  const letters: { letter: string; marks: string }[] = [];
  for (const sign of word) {
    if (LETTER.test(sign)) letters.push({ letter: sign, marks: '' });
    else if (letters.length > 0) letters.at(-1)!.marks += sign;
  }
  return letters.every(({ letter, marks }, index) => {
    // The end of a word is read without its vowel when one stops there.
    if (marks || SELF_EVIDENT.includes(letter) || index === letters.length - 1) return true;
    const before = letters[index - 1];
    // Long vowels: "uu" and "ii".
    if (letter === 'و' && before?.marks.includes('\u064F')) return true;
    if (letter === 'ي' && before?.marks.includes('\u0650')) return true;
    // The article, whose l is silent before many letters. A prefix may stand before it.
    if (letter === 'ل' && before && 'اٱ'.includes(before.letter) && index <= 2) return true;
    // "to the ...": the l of the preposition is followed directly by that of the article.
    return letter === 'ل' && index === 1 && before?.letter === 'ل' && letters[2]?.marks.includes('\u0651') === true;
  });
}

/** The Arabic words of a text that lack vowel marks. Words of one or two letters are never reported. */
export function unvowelledWords(text: string): string[] {
  const words = text.match(/[\u0621-\u063A\u0641-\u0652\u0670\u0671]+/g) ?? [];
  return words.filter((word) => [...word].filter((sign) => LETTER.test(sign)).length > 2 && !isVowelled(word));
}

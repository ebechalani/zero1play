import { describe, expect, it } from 'vitest';
import { estimateSeconds, splitText } from './text.ts';

describe('estimateSeconds', () => {
  it('grows with the text, and shrinks with the speed', () => {
    expect(estimateSeconds('Hello', 'en')).toBeLessThan(1.2);
    const sentence = 'The cow lives on the farm and gives us milk every morning.';
    expect(estimateSeconds(sentence, 'en')).toBeGreaterThan(3.5);
    expect(estimateSeconds(sentence, 'en')).toBeLessThan(7);
    expect(estimateSeconds(sentence, 'en', 0.5)).toBeCloseTo(2 * estimateSeconds(sentence, 'en'), 5);
  });
  it('does not count vowel marks, and knows that numbers are long', () => {
    expect(estimateSeconds('كَلْبٌ صَغِيرٌ', 'ar')).toBe(estimateSeconds('كلب صغير', 'ar'));
    expect(estimateSeconds('125', 'fr')).toBeGreaterThan(estimateSeconds('abc', 'fr') + 1);
    expect(estimateSeconds('١٢٥', 'ar')).toBeGreaterThan(estimateSeconds('ابج', 'ar') + 1);
  });
});

describe('splitText', () => {
  const upTo = (length: number) => (part: string) => part.length <= length;
  it('leaves short texts alone and tidies the space in them', () => {
    expect(splitText('  Hello,   little\tone! ', upTo(100))).toEqual(['Hello, little one!']);
    expect(splitText(' \n ', upTo(100))).toEqual([]);
  });
  it('cuts between sentences first', () => {
    expect(splitText('One is here. Two is there! Is three hiding? Yes.', upTo(27))).toEqual(['One is here. Two is there!', 'Is three hiding? Yes.']);
    expect(splitText('أَهْلًا بِكَ! هَلْ أَنْتَ جَاهِزٌ؟ هَيَّا بِنَا.', upTo(30))).toHaveLength(3);
  });
  it('then at a comma, then between words, and never inside a word', () => {
    expect(splitText('First the red one, then the blue one, then both.', upTo(20))).toEqual(['First the red one,', 'then the blue one,', 'then both.']);
    expect(splitText('one two three four five', upTo(9))).toEqual(['one two', 'three', 'four five']);
    expect(splitText('supercalifragilistic word', upTo(5))).toEqual(['supercalifragilistic', 'word']);
  });
  it('keeps quotation marks with their sentence', () => {
    expect(splitText('He said "Go!" Then he went.', upTo(14))).toEqual(['He said "Go!"', 'Then he went.']);
  });
  it('treats a new line as the end of a thought', () => {
    expect(splitText('Find the pairs\nTouch two cards', upTo(100))).toEqual(['Find the pairs. Touch two cards']);
    expect(splitText('Ready?\nGo!', upTo(100))).toEqual(['Ready? Go!']);
  });
  it('loses nothing', () => {
    const text = 'Zero rolls down the hill, laughs, and rolls up again. Can you do that too? One cannot; he falls over: bump!';
    for (const length of [8, 15, 30, 60]) expect(splitText(text, upTo(length)).join(' ')).toBe(text);
  });
});

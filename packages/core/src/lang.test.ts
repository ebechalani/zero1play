import { describe, expect, it } from 'vitest';
import { firstLetter, formatNumber, pickText, searchKey, stripTashkeel, withoutMarks } from './lang.ts';

describe('searchKey', () => {
  it.each([
    ['Éléphant', 'elephant'],
    ['œuf', 'OEUF'],
    ["l'arbre", 'l’arbre'],
    ['أَرْقَامٌ', 'ارقام'],
    ['إلى', 'الى'],
    ['آلَة', 'اله'],
    ['مُؤْمِن', 'مومن'],
    ['مُسْتَشْفَى', 'مستشفي'],
    ['ســـمكة', 'سمكه'],
  ])('finds %s with %s', (word, typed) => {
    expect(searchKey(word)).toBe(searchKey(typed));
  });

  it('keeps different words apart', () => {
    expect(searchKey('بيت')).not.toBe(searchKey('بنت'));
    expect(searchKey('pêche')).not.toBe(searchKey('poche'));
  });
});

describe('texts', () => {
  it('falls back to a language that has the text', () => {
    expect(pickText({ en: 'cow', ar: 'بَقَرَةٌ' }, 'fr')).toBe('cow');
    expect(pickText({ en: ' ', ar: 'بَقَرَةٌ' }, 'en')).toBe('بَقَرَةٌ');
    expect(pickText(null, 'en')).toBe('');
  });

  it('takes vowel marks away without touching the letters', () => {
    expect(stripTashkeel('قِطَّةٌ')).toBe('قطة');
    // To compare words, the long line of a letter goes as well. Whoever reads still needs it.
    expect([stripTashkeel('هَـ'), withoutMarks('هَـ')]).toEqual(['ه', 'هـ']);
  });

  it('writes numbers the way the class does', () => {
    expect(formatNumber(20, 'ar', 'arabic')).toBe('٢٠');
    expect(formatNumber(20, 'ar')).toBe('20');
    expect(formatNumber(20, 'fr', 'arabic')).toBe('20');
  });

  it('knows the first letter of a word, without the Arabic article', () => {
    expect(firstLetter('apple', 'en')).toBe('A');
    expect(firstLetter('الشَّمْسُ', 'ar')).toBe('ش');
    expect(firstLetter('éléphant', 'fr')).toBe('É');
  });
});

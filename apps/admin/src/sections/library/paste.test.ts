import { describe, expect, it } from 'vitest';
import { planPaste, readCells } from './paste.ts';

describe('reading copied cells', () => {
  it('splits rows and cells, as Excel and Google Sheets write them', () => {
    expect(readCells('cow\tvache\tبقرة\r\nhorse\tcheval\tحصان\r\n')).toEqual([['cow', 'vache', 'بقرة'], ['horse', 'cheval', 'حصان']]);
    expect(readCells('cow')).toEqual([['cow']]);
    expect(readCells('cow\n\nhorse')).toEqual([['cow'], [''], ['horse']]);
    expect(readCells('\tvache')).toEqual([['', 'vache']]);
  });
  it('understands quotes around cells', () => {
    expect(readCells('"ice\ncream"\tglace\n"a ""big"" cow"\tvache')).toEqual([['ice cream', 'glace'], ['a "big" cow', 'vache']]);
    expect(readCells('"half a quote\tx')).toEqual([['"half a quote', 'x']]);
  });
});

describe('pasting names', () => {
  it('goes right and down from where it starts', () => {
    expect(planPaste('vache\tبقرة\ncheval\tحصان', { row: 1, lang: 'fr' }, 10)).toEqual({
      names: [
        { row: 1, lang: 'fr', text: 'vache' }, { row: 1, lang: 'ar', text: 'بقرة' },
        { row: 2, lang: 'fr', text: 'cheval' }, { row: 2, lang: 'ar', text: 'حصان' },
      ],
      tooMany: 0,
    });
  });
  it('leaves out cells beyond the last language, and empty ones', () => {
    expect(planPaste('a\tb\n\tc', { row: 0, lang: 'ar' }, 5).names).toEqual([{ row: 0, lang: 'ar', text: 'a' }]);
  });
  it('follows headings in any order', () => {
    const { names } = planPaste('Arabic\tID\tFrançais\tEnglish\nبقرة\t17\tvache\tcow', { row: 0, lang: 'en' }, 5);
    expect(names).toEqual([{ row: 0, lang: 'ar', text: 'بقرة' }, { row: 0, lang: 'fr', text: 'vache' }, { row: 0, lang: 'en', text: 'cow' }]);
  });
  it('does not take one single name for a heading', () => {
    expect(planPaste('English', { row: 0, lang: 'en' }, 5).names).toEqual([{ row: 0, lang: 'en', text: 'English' }]);
    expect(planPaste('cow\nEnglish', { row: 0, lang: 'en' }, 5).names).toHaveLength(2);
  });
  it('counts what did not fit', () => {
    expect(planPaste('a\nb\nc\n\n', { row: 3, lang: 'en' }, 5)).toEqual({ names: [{ row: 3, lang: 'en', text: 'a' }, { row: 4, lang: 'en', text: 'b' }], tooMany: 1 });
  });
});

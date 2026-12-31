import { LANGS, stripTashkeel, type Lang } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { ACCENTS, ALPHABET, DIGITS, keyboardRows, numberPadRows, planKeyboard, planNumberPad, widthOf, type KeyboardOptions, type PadRows } from './layouts.ts';
import { matches } from './match.ts';
import { placePad } from './room.ts';
import { signOf, type Press } from './signs.ts';

const idsOf = (rows: PadRows) => rows.flat().map(({ id }) => id);
const EVERYTHING = { digits: true, marks: true, space: true, delete: true, enter: true, case: true, fold: true };
const LAYOUTS = ['standard', 'abc'] as const;
const WISHES: Partial<KeyboardOptions>[] = [{}, { delete: true }, { delete: true, enter: true }, { space: true, delete: true }, EVERYTHING, { ...EVERYTHING, accents: false }];
const all = LANGS.flatMap((lang) => LAYOUTS.flatMap((layout) => WISHES.flatMap((wish) => keyboardRows({ lang, layout, ...wish }).map((rows) => ({ lang, wish, rows })))));

describe('keyboards', () => {
  it('can write every letter of the alphabet, in every arrangement', () => {
    for (const { lang, wish, rows } of all) {
      const ids = idsOf(rows);
      expect(ids).toEqual(expect.arrayContaining([...ALPHABET[lang], ...(wish.accents === false ? [] : ACCENTS[lang]), ...(wish.digits ? DIGITS : [])]));
    }
    expect(LANGS.map((lang) => new Set(ALPHABET[lang]).size)).toEqual([26, 26, 28]);
  });
  it('have no key twice, no empty row, and every key that was asked for', () => {
    for (const { lang, wish, rows } of all) {
      const ids = idsOf(rows);
      expect(new Set(ids).size, ids.join(' ')).toBe(ids.length);
      expect(Math.min(...rows.map(({ length }) => length))).toBeGreaterThan(0);
      expect(rows.flat().every(({ width }) => width >= 1)).toBe(true);
      for (const action of ['space', 'delete', 'enter', 'case', 'fold'] as const) expect(ids.includes(action), `${lang} ${action}`).toBe(wish[action] === true);
    }
  });
  it('lie where they do in reality', () => {
    const rowsOf = (lang: Lang) => keyboardRows({ lang, accents: false })[0].map((row) => row.map(({ id }) => id).join(''));
    expect(rowsOf('en')).toEqual(['qwertyuiop', 'asdfghjkl', 'zxcvbnm']);
    expect(rowsOf('fr')).toEqual(['azertyuiop', 'qsdfghjklm', 'wxcvbn']);
    expect(rowsOf('ar')).toEqual(['ضصثقفغعهخحجد', 'شسيبلاتنمكطذ', 'ئءؤرلاىةوزظ']);
  });
  it('begin the Arabic alphabet on the right', () => {
    const [first] = keyboardRows({ lang: 'ar', layout: 'abc' })[0];
    expect(first.map(({ id }) => id).join('')).toBe('خحجثتبا');
  });
  it('can write the words of the library', () => {
    for (const [lang, words] of [['fr', 'éléphant hérisson âne chèvre zèbre maïs cœur noël garçon où château flûte île'], ['ar', 'أَسَد إِبْرِيق آلَة مَاء سَائِل لُؤْلُؤ قِطَّة مُوسِيقَى']] as const) {
      const ids = idsOf(keyboardRows({ lang })[0]);
      for (const sign of stripTashkeel(words).replace(/ /g, '')) expect(ids).toContain(sign);
    }
  });
  it('show only a few keys when a game asks for a few', () => {
    for (const rows of keyboardRows({ lang: 'en', shown: ['c', 'a', 't'], delete: true })) expect(idsOf(rows).sort()).toEqual(['a', 'c', 'delete', 't']);
  });

  /** Stages of phones, a tablet and a whiteboard. */
  const ROOMS = [[344, 380], [374, 560], [560, 250], [634, 314], [740, 560], [990, 610], [1500, 900]].map(([width, height]) => ({ width, height }));
  it('fit their room, with keys that a finger finds', () => {
    for (const stage of ROOMS) {
      const { room } = placePad(stage, 'keyboard');
      for (const lang of LANGS) {
        for (const wish of [{}, { delete: true }, { delete: true, enter: true }]) {
          const { cell, rows, size } = planKeyboard({ lang, ...wish }, room);
          expect(cell.width, `${lang} ${stage.width}`).toBeGreaterThanOrEqual(30);
          expect(cell.height).toBeGreaterThanOrEqual(30);
          expect(size.width).toBeLessThanOrEqual(room.width + 0.01);
          expect(size.height).toBeLessThanOrEqual(room.height + 0.01);
          expect(Math.max(...rows.map(widthOf)) * cell.width).toBeLessThanOrEqual(size.width);
        }
      }
    }
  });
  it('have keys that are taller than wide on an upright phone', () => {
    for (const lang of LANGS) {
      const { cell } = planKeyboard({ lang, delete: true }, placePad({ width: 344, height: 380 }, 'keyboard').room);
      expect(cell.height).toBeGreaterThan(cell.width);
    }
  });
});

describe('number pads', () => {
  const WISHES = [{}, { delete: true }, { delete: true, enter: true }, { comma: true }, { minus: true, delete: true, enter: true }, { comma: true, minus: true, delete: true, enter: true }, { shown: ['1', '2', '3', '4', '5', '6'], delete: true }, { shown: ['1', '2', '3'] }];
  it('have every digit once, and what was asked for', () => {
    for (const wish of WISHES) {
      const { shown = DIGITS, comma, minus, delete: erase, enter } = wish as Parameters<typeof numberPadRows>[0];
      const wanted = [...shown, ...(comma ? [','] : []), ...(minus ? ['-'] : []), ...(erase ? ['delete'] : []), ...(enter ? ['enter'] : [])].sort();
      for (const rows of numberPadRows(wish)) expect(idsOf(rows).sort()).toEqual(wanted);
    }
  });
  it('are a block of three columns where there is room beside the game', () => {
    const { rows, cell } = planNumberPad({ delete: true, enter: true }, placePad({ width: 990, height: 610 }, 'numbers').room);
    expect(rows.map((row) => row.map(({ id }) => id).join(' '))).toEqual(['1 2 3', '4 5 6', '7 8 9', 'delete 0 enter']);
    expect(cell.width).toBeGreaterThan(64);
  });
  it('fit a phone', () => {
    for (const wish of WISHES) for (const stage of [{ width: 344, height: 380 }, { width: 560, height: 250 }]) {
      const { cell } = planNumberPad(wish, placePad(stage, 'numbers').room);
      expect(Math.min(cell.width, cell.height), JSON.stringify(wish)).toBeGreaterThanOrEqual(40);
    }
  });
});

describe('matches', () => {
  it.each([['A', 'a'], ['é', 'É'], ['٣', '3'], ['۷', '7'], ["'", '’'], ['قطة', 'قِطَّة'], ['ﻻ', 'لا'], ['e\u0301', 'é']])('takes %s for %s', (typed, wanted) => {
    expect(matches(typed, wanted)).toBe(true);
  });
  it.each([['e', 'é'], ['elephant', 'Éléphant'], ['ا', 'أ'], ['اسد', 'أَسَد'], ['و', 'ؤ'], ['ي', 'ئ'], ['oe', 'œ'], ['c', 'ç'], ['ا', 'آ']])('takes %s for %s only when accents do not matter', (typed, wanted) => {
    expect(matches(typed, wanted)).toBe(false);
    expect(matches(typed, wanted, { loose: true })).toBe(true);
  });
  it.each([['b', 'd'], ['ه', 'ة'], ['ي', 'ى'], ['ا', 'ء'], ['ب', 'ت'], ['', 'a']])('never takes %s for %s', (typed, wanted) => {
    expect(matches(typed, wanted, { loose: true })).toBe(false);
  });
});

describe('the real keyboard', () => {
  const press = (key: string, code: string, shiftKey = false): Press => ({ key, code, shiftKey });
  it('gives letters as they were typed', () => {
    expect(signOf(press('a', 'KeyQ'), 'fr')).toBe('a');
    expect(signOf(press('É', 'Digit2', true), 'fr')).toBe('É');
    expect(signOf(press('ض', 'KeyQ'), 'ar')).toBe('ض');
    expect(signOf(press('لا', 'KeyB'), 'ar')).toBe('لا');
    expect(signOf(press('ﻻ', 'KeyB'), 'ar')).toBe('لا');
  });
  it('finds Arabic letters by their place when the keyboard sends Latin ones, and the other way round', () => {
    expect([['q', 'KeyQ'], ['p', 'KeyP'], [';', 'Semicolon'], ["'", 'Quote'], ['[', 'BracketLeft'], [',', 'Comma'], ['`', 'Backquote'], ['b', 'KeyB']].map(([key, code]) => signOf(press(key, code), 'ar'))).toEqual(['ض', 'ح', 'ك', 'ط', 'ج', 'و', 'ذ', 'لا']);
    expect(['KeyH', 'KeyY', 'KeyN'].map((code) => signOf(press('X', code, true), 'ar'))).toEqual(['أ', 'إ', 'آ']);
    expect(signOf(press('?', 'Slash', true), 'ar')).toBe('؟');
    expect(signOf(press('ض', 'KeyQ'), 'en')).toBe('q');
    expect(signOf(press('ض', 'KeyQ'), 'fr')).toBe('a');
  });
  it('can write every Arabic letter on a Latin keyboard', () => {
    const codes = [...[...'QWERTYUIOPASDFGHJKLZXCVBNM'].map((letter) => `Key${letter}`), 'BracketLeft', 'BracketRight', 'Semicolon', 'Quote', 'Comma', 'Period', 'Slash', 'Backquote'];
    const signs = codes.flatMap((code) => [signOf(press('x', code), 'ar'), signOf(press('X', code, true), 'ar')]);
    for (const wanted of [...ALPHABET.ar, ...ACCENTS.ar]) expect(signs).toContain(wanted);
  });
  it('gives digits as 0 to 9, whatever the keyboard writes', () => {
    expect(signOf(press('٣', 'Digit3'), 'ar')).toBe('3');
    expect(signOf(press('é', 'Digit2'), 'fr', 'digits')).toBe('2');
    expect(signOf(press('-', 'Digit6'), 'fr', 'digits')).toBe('6');
    expect(signOf(press('-', 'Minus'), 'en', 'digits')).toBe('-');
    expect([['.', 'Period'], ['٫', 'Comma'], [',', 'NumpadDecimal']].map(([key, code]) => signOf(press(key, code), 'ar', 'digits'))).toEqual([',', ',', ',']);
  });
  it('leaves everything alone that the game does not use', () => {
    for (const key of ['Tab', 'Escape', 'ArrowLeft', 'F1', 'Shift', 'PageDown', 'Dead']) expect(signOf(press(key, key), 'en')).toBeNull();
    expect(signOf(press('n', 'KeyN'), 'en', 'digits')).toBeNull();
    expect(signOf(press('5', 'Digit5'), 'en', 'letters')).toBeNull();
    expect(signOf(press(' ', 'Space'), 'en', 'letters')).toBeNull();
    expect(signOf(press(' ', 'Space'), 'en')).toBe(' ');
  });
});

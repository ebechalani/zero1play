import { describe, expect, it } from 'vitest';
import { attemptsToCsv } from './csv.ts';
import { activity, play, profile } from './fixtures.ts';

const game = activity('game', { title: { en: 'Farm animals', fr: 'Animaux de la ferme', ar: 'حَيَواناتُ المَزْرَعَة' } });
const start = new Date(2026, 4, 3, 9, 5).toISOString();
const attempts = [play(game, { startedAt: start, finishedAt: start, right: 4, hints: 1, durationMs: 61_400 })];
const rows = (csv: string) => csv.slice(1).trimEnd().split('\r\n');
/** The first row below the headings, for a child with this name. */
const childCalled = (name: string, separator?: ';') => rows(attemptsToCsv(attempts, [game], [profile({ name })], 'en', separator))[1];

describe('attemptsToCsv', () => {
  it('writes one row per play with local date and time', () => {
    const csv = attemptsToCsv(attempts, [game], [profile()], 'en');
    expect(csv.startsWith('\uFEFFDate,Time,Child,')).toBe(true);
    expect(csv.endsWith('\r\n')).toBe(true);
    expect(rows(csv)[1]).toBe('2026-05-03,09:05,Maya,Farm animals,1,Yes,2,4,5,1,1,61');
  });
  it('speaks the chosen language, Arabic without vowel marks', () => {
    expect(rows(attemptsToCsv(attempts, [game], [profile()], 'fr'))[1]).toContain('Animaux de la ferme,1,Oui');
    const arabic = attemptsToCsv(attempts, [game], [profile()], 'ar');
    expect(arabic).toContain('حيوانات المزرعة,1,نعم');
    expect(rows(arabic)[0].split(',')).toHaveLength(12);
  });
  it('has headings also without any plays', () => {
    expect(rows(attemptsToCsv([], [], [], 'fr'))).toHaveLength(1);
  });
  it('says when the activity or the child was deleted', () => {
    expect(rows(attemptsToCsv(attempts, [], [], 'en'))[1]).toContain('Deleted profile,Deleted activity');
  });
  it('leaves the cells of a damaged time empty', () => {
    const damaged = [{ ...attempts[0], startedAt: 'yesterday' }];
    expect(rows(attemptsToCsv(damaged, [game], [profile()], 'en'))[1]).toBe(',,Maya,Farm animals,1,Yes,2,4,5,1,1,61');
  });
  it('quotes what would break a row', () => {
    expect(childCalled('Lee, Sam')).toContain('"Lee, Sam"');
    expect(childCalled('Sam "Zip"')).toContain('"Sam ""Zip"""');
    expect(childCalled('a\nb')).toContain('"a\nb"');
    expect(childCalled('a;b')).toContain('"a;b"');
  });
  it('separates with semicolons for spreadsheets that expect them', () => {
    expect(childCalled('Lee', ';')).toMatch(/^2026-05-03;09:05;Lee;/);
  });
  it('never lets a name become a formula', () => {
    for (const evil of ['=1+1', '+1', '-1', '@SUM(A1)', ' =1+1', '\t=1', '＝1']) {
      expect(childCalled(evil), evil).toContain(`'${evil}`);
    }
    expect(childCalled('Anne-Marie')).toContain(',Anne-Marie,');
    const link = activity('game', { title: { en: '=HYPERLINK("http://x","y")' } });
    expect(rows(attemptsToCsv(attempts, [link], [profile()], 'en'))[1]).toContain(`,"'=HYPERLINK(""http://x"",""y"")",`);
  });
});

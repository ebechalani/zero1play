import { describe, expect, it } from 'vitest';
import { CATALOG } from '@zero1/content/catalog/index.ts';
import { EMPTY_CATALOG, ENGINE_IDS, zActivity, zSequence, type Activity, type Library } from '@zero1/core';
import { inBrowsingOrder, isFiltered, LESSON_KIND, matches, NO_FILTER, searchText, STORY_KIND } from './activity-filter.ts';
import { KINDS_WITH_OTHER_WORDS } from './kinds/other-words.ts';

const activity = (id: string, change: Partial<Activity> = {}): Activity =>
  zActivity.parse({
    schema: 1, id, version: 1, engine: { id: 'memory', version: '1.0.0' }, title: { en: 'Farm pairs', fr: 'Paires de la ferme', ar: 'أَزْوَاجُ الْمَزْرَعَةِ' },
    config: {}, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z', ...change,
  });
const world = (id: string, order: number, en: string) => ({ id, name: { en }, order }) as Library['catalog']['worlds'][number];
const library = {
  catalog: { ...EMPTY_CATALOG, templates: [{ id: 'chess-puzzle', name: { en: 'Checkmate in one' } }], worlds: [world('logic-lab', 2, 'Logic Lab'), world('number-kingdom', 1, 'Number Kingdom')], skills: [{ id: 'visual-memory', name: { en: 'Visual memory', fr: 'Mémoire visuelle' } }] },
  resource: (id: string) => (id === 'cow' ? { name: { en: 'cow', fr: 'vache', ar: 'بَقَرَةٌ' } } : undefined),
} as unknown as Library;

describe('searching for activities', () => {
  const farm = activity('farm', { worldId: 'logic-lab', skills: ['visual-memory'], ageRange: [3, 6] });
  const text = searchText(farm, library, ['cow', 'gone']);
  const find = (change: Partial<typeof NO_FILTER>) => matches(farm, text, { ...NO_FILTER, ...change });

  it('finds titles, worlds, skills and pictures in every language', () => {
    for (const words of ['farm', 'FERME', 'logic', 'memoire', 'vache', 'بقرة', 'المزرعة', 'cow farm', '']) expect(find({ words }), words).toBe(true);
    for (const words of ['horse', 'farm horse']) expect(find({ words }), words).toBe(false);
  });
  it('finds a kind of game by its name, although the title says something else', () => {
    const pawns = activity('pawns', { title: { en: 'Battle of the pawns' }, engine: { id: 'chess', version: '1.0.0' }, templateId: 'chess-puzzle' });
    const shows = (words: string) => matches(pawns, searchText(pawns, library, []), { ...NO_FILTER, words });
    for (const words of ['chess', 'échecs', 'شطرنج', 'pawns', 'checkmate']) expect(shows(words), words).toBe(true);
    for (const words of ['draughts', 'memory']) expect(shows(words), words).toBe(false);
  });
  it('knows what else people call a kind of game', () => {
    const shows = (engineId: string, templateId: string, words: string) => {
      const game = activity('game', { engine: { id: engineId, version: '1.0.0' }, templateId } as Partial<Activity>);
      return matches(game, searchText(game, library, []), { ...NO_FILTER, words });
    };
    expect(shows('draughts', 'draughts-puzzle', 'checkers')).toBe(true);
    expect(shows('codes', 'read-with-fingers', 'Braille')).toBe(true);
    expect(shows('codes', 'roman-numerals', 'braille')).toBe(false);
  });
  it('finds an Arabic word with its article, as people type it', () => {
    const shows = (engineId: string, words: string) => {
      const game = activity('game', { engine: { id: engineId, version: '1.0.0' } });
      return matches(game, searchText(game, library, []), { ...NO_FILTER, words });
    };
    for (const [engineId, words] of [['draughts', 'الداما'], ['sudoku', 'السودوكو'], ['sudoku', 'السُّودُوكُو']]) expect(shows(engineId, words), words).toBe(true);
    // "ال" alone, or at the beginning of a name, is no article that can be left out.
    expect(shows('sudoku', 'الس')).toBe(false);
  });
  it('finds every game with numbers under the name of the subject', () => {
    for (const { id, engineId, group } of CATALOG.templates) {
      const game = activity('game', { engine: { id: engineId, version: '1.0.0' }, templateId: id } as Partial<Activity>);
      const text = searchText(game, { ...library, catalog: CATALOG } as unknown as Library, []);
      const found = ['math', 'maths', 'mathématiques', 'رياضيات', 'الرياضيات'].filter((words) => matches(game, text, { ...NO_FILTER, words }));
      expect(found, id).toHaveLength(group === 'math' ? 5 : 0);
    }
  });
  it('takes only an article for an article', () => {
    const shows = (title: string, words: string) => {
      const game = activity('game', { title: { en: 'Game', ar: title } });
      return matches(game, searchText(game, library, []), { ...NO_FILTER, words });
    };
    expect(shows('لُعْبَةُ الْأَلْوَان', 'ألوان')).toBe(true);
    expect(shows('حَيَوَانَاتُ الْمَزْرَعَة', 'ألوان')).toBe(false);
    expect(shows('حَيَوَانَاتُ الْمَزْرَعَة', 'الحيوانات')).toBe(true);
    // Arabic writes small words together with the next one, and leaves out a letter of the article.
    expect(shows('أَسْئِلَةٌ لِلْأَذْكِيَاء', 'الأذكياء')).toBe(true);
    expect(shows('حُرُوفٌ وَأَلْوَان', 'الألوان')).toBe(true);
    expect(shows('وَقْتٌ لِلَّعِب', 'اللعب')).toBe(true);
    for (const [title, words] of [['الْقِرَاءَةُ بِطَلَاقَة', 'الطلاقة'], ['الْحَلَقَاتُ لِتَكْرَارِ الْأَوَامِر', 'التكرار'], ['بِأَمَانٍ عَلَى الْإِنْتَرْنِت', 'الأمان']]) expect(shows(title, words), words).toBe(true);
    // But many a short word only begins with such a letter.
    for (const [title, words] of [['وَاحِدٌ لِكُلِّ وَاحِد', 'الأحد'], ['لِنَقْرَأْ مَعًا', 'النقر']]) expect(shows(title, words), words).toBe(false);
  });
  it('takes the name of a picture as it is: a penguin is not on the way, and a card has no energy', () => {
    const names: Record<string, string> = { penguin: 'بِطْرِيق', card: 'بِطَاقَة', compass: 'بُوصَلَة', truck: 'شَاحِنَة' };
    const album = { ...library, resource: (id: string) => ({ name: { en: id, ar: names[id] } }) } as unknown as Library;
    const named = searchText(farm, album, Object.keys(names));
    const shows = (words: string) => matches(farm, named, { ...NO_FILTER, words });
    for (const words of ['البطريق', 'بطريق', 'البطاقة', 'البوصلة', 'الشاحنة']) expect(shows(words), words).toBe(true);
    for (const words of ['الطريق', 'الطاقة', 'الوصلة']) expect(shows(words), words).toBe(false);
  });
  it('finds the second thing of a picture with its article', () => {
    for (const [name, words] of [['أَرْنَبٌ وَجَزَرَة', 'الجزرة'], ['حليب وبسكويت', 'البسكويت'], ['قطار وسيارة', 'السيارة'], ['علبة بألوان', 'الألوان'], ['أرنب وجزرة', 'الأرنب']]) {
      const album = { ...library, resource: () => ({ name: { en: 'Two things', ar: name } }) } as unknown as Library;
      expect(matches(farm, searchText(farm, album, ['two']), { ...NO_FILTER, words: words! }), words).toBe(true);
    }
  });
  it('has other words only for kinds of games that exist', () => {
    const known = new Set<string>([...ENGINE_IDS, ...CATALOG.templates.map(({ id }) => id)]);
    expect(KINDS_WITH_OTHER_WORDS.filter((id) => !known.has(id))).toEqual([]);
  });
  it('combines world, kind and age', () => {
    expect(find({ worldId: 'logic-lab', engineId: 'memory', age: 6 })).toBe(true);
    expect(find({ worldId: 'number-kingdom' })).toBe(false);
    expect(find({ engineId: 'sorting' })).toBe(false);
    expect(find({ age: 7 })).toBe(false);
  });
  it('finds lessons as a kind of their own, which belong to no world', () => {
    const lesson = zSequence.parse({ schema: 1, id: 'week', version: 1, title: { en: 'A week' }, steps: [], ageRange: [4, 6], createdAt: farm.createdAt, updatedAt: farm.updatedAt });
    const shows = (change: Partial<typeof NO_FILTER>) => matches(lesson, searchText(lesson, library, ['cow']), { ...NO_FILTER, ...change });
    expect(shows({ engineId: LESSON_KIND, words: 'vache week', age: 5 })).toBe(true);
    for (const change of [{ engineId: STORY_KIND }, { engineId: 'memory' }, { worldId: 'logic-lab' }, { age: 7 }]) expect(shows(change)).toBe(false);
  });
  it('knows when nothing is filtered', () => {
    expect(isFiltered(NO_FILTER)).toBe(false);
    expect(isFiltered({ ...NO_FILTER, words: '  ' })).toBe(false);
    expect(isFiltered({ ...NO_FILTER, age: 3 })).toBe(true);
  });
});

it('shows the chosen language first and follows the worlds and their paths', () => {
  const list = [
    activity('free'),
    activity('arabic', { languages: ['ar'], worldId: 'number-kingdom' }),
    activity('logic', { worldId: 'logic-lab' }),
    activity('last', { worldId: 'number-kingdom', mastery: true, order: 0 }),
    activity('second', { worldId: 'number-kingdom', order: 2 }),
    activity('first', { worldId: 'number-kingdom', order: 1 }),
  ];
  expect(list.sort(inBrowsingOrder(library, 'en')).map(({ id }) => id)).toEqual(['first', 'second', 'last', 'logic', 'free', 'arabic']);
});

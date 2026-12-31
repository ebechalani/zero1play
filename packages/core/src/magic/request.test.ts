import { describe, expect, it } from 'vitest';
import { parseTeacherRequest, type TeacherRequest } from './request.ts';

/** Only what the sentence says. Everything that is not named here must be empty. */
const nothing: Omit<TeacherRequest, 'writtenIn'> = { count: null, lang: null, age: null, range: null, difficulty: null, topicWords: [], engineHints: [], themeHint: null };
const understands = (text: string, expected: Partial<TeacherRequest>) => expect(parseTeacherRequest(text), text).toEqual({ writtenIn: 'en', ...nothing, ...expected });

describe('parseTeacherRequest', () => {
  it('reads the same wish in three languages', () => {
    const wish = { count: 5, lang: 'fr', age: [5, 5], range: [1, 10], engineHints: ['counting'], themeHint: 'farm' } as const;
    const same = (changes: Partial<TeacherRequest>) => ({ ...wish, age: [5, 5], range: [1, 10], engineHints: ['counting'], ...changes }) as Partial<TeacherRequest>;
    understands('Create five activities in French for 5-year-old children to learn the numbers from 1 to 10 using farm animals', same({ topicWords: ['farm', 'animals'] }));
    understands(
      'Crée cinq activités en français pour des enfants de 5 ans pour apprendre les nombres de 1 à 10 avec les animaux de la ferme',
      same({ writtenIn: 'fr', topicWords: ['animaux', 'ferme'] }),
    );
    understands(
      'أنشئ خمسة أنشطة باللغة الفرنسية للأطفال بعمر ٥ سنوات لتعلم الأعداد من ١ إلى ١٠ باستخدام حيوانات المزرعة',
      same({ writtenIn: 'ar', topicWords: ['حيوانات', 'المزرعة'] }),
    );
  });

  it('makes nothing up when there is nothing to understand', () => {
    for (const text of ['', '   ', '!!! ???', '...']) understands(text, {});
  });

  it('counts activities, not children, minutes or numbers to learn', () => {
    understands('I have 20 children aged 4 to 6. I need activities about shapes and colours', { age: [4, 6], topicWords: ['shapes', 'colours'] });
    understands('10 minute activities for grade 3: write English words about the kitchen', {
      lang: 'en',
      age: [8, 9],
      topicWords: ['kitchen'],
      engineHints: ['match-words'],
      // A place that is the topic is also a good setting, as with the farm animals above.
      themeHint: 'kitchen',
    });
    understands('Create 3 to 5 games for third grade about transport', { count: 5, age: [8, 9], topicWords: ['transport'] });
    understands('Make a memory game about fruits with a space theme', { count: 1, topicWords: ['fruits'], engineHints: ['memory'], themeHint: 'space' });
    expect(parseTeacherRequest('لعبتين عن الأشكال للصف الأول')).toMatchObject({ count: 2, age: [6, 7] });
  });

  it('reads ages in every way that teachers write them', () => {
    const age = (text: string) => parseTeacherRequest(text).age;
    expect(age('for 3, 4 and 5 year olds')).toEqual([3, 5]);
    expect(age('Des jeux pour les 5/6 ans')).toEqual([5, 6]);
    expect(age('أريد إعداد ثلاث ألعاب باللغة العربية للأطفال من 4 إلى 6 سنوات عن الفواكه والخضار')).toEqual([4, 6]);
    expect(age('KG2, 4 listening games: animal sounds')).toEqual([4, 5]);
    expect(age('Prépare 2 fiches de tri pour le CE1 : formes et couleurs')).toEqual([7, 8]);
    expect(age('trois jeux pour ma maternelle')).toEqual([3, 6]);
    expect(age('games about animals')).toBeNull();
    expect(age('a game for my 40 year old colleague')).toBeNull();
  });
  it('keeps an age and a number of games apart', () => {
    understands('age 5, 3 games', { count: 3, age: [5, 5] });
  });

  it('reads the numbers to practise, also in words', () => {
    const range = (text: string) => parseTeacherRequest(text).range;
    expect(range('count to 20 with apples')).toEqual([1, 20]);
    expect(range("compter jusqu'à vingt-cinq")).toEqual([1, 25]);
    expect(range('العد حتى خمسة عشر')).toEqual([1, 15]);
    expect(range('numbers 1, 2 and 3')).toEqual([1, 3]);
    expect(range('numbers from ten to 5')).toEqual([5, 10]);
    expect(range('shapes and colours')).toBeNull();
  });

  it('recognises games and levels by what people call them', () => {
    expect(parseTeacherRequest('KG2, 4 listening games: animal sounds')).toMatchObject({ count: 4, engineHints: ['listen-select'], topicWords: ['animal'] });
    expect(parseTeacherRequest('Prépare 2 fiches de tri pour le CE1 : formes et couleurs')).toMatchObject({ writtenIn: 'fr', count: 2, engineHints: ['sorting'], topicWords: ['formes', 'couleurs'] });
    expect(parseTeacherRequest('memory with robots')).toMatchObject({ engineHints: ['memory', 'robot-grid'], topicWords: ['robots'] });
    expect(parseTeacherRequest('a puzzle and a maze with farm animals')).toMatchObject({ engineHints: ['jigsaw', 'maze'], topicWords: ['farm', 'animals'] });
    expect(parseTeacherRequest('Un casse-tête et un jeu des différences avec des fruits')).toMatchObject({ engineHints: ['jigsaw', 'differences'], topicWords: ['fruits'] });
    expect(parseTeacherRequest('متاهة وأحجية عن الحيوانات')).toMatchObject({ engineHints: ['maze', 'jigsaw'], topicWords: ['الحيوانات'] });
    expect(parseTeacherRequest('discover farm animals, then a quiz')).toMatchObject({ engineHints: ['discover', 'quiz'], topicWords: ['farm', 'animals'] });
    expect(parseTeacherRequest('Un imagier et un quiz sur les fruits')).toMatchObject({ engineHints: ['discover', 'quiz'], topicWords: ['fruits'] });
    expect(parseTeacherRequest('اكتشاف الفواكه ثم مسابقة')).toMatchObject({ engineHints: ['discover', 'quiz'], topicWords: ['الفواكه'] });
    understands('Je voudrais trois jeux faciles sur le thème de la ferme pour mes petits élèves de maternelle', {
      writtenIn: 'fr',
      count: 3,
      age: [3, 6],
      difficulty: 1,
      topicWords: ['ferme'],
      themeHint: 'farm',
    });
  });
  it('keeps numbers as the topic when nothing else is named', () => {
    understands('learn the numbers', { topicWords: ['numbers'], engineHints: ['counting'] });
  });

  it('reads Arabic words with their joined prefixes, hamza and vowel marks', () => {
    const arabic = parseTeacherRequest('أريد إعداد ثلاث ألعاب باللغة العربية للأطفال من 4 إلى 6 سنوات عن الفواكه والخضار');
    expect(arabic).toMatchObject({ writtenIn: 'ar', count: 3, lang: 'ar', topicWords: ['الفواكه', 'الخضار'] });
    const spelled = (text: string) => ({ ...parseTeacherRequest(text), topicWords: [] });
    expect(spelled('تعلم الارقام من ١ الى ١٠')).toEqual(spelled('تَعَلُّمُ الأَرْقَامِ مِنْ 1 إِلَى 10'));
    expect(spelled('تعلم الارقام من ١ الى ١٠').range).toEqual([1, 10]);
  });

  it('stays calm with very long or strange input', () => {
    const start = performance.now();
    expect(parseTeacherRequest('farm animals 5 '.repeat(2000)).topicWords).toEqual(['farm', 'animals']);
    expect(performance.now() - start).toBeLessThan(1500);
    expect(() => parseTeacherRequest('99999999999999999999 games constructor __proto__ \u0000 \u{1F469}\u200D\u{1F3EB}')).not.toThrow();
  });
});

import { describe, expect, it } from 'vitest';
import { unvowelledWords } from './vowels.ts';

describe('the check for vowel marks', () => {
  it.each(['تُفَّاحَة', 'سَيَّارَةُ إِطْفَاء', 'بُرْتُقَالَة', 'اَلشَّمْسُ', 'الشَّمْسُ كَبِيرَةٌ', 'وَالْقَمَر', 'لِلْأَطْفَالِ', 'لِلشَّمْسِ', 'آيْس كَرِيم', 'صَارُوخ', 'إِلَى الأَمَام!', 'فِي', 'عَلَى', 'A', '٣ نُجُوم'])(
    'accepts %s',
    (text) => expect(unvowelledWords(text)).toEqual([]),
  );
  it.each([
    ['تفاحة', ['تفاحة']],
    ['هٰذِهِ شمس كَبِيرَة', ['شمس']],
    ['كَلب صَغِير', ['كَلب']],
    ['بُرتُقَالَة', ['بُرتُقَالَة']],
  ])('finds the gaps in %s', (text, words) => expect(unvowelledWords(text)).toEqual(words));
});

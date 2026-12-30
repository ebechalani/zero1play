// An order in Arabic speaks to one boy or to one girl. Our games speak to every child, so
// they say what we do: "نَضَعُ" and "لِنَبْحَثْ" instead of "ضَعْ" and "اِبْحَثْ". This finds
// the orders that games are tempted to give, for the tests of everything that children read.
const VERBS =
  'اِبْحَث اِبْدَأ اِجْمَع اِحْفَظ اِخْتَر اِخْلِط اِدْفَع اِرْجِع اُرْسُم اِسْأَل اِسْتَعِدّ اِسْتَمِع اِسْحَب اِصْنَع اِضْغَط اِطْرَح اِعْثُر اِفْتَح اِقْرَأ اُكْتُب ' +
  'اِكْتَشِف اِكْشِف اِلْتَقِط اِلْعَب اِلْمَس اِمْلَأ اِنْتَظِر اُنْظُر أَحْضِر أَصْلِح أَضِئ أَظْهِر أَعْط أَعِد أَكْمِل أَمْسِك تَتَبَّع تَذَكَّر تَعَرَّف ' +
  'جَرِّب حَلِّق حَمِّل حَوِّط خَمِّن رَتِّب زَيِّن سَاعِد شَغِّل صَنِّف طَابِق قَابِل نَاوِل زِد صِل ضَع ضُمّ عُدّ قُد قُصّ قُل';

const SIGN = '[\\u0621-\\u063A\\u0641-\\u0652\\u0670\\u0671]';
const MARKS = '[\\u064B-\\u0652\\u0670]*';
/** A letter may carry a doubling and a vowel, typed in either order. */
const doubledFirst = (text: string) => text.replace(/([\u064B-\u0650\u0652]+)\u0651/g, '\u0651$1');
/** Inside a sentence, the first alif is written without its vowel: "ثُمَّ اخْتَرْ". */
const verbs = VERBS.split(' ').map((verb) => doubledFirst(verb).replace(/^ا[\u064F\u0650]/, `ا${MARKS}`));
const ORDER = new RegExp(`(?<!${SIGN})(?:[وف]\u064E)?(?:${verbs.join('|')})${MARKS}(?:(?:هَا|هُم|هُ|ه|نِي|نَا)${MARKS})?(?!${SIGN})`, 'g');

/** The words of an Arabic text with vowel marks that tell one boy what to do. */
export function ordersIn(text: string): string[] {
  return [...doubledFirst(text).matchAll(ORDER)].map(({ index, 0: word }) => text.slice(index, index + word.length));
}

import { definePlural, defineStrings } from '@zero1/i18n';

/** For children, who see the title under "New adventures are available!". */
export const TITLES = defineStrings('admin.release-titles', {
  first: { en: 'A whole world to discover', fr: 'Tout un monde à découvrir', ar: 'عَالَمٌ كَامِلٌ نَكْتَشِفُهُ' },
  pack: { en: 'New: {name}', fr: 'Nouveau : {name}', ar: 'جَدِيدٌ: {name}' },
  better: { en: 'Everything is even better', fr: 'Tout est encore mieux', ar: 'كُلُّ شَيْءٍ صَارَ أَجْمَلَ' },
});

export const NEW_FOR_CHILDREN = {
  mission: definePlural('admin.release-titles.missions', {
    en: { one: 'a new story', other: '{count} new stories' },
    fr: { one: 'une nouvelle histoire', other: '{count} nouvelles histoires' },
    ar: { one: 'قِصَّةٌ جَدِيدَةٌ', two: 'قِصَّتَانِ جَدِيدَتَانِ', few: '{count} قِصَصٍ جَدِيدَةٍ', many: '{count} قِصَّةً جَدِيدَةً', other: '{count} قِصَّةٍ جَدِيدَةٍ' },
  }),
  activity: definePlural('admin.release-titles.games', {
    en: { one: 'a new game', other: '{count} new games' },
    fr: { one: 'un nouveau jeu', other: '{count} nouveaux jeux' },
    ar: { one: 'لُعْبَةٌ جَدِيدَةٌ', two: 'لُعْبَتَانِ جَدِيدَتَانِ', few: '{count} أَلْعَابٍ جَدِيدَةٍ', many: '{count} لُعْبَةً جَدِيدَةً', other: '{count} لُعْبَةٍ جَدِيدَةٍ' },
  }),
  resource: definePlural('admin.release-titles.pictures', {
    en: { one: 'a new picture', other: '{count} new pictures' },
    fr: { one: 'une nouvelle image', other: '{count} nouvelles images' },
    ar: { one: 'صُورَةٌ جَدِيدَةٌ', two: 'صُورَتَانِ جَدِيدَتَانِ', few: '{count} صُوَرٍ جَدِيدَةٍ', many: '{count} صُورَةً جَدِيدَةً', other: '{count} صُورَةٍ جَدِيدَةٍ' },
  }),
  reward: definePlural('admin.release-titles.rewards', {
    en: { one: 'a new reward', other: '{count} new rewards' },
    fr: { one: 'une nouvelle récompense', other: '{count} nouvelles récompenses' },
    ar: { one: 'مُكَافَأَةٌ جَدِيدَةٌ', two: 'مُكَافَأَتَانِ جَدِيدَتَانِ', few: '{count} مُكَافَآتٍ جَدِيدَةٍ', many: '{count} مُكَافَأَةً جَدِيدَةً', other: '{count} مُكَافَأَةٍ جَدِيدَةٍ' },
  }),
};

/** For grown-ups, who find the notes beside a pack that has an update. */
const N = defineStrings('admin.release-notes', {
  packs: { en: 'New packs: {names}.', fr: 'Nouveaux packs : {names}.', ar: 'حزم جديدة: {names}.' },
  activity: { en: 'New activities: {names}.', fr: 'Nouvelles activités : {names}.', ar: 'أنشطة جديدة: {names}.' },
  sequence: { en: 'New lessons: {names}.', fr: 'Nouvelles leçons : {names}.', ar: 'دروس جديدة: {names}.' },
  mission: { en: 'New stories: {names}.', fr: 'Nouvelles histoires : {names}.', ar: 'قصص جديدة: {names}.' },
  resource: { en: 'New pictures: {names}.', fr: 'Nouvelles images : {names}.', ar: 'صور جديدة: {names}.' },
  improved: { en: 'Small improvements.', fr: 'De petites améliorations.', ar: 'تحسينات صغيرة.' },
});
export const NOTES = {
  ...N,
  rest: definePlural('admin.release-notes.rest', {
    en: { one: ' and {count} more', other: ' and {count} more' },
    fr: { one: ' et {count} autre', other: ' et {count} autres' },
    ar: { one: ' وعنصر آخر', two: ' وعنصران آخران', few: ' و{count} عناصر أخرى', many: ' و{count} عنصرًا آخر', other: ' و{count} عنصر آخر' },
  }),
};

export const W = defineStrings('admin.release-words', {
  and: { en: ' and ', fr: ' et ', ar: ' وَ' },
  comma: { en: ', ', fr: ', ', ar: '، ' },
});

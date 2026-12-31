// What teachers can change.
import type { LocalizedText, SettingSpec } from '@zero1/core';
import { setLevel } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';
import type { OrderConfig, Years } from './logic.ts';
import { HISTORY_IDS, STORY_IDS, type HistoryId, type StoryId } from './tales.ts';

const NAMES: Record<StoryId | HistoryId, LocalizedText> = {
  apple: text('An apple is eaten', 'La pomme croquée', 'أكل تفاحة'),
  snowman: text('The snowman melts', 'Le bonhomme de neige fond', 'ذوبان رجل الثلج'),
  hen: text('From egg to hen', 'De l’œuf à la poule', 'من البيضة إلى الدجاجة'),
  flower: text('From seed to flower', 'De la graine à la fleur', 'من البذرة إلى الزهرة'),
  candle: text('The candle burns down', 'La bougie qui brûle', 'احتراق الشمعة'),
  dressing: text('Getting dressed', 'S’habiller', 'ارتداء الملابس'),
  cake: text('Baking a cake', 'Faire un gâteau', 'خبز كعكة'),
  house: text('Building a house', 'Construire une maison', 'بناء بيت'),
  butterfly: text('From caterpillar to butterfly', 'De la chenille au papillon', 'من اليرقة إلى الفراشة'),
  day: text('From morning to night', 'Du matin au soir', 'من الصباح إلى الليل'),
  letter: text('A letter travels', 'Le voyage d’une lettre', 'رحلة رسالة'),
  pencils: text('From tree to pencil', 'De l’arbre au crayon', 'من الشجرة إلى القلم'),
  travel: text('How people travelled', 'Comment on voyageait', 'كيف سافر الناس'),
  braille: text('The life of Louis Braille', 'La vie de Louis Braille', 'حياة لويس برايل'),
  messages: text('How people wrote and sent messages', 'Comment on écrivait et envoyait des messages', 'كيف كتب الناس وأرسلوا الرسائل'),
  space: text('The way to the stars', 'Le chemin des étoiles', 'الطريق إلى النجوم'),
};
const options = <Id extends StoryId | HistoryId>(ids: readonly Id[]) => ids.map((value) => ({ value, label: NAMES[value] }));
/** An empty choice means all of them, so that there is always something to play. */
const orAll = <Id extends string>(all: readonly Id[], chosen: readonly string[]) => (chosen.length > 0 ? all.filter((id) => chosen.includes(id)) : [...all]);

export const settings: SettingSpec<OrderConfig>[] = [
  {
    id: 'kind', type: 'choice', visible: ({ mode }) => mode === 'numbers',
    label: text('Numbers', 'Nombres', 'الأعداد'),
    options: [
      { value: 'whole', label: text('Whole numbers: 7, 34', 'Nombres entiers : 7, 34', 'أعداد صحيحة: 7، 34') },
      { value: 'negative', label: text('Also below zero: −3', 'Aussi sous zéro : −3', 'مع أعداد تحت الصفر: −3') },
      { value: 'decimal', label: text('Decimal numbers: 2.5', 'Nombres décimaux : 2,5', 'أعداد عشرية: 2.5') },
    ],
    get: (config) => config.kind,
    set: (config, kind) => ({ ...config, kind: kind as OrderConfig['kind'] }),
  },
  {
    id: 'max', type: 'number', level: true, min: 10, max: 1000, step: 10, visible: ({ mode }) => mode === 'numbers',
    label: text('Largest number', 'Plus grand nombre', 'أكبر عدد'),
    help: text('Decimal numbers go up to a tenth of it.', 'Les nombres décimaux vont jusqu’au dixième de ce nombre.', 'تصل الأعداد العشرية إلى عُشر هذا العدد.'),
    get: (config, level) => config.levels[level].max,
    set: (config, max, level) => setLevel(config, level, { max }),
  },
  {
    id: 'down', type: 'choice', level: true, visible: ({ mode }) => mode === 'numbers',
    label: text('Direction', 'Sens', 'الاتجاه'),
    options: [
      { value: 'up', label: text('From small to large', 'Du plus petit au plus grand', 'من الأصغر إلى الأكبر') },
      { value: 'down', label: text('From large to small', 'Du plus grand au plus petit', 'من الأكبر إلى الأصغر') },
      { value: 'both', label: text('Now one, now the other', 'Tantôt l’un, tantôt l’autre', 'مرة هكذا ومرة بالعكس') },
    ],
    get: (config, level) => config.levels[level].down,
    set: (config, down, level) => setLevel(config, level, { down: down as OrderConfig['levels'][1]['down'] }),
  },
  {
    id: 'letters', type: 'choice', level: true, visible: ({ mode }) => mode === 'letters',
    label: text('What is put in order', 'Ce que l’on range', 'ما يُرتَّب'),
    options: [
      { value: 'neighbours', label: text('Letters that follow each other', 'Des lettres qui se suivent', 'حروف متتالية') },
      { value: 'gaps', label: text('Letters from anywhere', 'Des lettres de partout', 'حروف متفرقة') },
      { value: 'words', label: text('Words, by their first letters', 'Des mots, d’après leur première lettre', 'كلمات بحسب حرفها الأول') },
    ],
    get: (config, level) => config.levels[level].letters,
    set: (config, letters, level) => setLevel(config, level, { letters: letters as OrderConfig['levels'][1]['letters'] }),
  },
  {
    id: 'small', type: 'toggle', visible: ({ mode }) => mode === 'letters',
    label: text('Small letters', 'Lettres minuscules', 'حروف لاتينية صغيرة'),
    get: (config) => config.small,
    set: (config, small) => ({ ...config, small }),
  },
  {
    id: 'stories', type: 'multi', visible: ({ mode }) => mode === 'story',
    label: text('Stories', 'Histoires', 'القصص'),
    options: options(STORY_IDS),
    get: (config) => config.stories,
    set: (config, stories) => ({ ...config, stories: orAll(STORY_IDS, stories) }),
  },
  {
    id: 'histories', type: 'multi', visible: ({ mode }) => mode === 'history',
    label: text('Stories from real life', 'Histoires vraies', 'قصص من الواقع'),
    options: options(HISTORY_IDS),
    get: (config) => config.histories,
    set: (config, histories) => ({ ...config, histories: orAll(HISTORY_IDS, histories) }),
  },
  {
    id: 'years', type: 'choice', level: true, visible: ({ mode }) => mode === 'history',
    label: text('Years', 'Années', 'السنوات'),
    options: [
      { value: 'cards', label: text('Written on the cards', 'Écrites sur les cartes', 'مكتوبة على البطاقات') },
      { value: 'places', label: text('Written at the places', 'Écrites sur les places', 'مكتوبة على الأماكن') },
      { value: 'hidden', label: text('Shown when a card is right', 'Montrées quand la carte est bien placée', 'تظهر بعد وضع البطاقة في مكانها') },
    ],
    get: (config, level) => config.levels[level].years,
    set: (config, years, level) => setLevel(config, level, { years: years as Years }),
  },
  {
    id: 'count', type: 'number', level: true, min: 3, max: 8, visible: ({ mode }) => mode !== 'sentence',
    label: text('Cards', 'Cartes', 'البطاقات'),
    help: text('Stories have six pictures at most.', 'Les histoires ont six images au plus.', 'لا تزيد القصة على ست صور.'),
    get: (config, level) => config.levels[level].count,
    set: (config, count, level) => setLevel(config, level, { count }),
  },
];

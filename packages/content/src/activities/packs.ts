// The ZERO1 PACKS of the starter collection: what each one contains, and its activities.
import type { PackItem } from '@zero1/core';
import { range, text, type ActivitySeed } from './seed.ts';

export interface PackSeed {
  pack: Omit<PackItem, 'resourceIds' | 'activityIds' | 'sequenceIds' | 'missionIds' | 'languages' | 'order'> & { languages?: PackItem['languages'] };
  /** Resources of the core library this pack is about. Its own pictures are added by themselves. */
  resources: string[];
  activities: Omit<ActivitySeed, 'world'>[];
  lesson: { id: string; title: ReturnType<typeof text>; description: ReturnType<typeof text> };
}

const LETTERS = ['alif', 'ba', 'ta', 'tha', 'jim', 'hah', 'kha', 'dal', 'dhal', 'ra', 'zay', 'sin', 'shin', 'sad', 'dad', 'tah', 'zah', 'ayn', 'ghayn', 'fa', 'qaf', 'kaf', 'lam', 'mim', 'nun', 'ha', 'waw', 'ya'].map((name) => `letter-ar-${name}`);
const VEHICLES = ['car', 'bus', 'bicycle', 'train', 'airplane', 'boat', 'helicopter', 'truck', 'ambulance', 'fire-truck', 'tractor'];
const PARTS = ['gear', 'battery', 'motor', 'wheel', 'light-bulb', 'robot-arm', 'antenna', 'switch', 'magnet', 'screwdriver', 'sensor'];
const FARM_ANIMALS = ['cow', 'horse', 'sheep', 'hen', 'duck', 'goat', 'donkey', 'rabbit'];

export const PACKS: PackSeed[] = [
  {
    pack: {
      id: 'pack-farm', color: '#5CC45A', coverId: 'barn', ageRange: [3, 7],
      name: text('Farm Animals', 'Les animaux de la ferme', 'حَيَوَانَاتُ الْمَزْرَعَة'),
      description: text('Meet the animals and find out who gives us milk and eggs.', 'Rencontre les animaux et découvre qui nous donne le lait et les œufs.', 'لِنَتَعَرَّفْ إِلَى الْحَيَوَانَاتِ، وَنَكْتَشِفْ مَنْ يُعْطِينَا الْحَلِيبَ وَالْبَيْض.'),
    },
    resources: [...FARM_ANIMALS, 'chick', 'egg', 'milk'],
    activities: [
      { id: 'farm-hello', template: 'listen-pick', ages: [3, 6], skills: ['listening-vocabulary'], background: 'bg-farm', title: text('Hello, animals!', 'Bonjour les animaux !', 'مَرْحَبًا أَيَّتُهَا الْحَيَوَانَات!'), resources: FARM_ANIMALS },
      { id: 'farm-shadows', template: 'match-shadows', ages: [3, 6], skills: ['matching'], background: 'bg-farm', title: text('Shadows in the farmyard', 'Les ombres de la ferme', 'ظِلَالٌ فِي سَاحَةِ الْمَزْرَعَة'), resources: ['cow', 'horse', 'sheep', 'hen', 'duck', 'goat', 'barn', 'windmill'] },
      { id: 'farm-pairs', template: 'memory-pictures', ages: [3, 7], skills: ['visual-memory'], background: 'bg-farm', title: text('Farm pairs', 'Les paires de la ferme', 'ذَاكِرَةُ الْمَزْرَعَة'), resources: [...FARM_ANIMALS, 'chick', 'scarecrow'] },
      { id: 'farm-who-gives-what', template: 'match-related', ages: [4, 7], skills: ['daily-life', 'matching'], background: 'bg-farm', title: text('Who gives us what?', 'Qui nous donne quoi ?', 'مَنْ يُعْطِينَا مَاذَا؟'), resources: ['cow', 'milk', 'hen', 'egg', 'bee', 'honey', 'tree', 'apple', 'wheat', 'bread'], preset: { pairs: [{ a: 'milk', b: 'cow' }, { a: 'egg', b: 'hen' }, { a: 'honey', b: 'bee' }, { a: 'apple', b: 'tree' }, { a: 'bread', b: 'wheat' }] } },
      { id: 'farm-count', template: 'count-objects', ages: [3, 7], skills: ['count-to-10'], background: 'bg-farm', title: text('Count on the farm', 'Compte à la ferme', 'لِنَعُدَّ فِي الْمَزْرَعَة'), resources: ['chick', 'egg', 'sheep'] },
      { id: 'farm-tractor', template: 'robot-first-steps', ages: [5, 9], skills: ['sequencing-commands'], background: 'bg-farm', title: text('Drive the tractor home', 'Ramène le tracteur à la ferme', 'لِنُعِدِ الْجَرَّارَ إِلَى الْحَظِيرَة'), resources: ['barn', 'haystack', 'water-well'], preset: { robotId: 'tractor' } },
    ],
    lesson: { id: 'lesson-farm', title: text('A day on the farm', 'Une journée à la ferme', 'يَوْمٌ فِي الْمَزْرَعَة'), description: text('Listen, match, count and find the way.', 'Écouter, associer, compter et trouver le chemin.', 'نَسْتَمِعُ وَنُطَابِقُ وَنَعُدُّ وَنَجِدُ الطَّرِيق.') },
  },
  {
    pack: {
      id: 'pack-space', color: '#8B5CF6', coverId: 'astronaut', ageRange: [4, 10],
      name: text('Space Adventure', "Aventure dans l'espace", 'مُغَامَرَةٌ فِي الْفَضَاء'),
      description: text('Fly past planets, meet a friendly alien and drive a moon rover.', "Survole les planètes, rencontre un gentil extraterrestre et conduis un rover lunaire.", 'لِنُحَلِّقْ قُرْبَ الْكَوَاكِبِ، وَنُقَابِلْ كَائِنًا فَضَائِيًّا لَطِيفًا، وَنَقُدْ عَرَبَةً عَلَى الْقَمَر.'),
    },
    resources: ['rocket', 'planet', 'earth', 'moon', 'star', 'sun', 'telescope'],
    activities: [
      { id: 'space-words', template: 'listen-pick', ages: [4, 8], skills: ['listening-vocabulary'], background: 'bg-space', title: text('Words from space', "Les mots de l'espace", 'كَلِمَاتٌ مِنَ الْفَضَاء'), resources: ['astronaut', 'alien', 'ufo', 'satellite', 'comet', 'moon-rover', 'rocket', 'planet'] },
      { id: 'space-pairs', template: 'memory-pictures', ages: [4, 9], skills: ['visual-memory'], background: 'bg-space', title: text('Space pairs', "Les paires de l'espace", 'ذَاكِرَةُ الْفَضَاء'), resources: ['astronaut', 'alien', 'ufo', 'satellite', 'comet', 'moon-rover', 'space-station', 'rocket', 'planet'] },
      { id: 'space-shadows', template: 'match-shadows', ages: [4, 8], skills: ['matching'], background: 'bg-space', title: text('Shadows in the stars', 'Ombres dans les étoiles', 'ظِلَالٌ بَيْنَ النُّجُوم'), resources: ['astronaut', 'ufo', 'satellite', 'moon-rover', 'space-station', 'rocket', 'telescope'] },
      { id: 'space-pattern', template: 'continue-pattern', ages: [5, 9], level: 2, skills: ['patterns-ab'], background: 'bg-space', title: text('The comet pattern', 'La suite des comètes', 'نَمَطُ الْمُذَنَّبَات'), resources: ['comet', 'star', 'planet', 'moon', 'ufo'] },
      { id: 'space-rover', template: 'robot-maze', ages: [6, 11], level: 2, skills: ['sequencing-commands', 'left-right'], background: 'bg-space', title: text('Drive the moon rover', 'Conduis le rover lunaire', 'لِنَقُدِ الْعَرَبَةَ الْقَمَرِيَّة'), resources: ['space-station', 'ufo', 'satellite'], preset: { robotId: 'moon-rover' } },
    ],
    lesson: { id: 'lesson-space', title: text('Mission to the stars', 'Mission vers les étoiles', 'مُهِمَّةٌ إِلَى النُّجُوم'), description: text('Words, memory, patterns and first steps in code.', 'Mots, mémoire, suites et premiers pas en code.', 'كَلِمَاتٌ وَذَاكِرَةٌ وَأَنْمَاطٌ وَخُطُوَاتٌ أُولَى فِي الْبَرْمَجَة.') },
  },
  {
    pack: {
      id: 'pack-lebanon', color: '#E0455A', coverId: 'lebanese-house', ageRange: [4, 11],
      name: text('Lebanon Discovery', 'À la découverte du Liban', 'اِكْتِشَافُ لُبْنَان'),
      description: text('Cedars, famous places, music and good things to eat.', 'Cèdres, lieux célèbres, musique et bonnes choses à manger.', 'أَرْزٌ وَأَمَاكِنُ شَهِيرَةٌ وَمُوسِيقَى وَأَطْعِمَةٌ لَذِيذَة.'),
    },
    resources: ['cedar', 'flag-lebanon', 'mountain'],
    activities: [
      { id: 'lebanon-words', template: 'listen-pick', ages: [4, 8], skills: ['listening-vocabulary', 'famous-places'], background: 'bg-beach', title: text('Listen to Lebanon', 'Écoute le Liban', 'لِنَسْتَمِعْ إِلَى لُبْنَان'), resources: ['cedar', 'pigeon-rocks', 'baalbek-temple', 'lebanese-house', 'phoenician-ship', 'oud', 'coffee-pot'] },
      { id: 'lebanon-pairs', template: 'memory-pictures', ages: [4, 9], skills: ['visual-memory'], background: 'bg-valley', title: text('Lebanon pairs', 'Les paires du Liban', 'صُوَرٌ مِنْ لُبْنَان'), resources: ['cedar', 'pigeon-rocks', 'baalbek-temple', 'lebanese-house', 'phoenician-ship', 'oud', 'tarboush', 'coffee-pot'] },
      {
        id: 'lebanon-taste', template: 'two-groups', ages: [5, 9], skills: ['sort-by-attribute', 'famous-places'], background: 'bg-city', title: text('Taste it or visit it?', 'On goûte ou on visite ?', 'نَتَذَوَّقُهُ أَمْ نَزُورُه؟'),
        resources: ['manakish', 'tabbouleh', 'kibbeh', 'baklava', 'pigeon-rocks', 'baalbek-temple', 'cedar', 'lebanese-house'],
        preset: {
          levels: { 3: { count: 6, rounds: 3 } },
          question: text('Do we taste it or visit it?', 'On le goûte ou on le visite ?', 'أَنَتَذَوَّقُهُ أَمْ نَزُورُه؟'),
          baskets: [
            { id: 'taste', label: text('Taste', 'Goûter', 'نَتَذَوَّق'), color: '#FF9640', iconId: 'spoon' },
            { id: 'visit', label: text('Visit', 'Visiter', 'نَزُور'), color: '#2563EB', iconId: 'map' },
          ],
          items: [
            ...['manakish', 'tabbouleh', 'kibbeh', 'baklava'].map((resourceId) => ({ resourceId, basketId: 'taste' })),
            ...['pigeon-rocks', 'baalbek-temple', 'cedar', 'lebanese-house'].map((resourceId) => ({ resourceId, basketId: 'visit' })),
          ],
        },
      },
      { id: 'lebanon-reading', template: 'picture-to-word', ages: [6, 11], level: 2, skills: ['reading-words'], background: 'bg-valley', title: text('Read about Lebanon', 'Lis les mots du Liban', 'لِنَقْرَأْ عَنْ لُبْنَان'), resources: ['cedar', 'baalbek-temple', 'phoenician-ship', 'oud', 'manakish', 'tabbouleh', 'kibbeh', 'baklava'] },
      { id: 'lebanon-baklava', template: 'count-tap', ages: [4, 8], skills: ['count-to-10'], background: 'bg-city', title: text('Sweets for our guests', 'Des douceurs pour nos invités', 'حَلْوَى لِضُيُوفِنَا'), resources: ['baklava'] },
    ],
    lesson: { id: 'lesson-lebanon', title: text('A trip through Lebanon', 'Un voyage au Liban', 'رِحْلَةٌ فِي لُبْنَان'), description: text('Places, food, music and words.', 'Lieux, cuisine, musique et mots.', 'أَمَاكِنُ وَطَعَامٌ وَمُوسِيقَى وَكَلِمَات.') },
  },
  {
    pack: {
      id: 'pack-christmas', color: '#E0455A', coverId: 'christmas-tree', ageRange: [3, 9], season: { from: '11-15', to: '01-15' },
      name: text('Christmas', 'Noël', 'عِيدُ الْمِيلَاد'),
      description: text('Decorate, count the gifts and drive the sleigh.', 'Décore, compte les cadeaux et conduis le traîneau.', 'لِنُزَيِّنْ، وَنَعُدَّ الْهَدَايَا، وَنَقُدِ الزَّلَّاجَة.'),
    },
    resources: ['star', 'snowflake'],
    activities: [
      { id: 'christmas-words', template: 'listen-pick', ages: [3, 7], skills: ['listening-vocabulary'], background: 'bg-winter', title: text('Words of Christmas', 'Les mots de Noël', 'كَلِمَاتُ عِيدِ الْمِيلَاد'), resources: ['christmas-tree', 'gift', 'snowman', 'santa-hat', 'jingle-bell', 'candle', 'stocking', 'reindeer'] },
      { id: 'christmas-pairs', template: 'memory-pictures', ages: [3, 8], skills: ['visual-memory'], background: 'bg-winter', title: text('Festive pairs', 'Paires de fête', 'ذَاكِرَةُ الْعِيد'), resources: ['christmas-tree', 'gift', 'snowman', 'santa-hat', 'jingle-bell', 'gingerbread', 'candy-cane', 'ornament', 'reindeer'] },
      { id: 'christmas-garland', template: 'continue-pattern', ages: [4, 8], skills: ['patterns-ab'], background: 'bg-winter', title: text('Make a garland', 'Prépare une guirlande', 'لِنَصْنَعْ حَبْلَ زِينَة'), resources: ['ornament', 'star', 'jingle-bell', 'candy-cane', 'snowflake'] },
      { id: 'christmas-gifts', template: 'count-objects', ages: [3, 7], skills: ['count-to-10'], background: 'bg-winter', title: text('Count under the tree', 'Compte sous le sapin', 'لِنَعُدَّ تَحْتَ الشَّجَرَة'), resources: ['gift', 'ornament', 'candle'] },
      { id: 'christmas-sleigh', template: 'robot-first-steps', ages: [5, 10], skills: ['sequencing-commands'], background: 'bg-winter', title: text('The way of the sleigh', 'Le chemin du traîneau', 'طَرِيقُ الزَّلَّاجَة'), resources: ['christmas-tree', 'snowman', 'gift'], preset: { robotId: 'sleigh' } },
    ],
    lesson: { id: 'lesson-christmas', title: text('Christmas is here', "C'est Noël", 'جَاءَ عِيدُ الْمِيلَاد'), description: text('Listen, remember, decorate, count and drive the sleigh.', 'Écouter, mémoriser, décorer, compter et conduire le traîneau.', 'نَسْتَمِعُ وَنَتَذَكَّرُ وَنُزَيِّنُ وَنَعُدُّ وَنَقُودُ الزَّلَّاجَة.') },
  },
  {
    pack: {
      id: 'pack-easter', color: '#FF8FBC', coverId: 'easter-basket', ageRange: [3, 9], season: { from: '02-20', to: '05-15' },
      name: text('Easter', 'Pâques', 'عِيدُ الْفِصْح'),
      description: text('Hunt for coloured eggs, meet the little lamb and discover maamoul.', 'Cherche les œufs colorés, rencontre le petit agneau et découvre les maamouls.', 'لِنَبْحَثْ عَنِ الْبَيْضِ الْمُلَوَّنِ، وَنَتَعَرَّفْ إِلَى الْحَمَلِ الصَّغِيرِ، وَنَكْتَشِفِ الْمَعْمُول.'),
    },
    resources: ['rabbit', 'chick', 'hen', 'sheep', 'butterfly', 'bee', 'flower', 'carrot'],
    activities: [
      { id: 'easter-words', template: 'listen-pick', ages: [3, 7], skills: ['listening-vocabulary'], background: 'bg-easter', title: text('Words of Easter', 'Les mots de Pâques', 'كَلِمَاتُ عِيدِ الْفِصْح'), resources: ['easter-egg', 'easter-basket', 'chocolate-bunny', 'easter-bell', 'maamoul', 'lamb', 'tulip', 'nest'] },
      { id: 'easter-pairs', template: 'memory-pictures', ages: [3, 8], skills: ['visual-memory'], background: 'bg-easter', title: text('Pairs in the garden', 'Paires au jardin', 'ذَاكِرَةُ الْحَدِيقَة'), resources: ['easter-egg', 'easter-basket', 'chocolate-bunny', 'chocolate-egg', 'easter-bell', 'maamoul', 'lamb', 'tulip', 'nest'] },
      { id: 'easter-together', template: 'match-related', ages: [3, 7], skills: ['matching', 'daily-life'], background: 'bg-easter', title: text('Who belongs together?', 'Qui va avec qui ?', 'مَنْ مَعَ مَنْ؟'), resources: ['lamb', 'sheep', 'chick', 'hen', 'tulip', 'bee', 'rabbit', 'carrot', 'leaf', 'tree'], preset: { pairs: [{ a: 'lamb', b: 'sheep' }, { a: 'chick', b: 'hen' }, { a: 'tulip', b: 'bee' }, { a: 'rabbit', b: 'carrot' }, { a: 'leaf', b: 'tree' }] } },
      { id: 'easter-garland', template: 'continue-pattern', ages: [4, 8], skills: ['patterns-ab'], background: 'bg-easter', title: text('What comes next?', 'Et après ?', 'مَاذَا بَعْد؟'), resources: ['easter-egg', 'chick', 'tulip', 'easter-bell', 'butterfly'] },
      { id: 'easter-eggs', template: 'count-objects', ages: [3, 7], skills: ['count-to-10'], background: 'bg-farm', title: text('Count the eggs', 'Compte les œufs', 'لِنَعُدَّ الْبَيْض'), resources: ['easter-egg', 'chocolate-egg', 'egg'] },
      { id: 'easter-hunt', template: 'robot-first-steps', ages: [5, 10], skills: ['sequencing-commands'], background: 'bg-easter', title: text('The egg hunt', 'La chasse aux œufs', 'الْبَحْثُ عَنِ الْبَيْض'), resources: ['easter-basket', 'tulip', 'tree'], preset: { itemId: 'easter-egg' } },
    ],
    lesson: { id: 'lesson-easter', title: text('Easter morning', 'Matin de Pâques', 'صَبَاحُ الْعِيد'), description: text('Listen, find what belongs together, count the eggs and go on an egg hunt.', 'Écouter, associer, compter, puis partir à la chasse aux œufs.', 'نَسْتَمِعُ، وَنَجْمَعُ مَا يَتَنَاسَبُ، وَنَعُدُّ الْبَيْضَ، ثُمَّ نَبْحَثُ عَنْه.') },
  },
  {
    pack: {
      id: 'pack-numbers', color: '#FF9640', coverId: 'number-20', ageRange: [4, 8],
      name: text('Numbers 1 to 20', 'Les nombres de 1 à 20', 'الْأَعْدَادُ مِنْ 1 إِلَى 20'),
      description: text('Hear, read, count, add and take away.', 'Entendre, lire, compter, ajouter et enlever.', 'نَسْتَمِعُ وَنَقْرَأُ وَنَعُدُّ وَنَجْمَعُ وَنَطْرَح.'),
    },
    resources: range('number-', 0, 20),
    activities: [
      { id: 'numbers-hear-1-10', template: 'listen-pick', ages: [4, 6], skills: ['number-recognition'], title: text('Hear 1 to 10', 'Écoute les nombres de 1 à 10', 'لِنَسْتَمِعْ مِنْ 1 إِلَى 10'), resources: range('number-', 1, 10), background: 'bg-kingdom' },
      { id: 'numbers-hear-11-20', template: 'listen-pick', ages: [5, 8], skills: ['number-recognition'], title: text('Hear 11 to 20', 'Écoute les nombres de 11 à 20', 'لِنَسْتَمِعْ مِنْ 11 إِلَى 20'), resources: range('number-', 11, 20), background: 'bg-kingdom' },
      { id: 'numbers-words', template: 'word-to-picture', ages: [6, 9], level: 2, skills: ['number-recognition', 'reading-words'], title: text('Read the numbers', 'Lis les nombres', 'لِنَقْرَأِ الْأَعْدَاد'), resources: range('number-', 1, 20), background: 'bg-kingdom' },
      { id: 'numbers-count-20', template: 'count-objects', ages: [5, 8], level: 3, skills: ['count-to-20'], title: text('Count up to 20', "Compte jusqu'à 20", 'لِنَعُدَّ حَتَّى 20'), resources: ['star', 'coin', 'flower', 'balloon'], background: 'bg-kingdom' },
      { id: 'numbers-collect', template: 'count-tap', ages: [4, 8], level: 2, skills: ['count-to-10', 'number-recognition'], title: text('Collect just enough', "Ramasse juste ce qu'il faut", 'لِنَجْمَعْ مَا يَكْفِي'), resources: ['coin', 'cookie', 'cherry'], background: 'bg-kingdom' },
      { id: 'numbers-add', template: 'first-additions', ages: [5, 9], level: 2, skills: ['addition-to-10'], title: text('Put them together', 'Réunis-les', 'لِنَضُمَّهَا مَعًا'), resources: ['ball', 'balloon', 'apple'], background: 'bg-kingdom' },
      { id: 'numbers-take-away', template: 'first-subtractions', ages: [6, 9], level: 2, skills: ['subtraction-to-10'], title: text('How many stay?', 'Combien en reste-t-il ?', 'كَمْ يَبْقَى؟'), resources: ['butterfly', 'ladybug', 'bee'], background: 'bg-kingdom' },
    ],
    lesson: { id: 'lesson-numbers-20', title: text('From 1 to 20', 'De 1 à 20', 'مِنْ 1 إِلَى 20'), description: text('Seven steps from hearing numbers to calculating.', "Sept étapes, de l'écoute des nombres au calcul.", 'سَبْعُ خُطُوَاتٍ مِنْ سَمَاعِ الْأَعْدَادِ إِلَى الْحِسَاب.') },
  },
  {
    pack: {
      id: 'pack-arabic-letters', color: '#14B8A6', coverId: 'letter-ar-dad', ageRange: [4, 9], languages: ['ar'],
      name: text('Arabic Alphabet', "L'alphabet arabe", 'الْحُرُوفُ الْعَرَبِيَّة'),
      description: text('All 28 letters, seven at a time.', 'Les 28 lettres, sept par sept.', 'ثَمَانِيَةٌ وَعِشْرُونَ حَرْفًا، سَبْعَةً سَبْعَة.'),
    },
    resources: LETTERS,
    activities: [
      ...[text('Alif to khaa', "D'alif à kha", 'مِنَ الْأَلِفِ إِلَى الْخَاء'), text('Daal to saad', 'De dal à sad', 'مِنَ الدَّالِ إِلَى الصَّاد'), text('Daad to qaaf', 'De dad à qaf', 'مِنَ الضَّادِ إِلَى الْقَاف'), text('Kaaf to yaa', 'De kaf à ya', 'مِنَ الْكَافِ إِلَى الْيَاء')].map(
        (title, index): Omit<ActivitySeed, 'world'> => ({
          id: `arabic-hear-${index + 1}`, template: 'listen-pick', ages: [4, 7], languages: ['ar'], skills: ['letter-recognition'], background: 'bg-forest', title, resources: LETTERS.slice(index * 7, index * 7 + 7),
        }),
      ),
      { id: 'arabic-pairs', template: 'memory-pictures', ages: [4, 8], languages: ['ar'], skills: ['letter-recognition', 'visual-memory'], background: 'bg-forest', title: text('Pairs of Arabic letters', 'Paires de lettres arabes', 'ذَاكِرَةُ الْحُرُوفِ الْعَرَبِيَّة'), resources: LETTERS },
      { id: 'arabic-pattern', template: 'missing-in-pattern', ages: [5, 9], level: 2, languages: ['ar'], skills: ['letter-recognition', 'patterns-ab'], background: 'bg-forest', title: text('The missing letter', 'La lettre qui manque', 'الْحَرْفُ النَّاقِص'), resources: LETTERS.slice(0, 14) },
    ],
    lesson: { id: 'lesson-arabic-letters', title: text('The Arabic letters', 'Les lettres arabes', 'رِحْلَةُ الْحُرُوف'), description: text('Hear every letter, then play with all of them.', 'Entendre chaque lettre, puis jouer avec toutes.', 'نَسْتَمِعُ إِلَى كُلِّ حَرْفٍ، ثُمَّ نَلْعَبُ بِالْحُرُوفِ كُلِّهَا.') },
  },
  {
    pack: {
      id: 'pack-transport', color: '#2563EB', coverId: 'train', ageRange: [3, 10],
      name: text('Transportation', 'Les transports', 'وَسَائِلُ النَّقْل'),
      description: text('On the road, on the water and in the air: meet everything that takes us places.', "Sur la route, sur l'eau et dans les airs : découvre tout ce qui nous transporte.", 'عَلَى الطَّرِيقِ وَفِي الْمَاءِ وَفِي الْجَوِّ: لِنَتَعَرَّفْ إِلَى كُلِّ مَا يَنْقُلُنَا.'),
    },
    resources: [...VEHICLES, 'rocket', 'wheel', 'traffic-light', 'stop-sign'],
    activities: [
      { id: 'transport-words', template: 'listen-pick', ages: [3, 6], skills: ['listening-vocabulary', 'transport'], background: 'bg-city', title: text('Who is driving by?', 'Qui passe par là ?', 'مَنْ يَمُرُّ مِنْ هُنَا؟'), resources: ['car', 'bus', 'bicycle', 'train', 'truck', 'ambulance', 'fire-truck', 'tractor'] },
      { id: 'transport-shadows', template: 'match-shadows', ages: [3, 6], skills: ['matching', 'transport'], background: 'bg-city', title: text('Shadows on the road', 'Ombres sur la route', 'ظِلَالٌ عَلَى الطَّرِيق'), resources: ['car', 'bicycle', 'train', 'airplane', 'boat', 'helicopter', 'truck', 'tractor'] },
      { id: 'transport-pairs', template: 'memory-pictures', ages: [3, 8], skills: ['visual-memory', 'transport'], background: 'bg-beach', title: text('Pairs on the move', 'Paires en voyage', 'ذَاكِرَةُ السَّفَر'), resources: VEHICLES },
      { id: 'transport-wheels', template: 'sort-baskets', ages: [5, 9], skills: ['sort-by-attribute', 'transport'], background: 'bg-city', title: text('How many wheels?', 'Combien de roues ?', 'كَمْ عَجَلَةً لَهَا؟'), resources: ['boat', 'rocket', 'helicopter', 'bicycle', 'car', 'bus', 'ambulance', 'fire-truck', 'tractor', 'train'], preset: { attributeId: 'wheels' } },
      { id: 'transport-convoy', template: 'continue-pattern', ages: [4, 8], skills: ['patterns-ab'], background: 'bg-city', title: text('The long convoy', 'Le grand convoi', 'الْقَافِلَةُ الطَّوِيلَة'), resources: ['car', 'truck', 'bus', 'tractor', 'fire-truck'] },
      { id: 'transport-ambulance', template: 'robot-first-steps', ages: [5, 10], skills: ['sequencing-commands', 'road-safety'], background: 'bg-city', title: text('Make way for the ambulance!', "Place à l'ambulance !", 'أَفْسِحُوا الطَّرِيقَ لِلْإِسْعَاف!'), resources: ['house', 'traffic-light', 'stop-sign'], preset: { robotId: 'ambulance' } },
    ],
    lesson: { id: 'lesson-transport', title: text('Off we go!', 'En route !', 'هَيَّا نَنْطَلِقْ!'), description: text('Listen, match, remember, sort and drive.', 'Écouter, associer, mémoriser, trier et conduire.', 'نَسْتَمِعُ وَنُطَابِقُ وَنَتَذَكَّرُ وَنُصَنِّفُ، ثُمَّ نَقُودُ سَيَّارَةَ الْإِسْعَاف.') },
  },
  {
    pack: {
      id: 'pack-robotics', color: '#FBBF24', coverId: 'robot-arm', ageRange: [5, 12],
      name: text('Robotics', 'La robotique', 'عِلْمُ الرُّوبُوتَات'),
      description: text('Meet the parts of a robot, then write its programs and repair them.', "Découvre les pièces d'un robot, puis écris ses programmes et répare-les.", 'لِنَتَعَرَّفْ إِلَى أَجْزَاءِ الرُّوبُوتِ، ثُمَّ نَكْتُبْ بَرَامِجَهُ وَنُصْلِحْهَا.'),
    },
    resources: ['robot', ...PARTS],
    activities: [
      { id: 'robotics-parts', template: 'listen-pick', ages: [5, 9], skills: ['robot-parts', 'listening-vocabulary'], background: 'bg-factory', title: text('Pass me the part', 'Passe-moi la pièce', 'مَنْ يُنَاوِلُنِي الْقِطْعَة؟'), resources: PARTS },
      { id: 'robotics-words', template: 'connect-words', ages: [6, 11], skills: ['robot-parts', 'reading-words'], background: 'bg-factory', title: text('Label the toolbox', 'Les étiquettes de la boîte à outils', 'أَسْمَاءُ الْأَدَوَات'), resources: ['gear', 'battery', 'motor', 'wheel', 'magnet', 'screwdriver', 'switch', 'antenna', 'light-bulb'] },
      { id: 'robotics-batteries', template: 'count-tap', ages: [5, 8], level: 2, skills: ['count-to-10', 'robot-parts'], background: 'bg-factory', title: text('Batteries for the robot', 'Des piles pour le robot', 'بَطَّارِيَّاتٌ لِلرُّوبُوت'), resources: ['battery'] },
      { id: 'robotics-maze', template: 'robot-maze', ages: [6, 12], level: 2, skills: ['sequencing-commands', 'left-right'], background: 'bg-factory', title: text('Out of the workshop', "Sortir de l'atelier", 'الْخُرُوجُ مِنَ الْوَرْشَة'), resources: ['robot', 'house', 'gear', 'wheel', 'motor'] },
      { id: 'robotics-loops', template: 'robot-loops', ages: [7, 12], level: 2, skills: ['loops'], background: 'bg-factory', title: text('Say it only once', 'Une seule fois suffit', 'مَرَّةٌ وَاحِدَةٌ تَكْفِي'), resources: ['robot', 'light-bulb', 'gear', 'magnet'] },
      { id: 'robotics-bug', template: 'robot-debug', ages: [7, 12], level: 2, skills: ['debugging'], background: 'bg-factory', title: text('Where is the bug?', 'Où se cache le bug ?', 'أَيْنَ يَخْتَبِئُ الْخَطَأ؟'), resources: ['robot', 'antenna', 'wheel', 'battery'] },
    ],
    lesson: { id: 'lesson-robotics', title: text('Robot engineers', 'Les as de la robotique', 'مُهَنْدِسُو الرُّوبُوتَات'), description: text('From the first part to a repaired program.', 'De la première pièce au programme réparé.', 'مِنَ الْقِطْعَةِ الْأُولَى إِلَى بَرْنَامَجٍ نُصْلِحُه.') },
  },
  {
    pack: {
      id: 'pack-french', color: '#FF6B6B', coverId: 'eiffel-tower', ageRange: [4, 10], languages: ['fr'],
      name: text('French Vocabulary', 'Mots français', 'مُفْرَدَاتٌ فَرَنْسِيَّة'),
      description: text('Fruit, animals, clothes and things at home, all in French.', 'Les fruits, les animaux, les vêtements et la maison, tout en français.', 'الْفَوَاكِهُ وَالْحَيَوَانَاتُ وَالْمَلَابِسُ وَأَشْيَاءُ الْبَيْتِ، كُلُّهَا بِالْفَرَنْسِيَّة.'),
    },
    resources: [],
    activities: [
      { id: 'french-fruit', template: 'listen-pick', ages: [4, 8], languages: ['fr'], skills: ['listening-vocabulary'], background: 'bg-valley', title: text('Fruit in French', 'Les fruits', 'الْفَوَاكِهُ بِالْفَرَنْسِيَّة'), resources: ['apple', 'banana', 'orange', 'strawberry', 'grapes', 'watermelon', 'pear', 'lemon', 'cherry', 'pineapple'] },
      { id: 'french-animals', template: 'listen-pick', ages: [4, 8], languages: ['fr'], skills: ['listening-vocabulary'], background: 'bg-farm', title: text('Animals in French', 'Les animaux', 'الْحَيَوَانَاتُ بِالْفَرَنْسِيَّة'), resources: ['cat', 'dog', 'cow', 'horse', 'sheep', 'hen', 'duck', 'rabbit', 'lion', 'elephant'] },
      { id: 'french-clothes', template: 'match-words-drag', ages: [6, 10], languages: ['fr'], skills: ['reading-words'], background: 'bg-city', title: text('Clothes in French', 'Les vêtements', 'الْمَلَابِسُ بِالْفَرَنْسِيَّة'), resources: ['hat', 'shirt', 'shoe', 'socks', 'gloves', 'umbrella', 'backpack', 'helmet'] },
      { id: 'french-home', template: 'picture-to-word', ages: [6, 10], languages: ['fr'], skills: ['reading-words'], background: 'bg-city', title: text('At home in French', 'À la maison', 'فِي الْبَيْتِ بِالْفَرَنْسِيَّة'), resources: ['house', 'bed', 'chair', 'lamp', 'clock', 'cup', 'key', 'spoon', 'towel'] },
      { id: 'french-table', template: 'connect-words', ages: [6, 10], languages: ['fr'], skills: ['reading-words'], background: 'bg-valley', title: text('At the table in French', 'À table !', 'عَلَى الْمَائِدَةِ بِالْفَرَنْسِيَّة'), resources: ['bread', 'cheese', 'egg', 'milk', 'honey', 'cake', 'carrot', 'tomato'] },
      { id: 'french-pairs', template: 'memory-words', ages: [6, 10], languages: ['fr'], skills: ['reading-words', 'visual-memory'], background: 'bg-classroom', title: text('French word pairs', 'Le mot et son image', 'الْكَلِمَةُ الْفَرَنْسِيَّةُ وَصُورَتُهَا'), resources: ['pencil', 'scissors', 'ruler', 'globe', 'book', 'ball', 'kite', 'drum', 'piano'] },
    ],
    lesson: { id: 'lesson-french', title: text('My first French words', 'Mes premiers mots français', 'كَلِمَاتِي الْفَرَنْسِيَّةُ الْأُولَى'), description: text('First listen, then read and match.', "D'abord écouter, puis lire et associer.", 'نَسْتَمِعُ أَوَّلًا، ثُمَّ نَقْرَأُ وَنُطَابِق.') },
  },
  // Examples of a programme for each year of kindergarten. The curriculum of Zero1 Education is added by its owners.
  {
    pack: {
      id: 'pack-kg-1', color: '#FF9640', coverId: 'teddy-bear', ageRange: [3, 4],
      name: text('Kindergarten Level 1', 'Maternelle, niveau 1', 'الرَّوْضَةُ الْأُولَى'),
      description: text('A sample programme for the youngest: first words, two colours, shadows, pairs and counting to five.', "Un exemple de programme pour les plus petits : premiers mots, deux couleurs, ombres, paires et nombres jusqu'à cinq.", 'نَمُوذَجُ بَرْنَامَجٍ لِلصِّغَارِ: كَلِمَاتٌ أُولَى وَلَوْنَانِ وَظِلَالٌ وَصُوَرٌ مُتَشَابِهَةٌ وَالْعَدُّ حَتَّى خَمْسَة.'),
    },
    resources: [],
    activities: [
      { id: 'kg1-who-is-it', template: 'listen-pick', ages: [3, 4], skills: ['listening-vocabulary'], background: 'bg-farm', title: text('Who is it?', 'Qui est-ce ?', 'مَنْ هٰذَا؟'), resources: ['cat', 'dog', 'cow', 'fish', 'duck', 'rabbit'] },
      { id: 'kg1-red-or-yellow', template: 'two-groups', ages: [3, 5], skills: ['colours', 'sort-by-attribute'], background: 'bg-valley', title: text('Red or yellow?', 'Rouge ou jaune ?', 'أَحْمَرُ أَمْ أَصْفَر؟'), resources: ['apple', 'strawberry', 'cherry', 'tomato', 'banana', 'lemon', 'star', 'chick'], preset: { attributeId: 'color', levels: { 3: { count: 6 } } } },
      { id: 'kg1-my-shadow', template: 'match-shadows', ages: [3, 4], skills: ['matching'], background: 'bg-classroom', title: text('Find my shadow', 'Trouve mon ombre', 'أَيْنَ ظِلِّي؟'), resources: ['cat', 'duck', 'car', 'tree', 'teddy-bear', 'house', 'fish'] },
      { id: 'kg1-first-pairs', template: 'memory-pictures', ages: [3, 4], skills: ['visual-memory'], background: 'bg-classroom', title: text('My first pairs', 'Mes premières paires', 'أَوَّلُ لُعْبَةِ ذَاكِرَة'), resources: ['ball', 'teddy-bear', 'kite', 'balloon', 'drum', 'car', 'umbrella', 'duck'] },
      { id: 'kg1-fill-the-basket', template: 'count-tap', ages: [3, 5], skills: ['count-to-5'], background: 'bg-farm', title: text('Fill the basket', 'Remplis le panier', 'لِنَمْلَأِ السَّلَّة'), resources: ['apple', 'banana', 'strawberry'] },
    ],
    lesson: { id: 'lesson-kg-1', title: text('A week in Level 1', 'Une semaine au niveau 1', 'أُسْبُوعٌ فِي الرَّوْضَةِ الْأُولَى'), description: text('One short game for every day.', 'Un petit jeu pour chaque jour.', 'لُعْبَةٌ قَصِيرَةٌ لِكُلِّ يَوْم.') },
  },
  {
    pack: {
      id: 'pack-kg-2', color: '#14B8A6', coverId: 'crayons', ageRange: [4, 5],
      name: text('Kindergarten Level 2', 'Maternelle, niveau 2', 'الرَّوْضَةُ الثَّانِيَة'),
      description: text('A sample programme: shapes, counting to ten, first patterns, sounds and things that belong together.', "Un exemple de programme : formes, nombres jusqu'à dix, premières suites, sons et objets qui vont ensemble.", 'نَمُوذَجُ بَرْنَامَجٍ: أَشْكَالٌ وَالْعَدُّ حَتَّى عَشَرَةٍ وَأَنْمَاطٌ أُولَى وَأَصْوَاتٌ وَأَشْيَاءُ مُتَلَازِمَة.'),
    },
    resources: ['circle', 'square', 'triangle', 'rectangle', 'star', 'heart', 'diamond', 'oval'].map((name) => `shape-${name}`),
    activities: [
      { id: 'kg2-shapes', template: 'listen-pick', ages: [4, 6], skills: ['shapes', 'listening-vocabulary'], background: 'bg-classroom', title: text('Which shape do you hear?', 'Quelle forme entends-tu ?', 'الشَّكْلُ الَّذِي أَسْمَعُه'), resources: ['shape-circle', 'shape-square', 'shape-triangle', 'shape-rectangle', 'shape-heart', 'shape-oval'] },
      { id: 'kg2-in-the-garden', template: 'count-objects', ages: [4, 6], skills: ['count-to-10'], background: 'bg-valley', title: text('Count in the garden', 'Compte dans le jardin', 'لِنَعُدَّ فِي الْحَدِيقَة'), resources: ['flower', 'butterfly', 'bee', 'snail'] },
      { id: 'kg2-beads', template: 'continue-pattern', ages: [4, 6], skills: ['patterns-ab', 'shapes'], background: 'bg-classroom', title: text('Shapes in a row', 'Un collier de formes', 'أَشْكَالٌ فِي صَفّ'), resources: ['shape-circle', 'shape-square', 'shape-triangle', 'shape-heart', 'shape-diamond'] },
      { id: 'kg2-who-makes-this', template: 'sounds-pick', ages: [4, 6], skills: ['sounds-around-us'], background: 'bg-valley', title: text('Listen carefully!', 'Ouvre grand tes oreilles !', 'لِنَسْتَمِعْ جَيِّدًا!'), resources: ['bee', 'owl', 'frog', 'chick', 'rain', 'drum', 'car', 'bicycle'] },
      { id: 'kg2-belong-together', template: 'match-related', ages: [4, 6], skills: ['daily-life', 'matching'], background: 'bg-classroom', title: text('They are a team', 'Ils font équipe', 'فَرِيقٌ وَاحِد'), resources: ['toothbrush', 'toothpaste', 'paintbrush', 'palette', 'hen', 'chick', 'tree', 'leaf', 'cloud', 'rain'], preset: { pairs: [['toothpaste', 'toothbrush'], ['paintbrush', 'palette'], ['chick', 'hen'], ['leaf', 'tree'], ['rain', 'cloud']].map(([a, b]) => ({ a, b })) } },
    ],
    lesson: { id: 'lesson-kg-2', title: text('A week in Level 2', 'Une semaine au niveau 2', 'أُسْبُوعٌ فِي الرَّوْضَةِ الثَّانِيَة'), description: text('One game for every day, from shapes to sounds.', 'Un jeu pour chaque jour, des formes aux sons.', 'لُعْبَةٌ لِكُلِّ يَوْمٍ، مِنَ الْأَشْكَالِ إِلَى الْأَصْوَات.') },
  },
  {
    pack: {
      id: 'pack-kg-3', color: '#8B5CF6', coverId: 'backpack', ageRange: [5, 6],
      name: text('Kindergarten Level 3', 'Maternelle, niveau 3', 'الرَّوْضَةُ الثَّالِثَة'),
      description: text('A sample programme: first reading, adding, sorting, patterns and a first program.', 'Un exemple de programme : premières lectures, additions, tri, suites et premiers pas en code.', 'نَمُوذَجُ بَرْنَامَجٍ: قِرَاءَةٌ أُولَى وَجَمْعٌ وَتَصْنِيفٌ وَأَنْمَاطٌ وَأَوَّلُ بَرْنَامَجٍ لِلرُّوبُوت.'),
    },
    resources: range('number-', 1, 10),
    activities: [
      { id: 'kg3-read-and-find', template: 'word-to-picture', ages: [5, 7], skills: ['reading-words'], background: 'bg-classroom', title: text('Read and find', 'Lis et trouve', 'لِنَقْرَأْ وَنَبْحَثْ'), resources: ['cat', 'dog', 'sun', 'bed', 'cup', 'key', 'moon', 'ball', 'fish', 'milk'] },
      { id: 'kg3-numbers', template: 'listen-pick', ages: [5, 6], level: 2, skills: ['number-recognition'], background: 'bg-kingdom', title: text('Catch the number', 'Attrape le nombre', 'لِنَلْتَقِطِ الْعَدَد'), resources: range('number-', 1, 10) },
      { id: 'kg3-one-more', template: 'first-additions', ages: [5, 7], skills: ['addition-to-10'], background: 'bg-kingdom', title: text('And some more', 'On en ajoute', 'لِنَزِدْ عَلَيْهَا'), resources: ['strawberry', 'cookie', 'star'] },
      { id: 'kg3-homes', template: 'sort-baskets', ages: [5, 7], skills: ['animal-habitats', 'sort-by-attribute'], background: 'bg-valley', title: text('Take them home', 'Ramène-les chez eux', 'لِنُعِدْهَا إِلَى بُيُوتِهَا'), resources: ['cow', 'hen', 'goat', 'sheep', 'fish', 'whale', 'crab', 'dolphin', 'owl', 'bear', 'fox'], preset: { attributeId: 'habitat' } },
      { id: 'kg3-who-is-missing', template: 'missing-in-pattern', ages: [5, 7], skills: ['patterns-ab'], background: 'bg-classroom', title: text('Who is missing?', "Qui manque à l'appel ?", 'مَنِ الْغَائِب؟'), resources: ['pencil', 'ruler', 'scissors', 'globe', 'apple'] },
      { id: 'kg3-to-school', template: 'robot-first-steps', ages: [5, 7], skills: ['sequencing-commands'], background: 'bg-city', title: text('On the way to school', "Sur le chemin de l'école", 'فِي الطَّرِيقِ إِلَى الْمَدْرَسَة'), resources: ['backpack', 'tree', 'traffic-light'] },
    ],
    lesson: { id: 'lesson-kg-3', title: text('Ready for school', 'Bientôt la grande école', 'جَاهِزُونَ لِلْمَدْرَسَة'), description: text('Read, add, sort and write a first program.', 'Lire, ajouter, trier et écrire un premier programme.', 'نَقْرَأُ وَنَجْمَعُ وَنُصَنِّفُ وَنَكْتُبُ أَوَّلَ بَرْنَامَج.') },
  },
];

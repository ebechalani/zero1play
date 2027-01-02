// Sentences to put together. The capital letter and the full stop stay on their cards, so the first and the last
// word can be found. Where more than one order is right, all of them are written down.
import type { Difficulty, Lang } from '@zero1/core';

type Sentence = readonly [string, ...string[]];

/**
 * In Arabic the doer may stand before or after what he does, and there are no capitals to tell which.
 * So `{a|b}` means: these two parts are right in this order and in the other one.
 */
function eitherWay(sentence: string): Sentence {
  const found = /\{(.+?)\|(.+?)\}/.exec(sentence);
  return found ? [sentence.replace(found[0], `${found[1]} ${found[2]}`), sentence.replace(found[0], `${found[2]} ${found[1]}`)] : [sentence];
}

const EN: Record<Difficulty, Sentence[]> = {
  1: [
    ['The cat sleeps.'],
    ['I love my mother.'],
    ['The sun is shining.'],
    ['We eat red apples.'],
    ['My dog is happy.'],
    ['The baby laughs.'],
    ['Fish live in water.'],
    ['Birds can fly.'],
  ],
  2: [
    ['The dog plays in the garden.'],
    ['My sister rides her new bike.', 'My new sister rides her bike.'],
    ['The bird builds a nest.'],
    ['We bake a cake for Grandma.'],
    ['The bees fly to the flowers.'],
    ['Rain falls on the roof.'],
    ['The boy waters his plants.'],
    ['A frog jumps into the pond.'],
  ],
  3: [
    ['The children throw the ball over the fence.'],
    ['My little brother is afraid of the dark.'],
    ['When it rains, we jump in the puddles.'],
    ['In spring, the birds sing in the trees.'],
    ['The squirrel hides its nuts under the tree.'],
    ['After school, we go to the park together.'],
    ['The dog wags its tail because it is happy.'],
    ['Grandpa tells us a story before we sleep.'],
  ],
};

const FR: Record<Difficulty, Sentence[]> = {
  1: [
    ['Le chat dort.'],
    ['J’aime ma maman.'],
    ['Le soleil brille.'],
    ['Nous mangeons une pomme.'],
    ['Mon chien est content.'],
    ['Le bébé rit beaucoup.'],
    ['La lune est ronde.'],
    ['Les oiseaux volent.'],
  ],
  2: [
    ['Le chien joue dans le jardin.'],
    ['Ma sœur fait du vélo.'],
    ['L’oiseau construit un petit nid.'],
    ['Nous préparons un gâteau pour Mamie.'],
    ['Les abeilles volent vers les fleurs.'],
    ['La pluie tombe sur les toits.'],
    ['Le garçon arrose ses plantes.'],
    ['Une grenouille saute dans la mare.'],
  ],
  3: [
    ['Les enfants lancent le ballon par-dessus la barrière.'],
    ['Mon petit frère a peur du noir.'],
    ['Quand il pleut, nous sautons dans les flaques.'],
    ['Au printemps, les oiseaux chantent dans les arbres.'],
    ['L’écureuil cache ses noisettes sous le grand arbre.'],
    ['Après l’école, nous allons au parc avec Papa.'],
    ['Le chien remue la queue car il est content.'],
    ['Papi nous raconte une histoire avant de dormir.'],
  ],
};

const AR: Record<Difficulty, Sentence[]> = {
  1: [
    ['هٰذَا بَيْتٌ جَمِيلٌ.'],
    eitherWay('{أَنَا|أُحِبُّ} أُمِّي.'),
    eitherWay('{نَحْنُ|نَأْكُلُ} التُّفَّاحَ.'),
    ['كَلْبِي سَعِيدٌ جِدًّا.'],
    ['هٰذِهِ قِطَّةٌ صَغِيرَةٌ.'],
    eitherWay('{الشَّمْسُ|تُشْرِقُ} كُلَّ يَوْمٍ.'),
    eitherWay('{الْقَمَرُ|يُضِيءُ} اللَّيْلَ.'),
    eitherWay('{السَّمَكُ|يَعِيشُ} فِي الْمَاءِ.'),
  ],
  2: [
    eitherWay('{الْكَلْبُ|يَلْعَبُ} فِي حَدِيقَةِ الْبَيْتِ.'),
    ['أُخْتِي تَرْكَبُ دَرَّاجَتَهَا أَمَامَ الْبَيْتِ.', 'تَرْكَبُ أُخْتِي دَرَّاجَتَهَا أَمَامَ الْبَيْتِ.', 'تَرْكَبُ دَرَّاجَتَهَا أُخْتِي أَمَامَ الْبَيْتِ.'],
    eitherWay('{هٰذَا الْعُصْفُورُ|يَبْنِي} عُشًّا صَغِيرًا.'),
    eitherWay('{نَحْنُ|نَخْبِزُ} كَعْكَةً لَذِيذَةً لِجَدَّتِي.'),
    ['النَّحْلُ يَطِيرُ مِنْ زَهْرَةٍ إِلَى زَهْرَةٍ.', 'يَطِيرُ النَّحْلُ مِنْ زَهْرَةٍ إِلَى زَهْرَةٍ.', 'مِنْ زَهْرَةٍ يَطِيرُ النَّحْلُ إِلَى زَهْرَةٍ.', 'يَطِيرُ مِنْ زَهْرَةٍ النَّحْلُ إِلَى زَهْرَةٍ.'],
    eitherWay('{الْمَطَرُ|يَنْزِلُ} عَلَى أَوْرَاقِ الشَّجَرِ.'),
    ['نَحْنُ نَذْهَبُ كُلَّ صَبَاحٍ إِلَى الْمَدْرَسَةِ.', 'نَحْنُ كُلَّ صَبَاحٍ نَذْهَبُ إِلَى الْمَدْرَسَةِ.', 'كُلَّ صَبَاحٍ نَحْنُ نَذْهَبُ إِلَى الْمَدْرَسَةِ.', 'كُلَّ صَبَاحٍ نَذْهَبُ نَحْنُ إِلَى الْمَدْرَسَةِ.', 'نَذْهَبُ نَحْنُ كُلَّ صَبَاحٍ إِلَى الْمَدْرَسَةِ.'],
    eitherWay('{الضِّفْدَعُ|يَقْفِزُ} إِلَى الْمَاءِ الْبَارِدِ.'),
  ],
  3: [
    ['يَرْمِي الْأَطْفَالُ الْكُرَةَ فَوْقَ سُورِ الْحَدِيقَةِ الْكَبِيرَةِ.', 'يَرْمِي الْكُرَةَ الْأَطْفَالُ فَوْقَ سُورِ الْحَدِيقَةِ الْكَبِيرَةِ.'],
    ['أَخِي الصَّغِيرُ لَا يَخَافُ مِنَ الْكِلَابِ الْكَبِيرَةِ.', 'لَا يَخَافُ أَخِي الصَّغِيرُ مِنَ الْكِلَابِ الْكَبِيرَةِ.'],
    ['عِنْدَمَا يَنْزِلُ الْمَطَرُ نَلْعَبُ مَعًا دَاخِلَ الْبَيْتِ.', 'نَلْعَبُ مَعًا عِنْدَمَا يَنْزِلُ الْمَطَرُ دَاخِلَ الْبَيْتِ.'],
    [
      'فِي الرَّبِيعِ تُغَرِّدُ الْعَصَافِيرُ عَلَى أَغْصَانِ الْأَشْجَارِ.',
      'فِي الرَّبِيعِ الْعَصَافِيرُ تُغَرِّدُ عَلَى أَغْصَانِ الْأَشْجَارِ.',
      'تُغَرِّدُ الْعَصَافِيرُ فِي الرَّبِيعِ عَلَى أَغْصَانِ الْأَشْجَارِ.',
      'الْعَصَافِيرُ تُغَرِّدُ فِي الرَّبِيعِ عَلَى أَغْصَانِ الْأَشْجَارِ.',
      'الْعَصَافِيرُ فِي الرَّبِيعِ تُغَرِّدُ عَلَى أَغْصَانِ الْأَشْجَارِ.',
      'تُغَرِّدُ فِي الرَّبِيعِ الْعَصَافِيرُ عَلَى أَغْصَانِ الْأَشْجَارِ.',
    ],
    [
      'يَجْمَعُ السِّنْجَابُ الْجَوْزَ لِأَنَّ الشِّتَاءَ بَارِدٌ وَطَوِيلٌ.',
      'السِّنْجَابُ يَجْمَعُ الْجَوْزَ لِأَنَّ الشِّتَاءَ بَارِدٌ وَطَوِيلٌ.',
      'يَجْمَعُ الْجَوْزَ السِّنْجَابُ لِأَنَّ الشِّتَاءَ بَارِدٌ وَطَوِيلٌ.',
    ],
    [
      'بَعْدَ الْمَدْرَسَةِ نَذْهَبُ مَعَ أَبِي إِلَى الْحَدِيقَةِ.',
      'بَعْدَ الْمَدْرَسَةِ مَعَ أَبِي نَذْهَبُ إِلَى الْحَدِيقَةِ.',
      'نَذْهَبُ بَعْدَ الْمَدْرَسَةِ مَعَ أَبِي إِلَى الْحَدِيقَةِ.',
      'نَذْهَبُ مَعَ أَبِي بَعْدَ الْمَدْرَسَةِ إِلَى الْحَدِيقَةِ.',
      'مَعَ أَبِي نَذْهَبُ بَعْدَ الْمَدْرَسَةِ إِلَى الْحَدِيقَةِ.',
      'مَعَ أَبِي بَعْدَ الْمَدْرَسَةِ نَذْهَبُ إِلَى الْحَدِيقَةِ.',
    ],
    ['الْكَلْبُ يَهُزُّ ذَيْلَهُ لِأَنَّهُ سَعِيدٌ جِدًّا الْيَوْمَ.', 'يَهُزُّ الْكَلْبُ ذَيْلَهُ لِأَنَّهُ سَعِيدٌ جِدًّا الْيَوْمَ.', 'يَهُزُّ ذَيْلَهُ الْكَلْبُ لِأَنَّهُ سَعِيدٌ جِدًّا الْيَوْمَ.'],
    [
      'جَدِّي يَحْكِي لَنَا قِصَّةً جَمِيلَةً قَبْلَ النَّوْمِ.',
      'يَحْكِي جَدِّي لَنَا قِصَّةً جَمِيلَةً قَبْلَ النَّوْمِ.',
      'يَحْكِي لَنَا جَدِّي قِصَّةً جَمِيلَةً قَبْلَ النَّوْمِ.',
      'جَدِّي يَحْكِي قِصَّةً جَمِيلَةً لَنَا قَبْلَ النَّوْمِ.',
      'يَحْكِي جَدِّي قِصَّةً جَمِيلَةً لَنَا قَبْلَ النَّوْمِ.',
      'يَحْكِي لَنَا قِصَّةً جَمِيلَةً جَدِّي قَبْلَ النَّوْمِ.',
    ],
  ],
};

export const SENTENCES: Record<Lang, Record<Difficulty, Sentence[]>> = { en: EN, fr: FR, ar: AR };

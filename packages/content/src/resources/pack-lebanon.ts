import type { PACK_IDS } from '../ids.ts';
import { text } from '../text.ts';
import { group } from './define.ts';

/** The dishes do not get this: whether food is "living" is a matter of debate. */
const thing = { living: 'non-living', made: 'human-made' } as const;

export default group<typeof PACK_IDS['pack-lebanon']>(
  { kind: 'object', category: 'lebanon', tags: ['Lebanon', 'Lebanese'], worlds: ['discovery-world'] },
  {
    'pigeon-rocks': {
      words: ['Pigeon Rocks', 'grotte aux Pigeons', 'صَخْرَةُ الرَّوْشَة'],
      attributes: { living: 'non-living', made: 'natural', room: 'outdoors' },
      tags: ['Raouche', 'Beirut', 'sea', 'rock', 'famous place'],
      fact: text(
        'The Pigeon Rocks stand in the sea at Beirut, and small boats can sail through the hole in the rock.',
        'La grotte aux Pigeons est un grand rocher percé dans la mer à Beyrouth : de petits bateaux passent à travers.',
        'تَقِفُ صَخْرَةُ الرَّوْشَةِ فِي بَحْرِ بَيْرُوتَ، وَتَمُرُّ الْقَوَارِبُ الصَّغِيرَةُ مِنْ خِلَالِهَا.',
      ),
    },
    'baalbek-temple': {
      words: ['temple of Baalbek', 'temple de Baalbek', 'مَعْبَدُ بَعْلَبَكّ'],
      attributes: { ...thing, room: 'outdoors' },
      tags: ['Baalbek', 'Roman', 'columns', 'history', 'ruins', 'famous place'],
      fact: text(
        'Some of the stones at Baalbek are heavier than a hundred elephants.',
        'Certaines pierres de Baalbek sont plus lourdes que cent éléphants.',
        'بَعْضُ حِجَارَةِ بَعْلَبَكَّ أَثْقَلُ مِنْ مِئَةِ فِيل.',
      ),
    },
    manakish: {
      words: ["man'oushe/manakish", "man'ouché/manakiche", 'مَنْقُوشَة/مَنَاقِيش'],
      attributes: { made: 'human-made', taste: 'salty', 'food-group': 'grain' },
      tags: ['food', 'bread', 'thyme', 'zaatar', 'breakfast', 'manakish'],
      fact: text(
        "The man'oushe takes its name from the little hollows that the baker presses into the dough with the fingertips.",
        "La man'ouché doit son nom aux petits creux que le boulanger fait dans la pâte du bout des doigts.",
        'أَخَذَتِ الْمَنْقُوشَةُ اسْمَهَا مِنَ النُّقُوشِ الَّتِي يَصْنَعُهَا الْخَبَّازُ فِي الْعَجِينِ بِأَطْرَافِ أَصَابِعِه.',
      ),
    },
    tabbouleh: {
      words: ['tabbouleh', 'taboulé', 'تَبُّولَة'],
      attributes: { color: 'green' },
      tags: ['food', 'salad', 'parsley', 'mezze'],
      fact: text(
        'In Lebanon tabbouleh has its own feast day: the first Saturday of July.',
        'Au Liban, le taboulé a sa propre fête : le premier samedi de juillet.',
        'لِلتَّبُّولَةِ فِي لُبْنَانَ عِيدٌ خَاصٌّ بِهَا فِي أَوَّلِ سَبْتٍ مِنْ شَهْرِ تَمُّوز.',
      ),
    },
    kibbeh: {
      words: ['kibbeh/kibbeh', 'kebbé/kebbés', 'كُبَّة/كُبَب'],
      attributes: { made: 'human-made', taste: 'salty' },
      tags: ['food', 'meat', 'bulgur', 'mezze'],
      fact: text(
        'Long ago, kibbeh was pounded in a heavy stone bowl, and the whole village could hear it.',
        "Autrefois, on pilait le kebbé dans un lourd mortier de pierre, et tout le village l'entendait.",
        'قَدِيمًا كَانَتِ الْكُبَّةُ تُدَقُّ فِي جُرْنٍ ثَقِيلٍ مِنَ الْحَجَرِ، فَيَسْمَعُ أَهْلُ الْقَرْيَةِ كُلُّهُمْ صَوْتَ الدَّقّ.',
      ),
    },
    baklava: {
      words: ['baklava/pieces of baklava', 'baklava/baklavas', 'بَقْلَاوَة/قِطَعُ بَقْلَاوَة'],
      attributes: { made: 'human-made', taste: 'sweet', 'food-group': 'sweet' },
      tags: ['food', 'dessert', 'sweets', 'pistachio', 'pastry'],
      fact: text(
        'The dough for baklava is rolled out so thin that you can see through it.',
        "La pâte du baklava est étalée si finement qu'on peut voir à travers.",
        'تُرَقَّقُ عَجِينَةُ الْبَقْلَاوَةِ كَثِيرًا، حَتَّى إِنَّنَا نَرَى مِنْ خِلَالِهَا.',
      ),
    },
    'coffee-pot': {
      words: ['coffee pot/coffee pots', 'cafetière/cafetières', 'رَكْوَةُ قَهْوَة/رَكَوَاتُ قَهْوَة'],
      attributes: { ...thing, room: 'kitchen' },
      tags: ['rakwe', 'coffee', 'drink', 'guests', 'kitchen'],
      alt: text('Lebanese coffee pot with a long handle', 'cafetière libanaise à long manche', 'رَكْوَةُ قَهْوَةٍ لُبْنَانِيَّةٌ بِمِقْبَضٍ طَوِيل'),
      fact: text(
        'Coffee beans are the seeds of a red fruit that looks like a cherry.',
        "Les grains de café sont les graines d'un fruit rouge qui ressemble à une cerise.",
        'حُبُوبُ الْقَهْوَةِ هِيَ بُذُورُ ثَمَرَةٍ حَمْرَاءَ تُشْبِهُ الْكَرَز.',
      ),
    },
    tarboush: {
      words: ['tarboush/tarboushes', 'tarbouche/tarbouches', 'طَرْبُوش/طَرَابِيش'],
      attributes: { ...thing, color: 'red' },
      tags: ['hat', 'fez', 'tradition', 'clothes'],
      fact: text(
        'A tarboush gets its shape in a hot metal mould, almost like a cake in a tin.',
        'Un tarbouche prend sa forme dans un moule en métal chaud, un peu comme un gâteau.',
        'يَأْخُذُ الطَّرْبُوشُ شَكْلَهُ فِي قَالَبٍ مَعْدِنِيٍّ سَاخِنٍ، كَمَا تَأْخُذُ الْكَعْكَةُ شَكْلَهَا.',
      ),
    },
    'phoenician-ship': {
      words: ['Phoenician ship/Phoenician ships', 'bateau phénicien/bateaux phéniciens', 'سَفِينَةٌ فِينِيقِيَّة/سُفُنٌ فِينِيقِيَّة'],
      attributes: { ...thing, travels: 'water', wheels: '0' },
      tags: ['Phoenicians', 'history', 'sea', 'sailing', 'city of Tyre', 'Byblos'],
      fact: text(
        'At night, Phoenician sailors followed the stars of the Little Bear to find the north.',
        'La nuit, les marins phéniciens suivaient les étoiles de la Petite Ourse pour trouver le nord.',
        'كَانَ الْبَحَّارَةُ الْفِينِيقِيُّونَ يَتْبَعُونَ لَيْلًا نُجُومَ الدُّبِّ الْأَصْغَرِ لِيَعْرِفُوا جِهَةَ الشَّمَال.',
      ),
    },
    oud: {
      words: ['oud/ouds', 'oud/ouds', 'عُود/أَعْوَاد'],
      attributes: { ...thing, sense: 'hear' },
      tags: ['music', 'instrument', 'strings', 'lute'],
      fact: text(
        'The round belly of an oud is glued together from about twenty thin strips of wood.',
        "Le ventre rond de l'oud est fait d'une vingtaine de fines lamelles de bois collées ensemble.",
        'بَطْنُ الْعُودِ الْمُسْتَدِيرُ مَصْنُوعٌ مِنْ نَحْوِ عِشْرِينَ شَرِيحَةً رَقِيقَةً مِنَ الْخَشَب.',
      ),
    },
    'lebanese-house': {
      words: ['Lebanese house/Lebanese houses', 'maison libanaise/maisons libanaises', 'بَيْتٌ لُبْنَانِيّ/بُيُوتٌ لُبْنَانِيَّة'],
      attributes: thing,
      tags: ['traditional house', 'arches', 'red roof', 'village'],
      fact: text(
        'The red roof tiles of many old Lebanese houses came across the sea from France.',
        'Les tuiles rouges de beaucoup de vieilles maisons libanaises sont venues de France en bateau.',
        'جَاءَ الْقِرْمِيدُ الْأَحْمَرُ لِكَثِيرٍ مِنَ الْبُيُوتِ اللُّبْنَانِيَّةِ الْقَدِيمَةِ مِنْ فَرَنْسَا عَبْرَ الْبَحْر.',
      ),
    },
  },
);

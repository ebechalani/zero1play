import type { PACK_IDS } from '../ids.ts';
import { text } from '../text.ts';
import { group } from './define.ts';

const thing = { living: 'non-living', made: 'human-made' } as const;
const chocolate = { color: 'brown', made: 'human-made', taste: 'sweet', 'food-group': 'sweet' } as const;

/** Only what children of every religion can share: eggs, sweets, bells and spring. */
export default group<typeof PACK_IDS['pack-easter']>(
  { kind: 'object', category: 'celebrations', tags: ['Easter', 'celebration', 'spring'] },
  {
    'easter-egg': {
      words: ['Easter egg/Easter eggs', 'œuf de Pâques/œufs de Pâques', 'بَيْضَةُ الْفِصْح/بَيْضُ الْفِصْح'],
      attributes: { color: 'purple' },
      tags: ['egg', 'painting', 'decoration', 'pattern'],
      related: ['easter-basket'],
      fact: text(
        'In Lebanon, people tap their Easter eggs together. The egg that does not crack wins.',
        "Au Liban, on cogne les œufs de Pâques l'un contre l'autre. Celui qui ne se casse pas gagne.",
        'فِي لُبْنَانَ يَطْرُقُ النَّاسُ بَيْضَةً بِبَيْضَةٍ فِي عِيدِ الْفِصْحِ، وَتَفُوزُ الْبَيْضَةُ الَّتِي لَا تَنْكَسِر.',
      ),
    },
    'easter-basket': {
      words: ['Easter basket/Easter baskets', 'panier de Pâques/paniers de Pâques', 'سَلَّةُ الْفِصْح/سِلَالُ الْفِصْح'],
      attributes: { ...thing, color: 'brown' },
      tags: ['basket', 'eggs', 'egg hunt', 'ribbon'],
      related: ['easter-egg'],
      fact: text(
        'Long ago, children made nests out of hats for the Easter hare. The nests became our baskets.',
        "Autrefois, des enfants faisaient des nids avec leurs chapeaux pour le lièvre de Pâques. Ces nids sont devenus nos paniers.",
        'قَدِيمًا صَنَعَ الْأَطْفَالُ مِنْ قُبَّعَاتِهِمْ أَعْشَاشًا لِأَرْنَبِ الْفِصْحِ، ثُمَّ صَارَتِ الْأَعْشَاشُ سِلَالًا.',
      ),
    },
    'chocolate-bunny': {
      words: ['chocolate bunny/chocolate bunnies', 'lapin en chocolat/lapins en chocolat', 'أَرْنَبُ شُوكُولَاتَة/أَرَانِبُ شُوكُولَاتَة'],
      attributes: chocolate,
      tags: ['rabbit', 'sweet', 'food'],
      related: ['rabbit'],
      fact: text(
        'Most people eat the ears first.',
        'La plupart des gens commencent par manger les oreilles.',
        'يَبْدَأُ مُعْظَمُ النَّاسِ بِأَكْلِ الْأُذُنَيْن.',
      ),
    },
    'chocolate-egg': {
      words: ['chocolate egg/chocolate eggs', 'œuf en chocolat/œufs en chocolat', 'بَيْضَةُ شُوكُولَاتَة/بَيْضُ شُوكُولَاتَة'],
      attributes: chocolate,
      tags: ['egg', 'sweet', 'food', 'foil', 'surprise'],
      fact: text(
        'Chocolate begins on a tree: it is made from the seeds inside big cacao fruits.',
        'Le chocolat commence sur un arbre : on le fait avec les graines des gros fruits du cacaoyer.',
        'تَبْدَأُ حِكَايَةُ الشُّوكُولَاتَةِ عَلَى شَجَرَةٍ، فَهِيَ تُصْنَعُ مِنْ بُذُورِ ثِمَارِ الْكَاكَاوِ الْكَبِيرَة.',
      ),
    },
    'easter-bell': {
      words: ['Easter bell/Easter bells', 'cloche de Pâques/cloches de Pâques', 'جَرَسُ الْفِصْح/أَجْرَاسُ الْفِصْح'],
      attributes: { ...thing, color: 'yellow', sense: 'hear', sound: 'loud' },
      tags: ['bell', 'sound', 'ribbon'],
      fact: text(
        'In France, children are told that flying bells bring the chocolate eggs.',
        'En France, on raconte aux enfants que des cloches volantes apportent les œufs en chocolat.',
        'فِي فَرَنْسَا يُحْكَى لِلْأَطْفَالِ أَنَّ أَجْرَاسًا طَائِرَةً تُحْضِرُ بَيْضَ الشُّوكُولَاتَة.',
      ),
    },
    maamoul: {
      words: ['maamoul/maamouls', 'maamoul/maamouls', 'مَعْمُولَة/مَعْمُول'],
      attributes: { color: 'brown', made: 'human-made', taste: 'sweet', 'food-group': 'sweet' },
      tags: ['biscuit', 'cookie', 'baking', 'dates', 'walnuts', 'pistachios', 'Lebanon', 'food', 'Eid'],
      fact: text(
        'Its pattern comes from a carved wooden mould. Inside hide dates, walnuts or pistachios.',
        "Son motif vient d'un moule en bois sculpté. À l'intérieur se cachent des dattes, des noix ou des pistaches.",
        'يَأْتِي نَقْشُهَا مِنْ قَالَبٍ خَشَبِيٍّ مَحْفُورٍ، وَيَخْتَبِئُ فِي دَاخِلِهَا تَمْرٌ أَوْ جَوْزٌ أَوْ فُسْتُق.',
      ),
    },
    lamb: {
      kind: 'animal',
      category: 'animals',
      subcategory: 'farm',
      words: ['lamb/lambs', 'agneau/agneaux', 'حَمَل/حُمْلَان'],
      attributes: { color: 'white', living: 'living', life: 'domestic', habitat: 'farm', movement: 'walk', covering: 'fur', legs: '4' },
      tags: ['animal', 'baby animal', 'sheep', 'wool', 'farm', 'mammal'],
      related: ['sheep'],
      fact: text(
        'A lamb can stand on its own legs less than an hour after it is born.',
        "Moins d'une heure après sa naissance, un agneau tient déjà debout.",
        'يَقِفُ الْحَمَلُ عَلَى قَوَائِمِهِ بَعْدَ أَقَلَّ مِنْ سَاعَةٍ مِنْ وِلَادَتِه.',
      ),
    },
    tulip: {
      category: 'nature',
      words: ['tulip/tulips', 'tulipe/tulipes', 'زَهْرَةُ تُولِيب/أَزْهَارُ تُولِيب'],
      attributes: { color: 'red', living: 'living', sense: 'smell' },
      tags: ['flower', 'plant', 'garden', 'petals'],
      related: ['bee', 'butterfly'],
      fact: text(
        'Tulips keep growing even in a vase, and they turn towards the light.',
        'Même dans un vase, les tulipes continuent de pousser et se tournent vers la lumière.',
        'يُوَاصِلُ التُّولِيبُ نُمُوَّهُ حَتَّى فِي الْمَزْهَرِيَّةِ، وَيَلْتَفِتُ نَحْوَ الضَّوْء.',
      ),
    },
    nest: {
      category: 'nature',
      words: ['nest/nests', 'nid/nids', 'عُشّ/أَعْشَاش'],
      attributes: { color: 'brown', room: 'outdoors' },
      tags: ['bird', 'eggs', 'twigs', 'tree', 'home'],
      related: ['egg', 'owl'],
      fact: text(
        "Some birds build with spider's silk, which holds their nest together.",
        "Certains oiseaux consolident leur nid avec du fil d'araignée.",
        'تَسْتَعْمِلُ بَعْضُ الطُّيُورِ خُيُوطَ الْعَنْكَبُوتِ، فَهِيَ تَشُدُّ أَجْزَاءَ الْعُشِّ مَعًا.',
      ),
    },
  },
);

import type { PACK_IDS } from '../ids.ts';
import { text } from '../text.ts';
import { group } from './define.ts';

const THING = { living: 'non-living', made: 'human-made' } as const;
const OUTSIDE = { ...THING, room: 'outdoors' } as const;

// Hay and cut wheat were alive once, so neither says whether it is living.
export default group<typeof PACK_IDS['pack-farm']>(
  { kind: 'object', category: 'farm-life', tags: ['farm', 'countryside'], worlds: ['science-valley'] },
  {
    barn: {
      words: ['barn/barns', 'grange/granges', 'حَظِيرَة/حَظَائِر'],
      attributes: OUTSIDE,
      tags: ['building', 'hay'],
      related: ['cow', 'horse'],
      fact: text(
        'Long ago, farmers mixed milk and rust to make red paint for their barns.',
        'Autrefois, des fermiers mélangeaient du lait et de la rouille pour peindre leur grange en rouge.',
        'قَدِيمًا كَانَ الْمُزَارِعُونَ يَخْلِطُونَ الْحَلِيبَ بِالصَّدَأِ لِيَدْهُنُوا الْحَظِيرَةَ بِاللَّوْنِ الْأَحْمَر.',
      ),
    },
    haystack: {
      words: ['haystack/haystacks', 'meule de foin/meules de foin', 'كُومَةُ قَشّ/أَكْوَامُ قَشّ'],
      attributes: { room: 'outdoors' },
      tags: ['hay', 'straw', 'field'],
      related: ['horse', 'cow'],
      fact: text(
        'Rain runs down the outside of a haystack, so the hay inside stays dry.',
        "La pluie glisse sur la meule de foin, et le foin reste sec à l'intérieur.",
        'يَنْزَلِقُ الْمَطَرُ عَلَى كُومَةِ الْقَشِّ، فَيَبْقَى دَاخِلُهَا جَافًّا.',
      ),
    },
    windmill: {
      words: ['windmill/windmills', 'moulin à vent/moulins à vent', 'طَاحُونَةُ هَوَاء/طَوَاحِينُ هَوَاء'],
      attributes: OUTSIDE,
      tags: ['wind', 'flour', 'mill', 'energy'],
      related: ['wheat', 'bread'],
      fact: text(
        'In a windmill, the wind turns heavy stones that grind wheat into flour.',
        'Dans un moulin à vent, le vent fait tourner de lourdes pierres qui changent le blé en farine.',
        'فِي طَاحُونَةِ الْهَوَاءِ تُدِيرُ الرِّيحُ حِجَارَةً ثَقِيلَةً تَطْحَنُ الْقَمْح.',
      ),
    },
    scarecrow: {
      words: ['scarecrow/scarecrows', 'épouvantail/épouvantails', 'فَزَّاعَة/فَزَّاعَات'],
      attributes: OUTSIDE,
      tags: ['field', 'crows', 'straw', 'garden'],
      related: ['wheat', 'corn'],
      fact: text(
        'Crows are clever. They soon notice that a scarecrow never moves.',
        "Les corbeaux sont malins : ils remarquent vite que l'épouvantail ne bouge jamais.",
        'الْغِرْبَانُ ذَكِيَّةٌ، فَهِيَ تَنْتَبِهُ بِسُرْعَةٍ إِلَى أَنَّ الْفَزَّاعَةَ لَا تَتَحَرَّك.',
      ),
    },
    'milk-can': {
      words: ['milk can/milk cans', 'bidon de lait/bidons de lait', 'وِعَاءُ حَلِيب/أَوْعِيَةُ حَلِيب'],
      attributes: THING,
      tags: ['milk', 'dairy'],
      related: ['cow', 'milk'],
      fact: text(
        'In one single day, a cow can give enough milk to fill eighty glasses.',
        'En une seule journée, une vache peut donner assez de lait pour remplir quatre-vingts verres.',
        'فِي يَوْمٍ وَاحِدٍ تَسْتَطِيعُ الْبَقَرَةُ أَنْ تُعْطِيَ حَلِيبًا يَمْلَأُ ثَمَانِينَ كُوبًا.',
      ),
    },
    basket: {
      words: ['basket/baskets', 'panier/paniers', 'سَلَّة/سِلَال'],
      attributes: THING,
      tags: ['harvest', 'picnic', 'weaving'],
      related: ['egg', 'apple'],
      fact: text(
        'People have been weaving baskets for more than ten thousand years.',
        'On tresse des paniers depuis plus de dix mille ans.',
        'يَصْنَعُ النَّاسُ السِّلَالَ مُنْذُ أَكْثَرَ مِنْ عَشَرَةِ آلَافِ سَنَة.',
      ),
    },
    'water-well': {
      words: ['well/wells', 'puits/puits', 'بِئْر/آبَار'],
      attributes: OUTSIDE,
      tags: ['water', 'bucket', 'village'],
      fact: text(
        'Under the ground, water hides between the stones. A well goes down to find it.',
        "Sous la terre, l'eau se cache entre les pierres. Le puits descend jusqu'à elle.",
        'تَحْتَ الْأَرْضِ مَاءٌ يَخْتَبِئُ بَيْنَ الصُّخُورِ، وَالْبِئْرُ تَنْزِلُ إِلَيْه.',
      ),
    },
    wheat: {
      words: ['wheat', 'blé', 'قَمْح'],
      attributes: { 'food-group': 'grain', made: 'natural' },
      tags: ['field', 'grain', 'harvest', 'flour', 'plant'],
      related: ['bread', 'windmill'],
      fact: text(
        'From a single grain of wheat, more than a hundred new grains can grow.',
        "D'un seul grain de blé peuvent naître plus de cent nouveaux grains.",
        'مِنْ حَبَّةِ قَمْحٍ وَاحِدَةٍ يُمْكِنُ أَنْ تَنْبُتَ أَكْثَرُ مِنْ مِئَةِ حَبَّةٍ جَدِيدَة.',
      ),
    },
  },
);

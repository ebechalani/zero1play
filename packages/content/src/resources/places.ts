import type { CORE_IDS } from '../ids.ts';
import { text } from '../text.ts';
import { group } from './define.ts';

export default group<typeof CORE_IDS['places']>(
  { kind: 'object', category: 'world', tags: ['travel'], worlds: ['discovery-world'] },
  {
    map: {
      words: ['map/maps', 'carte/cartes', 'خَرِيطَة/خَرَائِط'],
      attributes: { living: 'non-living', made: 'human-made' },
      tags: ['geography', 'directions', 'treasure'],
      related: ['compass'],
      fact: text(
        'People were already drawing maps on clay more than four thousand years ago.',
        "Il y a plus de quatre mille ans, on dessinait déjà des cartes sur de l'argile.",
        'رَسَمَ النَّاسُ الْخَرَائِطَ عَلَى الطِّينِ قَبْلَ أَكْثَرَ مِنْ أَرْبَعَةِ آلَافِ سَنَة.',
      ),
    },
    compass: {
      words: ['compass/compasses', 'boussole/boussoles', 'بَوْصَلَة/بَوْصَلَات'],
      attributes: { living: 'non-living', made: 'human-made' },
      tags: ['north', 'directions', 'needle', 'explorer'],
      related: ['map'],
      difficulty: 2,
      fact: text(
        'A compass points north because the whole Earth is one giant magnet.',
        'Une boussole montre le nord parce que la Terre entière est un aimant géant.',
        'تُشِيرُ الْبَوْصَلَةُ إِلَى الشَّمَالِ لِأَنَّ الْأَرْضَ كُلَّهَا مِغْنَاطِيسٌ عِمْلَاق.',
      ),
    },
    pyramid: {
      words: ['pyramid/pyramids', 'pyramide/pyramides', 'هَرَم/أَهْرَام'],
      attributes: { living: 'non-living', made: 'human-made', room: 'outdoors' },
      tags: ['Egypt', 'desert', 'famous place', 'history', 'monument'],
      fact: text(
        'The biggest pyramid in Egypt is built from more than two million blocks of stone.',
        "La plus grande pyramide d'Égypte est faite de plus de deux millions de blocs de pierre.",
        'بُنِيَ أَكْبَرُ أَهْرَامِ مِصْرَ مِنْ أَكْثَرَ مِنْ مِلْيُونَيْ حَجَر.',
      ),
    },
    'eiffel-tower': {
      words: ['Eiffel Tower', 'tour Eiffel', 'بُرْجُ إِيفِل'],
      attributes: { color: 'brown', living: 'non-living', made: 'human-made', room: 'outdoors' },
      tags: ['Paris', 'France', 'famous place', 'tower', 'monument'],
      fact: text(
        'In summer the Eiffel Tower grows by a few centimetres, because metal gets bigger when it is warm.',
        "En été, la tour Eiffel grandit de quelques centimètres, car le métal s'allonge quand il fait chaud.",
        'فِي الصَّيْفِ يَزْدَادُ طُولُ بُرْجِ إِيفِل بِضْعَةَ سَنْتِيمِتْرَاتٍ، لِأَنَّ الْمَعْدِنَ يَتَمَدَّدُ بِالْحَرَارَة.',
      ),
    },
    cedar: {
      words: ['cedar/cedars', 'cèdre/cèdres', 'أَرْزَة/أَرْز'],
      category: 'lebanon',
      attributes: { color: 'green', living: 'living', made: 'natural', room: 'outdoors' },
      tags: ['Lebanon', 'tree', 'nature', 'mountain', 'flag'],
      fact: text(
        'Some of the cedars in the mountains of Lebanon are more than a thousand years old.',
        'Dans les montagnes du Liban, certains cèdres ont plus de mille ans.',
        'فِي جِبَالِ لُبْنَانَ أَشْجَارُ أَرْزٍ عُمْرُهَا أَكْثَرُ مِنْ أَلْفِ سَنَة.',
      ),
    },
    lighthouse: {
      words: ['lighthouse/lighthouses', 'phare/phares', 'مَنَارَة/مَنَارَات'],
      attributes: { living: 'non-living', made: 'human-made', room: 'outdoors' },
      tags: ['sea', 'light', 'ship', 'coast', 'tower'],
      related: ['boat'],
      fact: text(
        'Lighthouses flash in different ways, so sailors know which one they see.',
        'Les phares clignotent chacun à leur façon : ainsi, les marins savent lequel ils voient.',
        'لِلْمَنَارَاتِ وَمَضَاتٌ مُخْتَلِفَةٌ، فَيَعْرِفُ الْبَحَّارَةُ أَيَّ مَنَارَةٍ يَرَوْن.',
      ),
    },
    castle: {
      words: ['castle/castles', 'château/châteaux', 'قَلْعَة/قِلَاع'],
      attributes: { living: 'non-living', made: 'human-made' },
      tags: ['knight', 'king', 'queen', 'history', 'tower'],
      worlds: ['discovery-world', 'number-kingdom'],
      fact: text(
        'When the drawbridge of a castle was pulled up, it closed the gate like a strong door.',
        "Quand on relevait le pont-levis d'un château, il fermait l'entrée comme une porte solide.",
        'حِينَ كَانَ الْجِسْرُ الْمُتَحَرِّكُ يُرْفَعُ، كَانَ يُغْلِقُ مَدْخَلَ الْقَلْعَةِ مِثْلَ بَابٍ مَتِين.',
      ),
    },
    tent: {
      words: ['tent/tents', 'tente/tentes', 'خَيْمَة/خِيَام'],
      attributes: { color: 'orange', living: 'non-living', made: 'human-made', room: 'outdoors' },
      tags: ['camping', 'nature', 'desert', 'adventure'],
      fact: text(
        'Desert tents are woven from goat hair, which swells in the rain and keeps the water out.',
        "Les tentes du désert sont tissées en poils de chèvre, qui gonflent sous la pluie et arrêtent l'eau.",
        'تُنْسَجُ خِيَامُ الصَّحْرَاءِ مِنْ شَعْرِ الْمَاعِزِ، الَّذِي يَنْتَفِخُ تَحْتَ الْمَطَرِ فَيَمْنَعُ دُخُولَ الْمَاء.',
      ),
    },
    passport: {
      words: ['passport/passports', 'passeport/passeports', 'جَوَازُ سَفَر/جَوَازَاتُ سَفَر'],
      attributes: { color: 'blue', living: 'non-living', made: 'human-made', sharing: 'private' },
      tags: ['country', 'border', 'airport', 'document'],
      worlds: ['discovery-world', 'digital-heroes'],
      ages: [5, 12],
      difficulty: 2,
      related: ['suitcase'],
      fact: text(
        'Many passports hide secret pictures that only appear under a special lamp.',
        'Beaucoup de passeports cachent des images secrètes qui apparaissent seulement sous une lampe spéciale.',
        'تُخْفِي جَوَازَاتُ سَفَرٍ كَثِيرَةٌ صُوَرًا سِرِّيَّةً لَا تَظْهَرُ إِلَّا تَحْتَ مِصْبَاحٍ خَاصّ.',
      ),
    },
    suitcase: {
      words: ['suitcase/suitcases', 'valise/valises', 'حَقِيبَةُ سَفَر/حَقَائِبُ سَفَر'],
      attributes: { living: 'non-living', made: 'human-made', wheels: '4' },
      tags: ['luggage', 'holiday', 'airport', 'pack'],
      related: ['passport'],
      fact: text(
        'People walked on the Moon before most suitcases had wheels.',
        'On a marché sur la Lune avant que la plupart des valises aient des roulettes.',
        'مَشَى الْإِنْسَانُ عَلَى الْقَمَرِ قَبْلَ أَنْ تُصْبِحَ لِمُعْظَمِ الْحَقَائِبِ عَجَلَات.',
      ),
    },
  },
);

import type { PACK_IDS } from '../ids.ts';
import { text } from '../text.ts';
import { group } from './define.ts';

export default group<typeof PACK_IDS['pack-space']>(
  { kind: 'object', category: 'space', tags: ['space', 'universe', 'sky'], ages: [4, 12], worlds: ['code-planet', 'science-valley'] },
  {
    astronaut: {
      words: ['astronaut/astronauts', 'astronaute/astronautes', 'رَائِدُ فَضَاء/رُوَّادُ فَضَاء'],
      attributes: { living: 'living' },
      tags: ['spacesuit', 'explorer', 'job', 'person'],
      related: ['rocket'],
      fact: text(
        'In space, astronauts grow a few centimetres taller.',
        "Dans l'espace, les astronautes grandissent de quelques centimètres.",
        'يَزْدَادُ طُولُ رُوَّادِ الْفَضَاءِ بِضْعَةَ سَنْتِيمِتْرَاتٍ وَهُمْ بَعِيدُونَ عَنِ الْأَرْض.',
      ),
    },
    alien: {
      words: ['alien/aliens', 'extraterrestre/extraterrestres', 'كَائِنٌ فَضَائِيّ/كَائِنَاتٌ فَضَائِيَّة'],
      attributes: { color: 'green' },
      tags: ['extraterrestrial', 'creature', 'imagination', 'friend'],
      related: ['ufo'],
      fact: text(
        'Nobody has ever met an alien, but scientists listen to the sky with giant antennas.',
        "Personne n'a jamais rencontré d'extraterrestre, mais des scientifiques écoutent le ciel avec des antennes géantes.",
        'لَمْ يُقَابِلْ أَحَدٌ كَائِنًا فَضَائِيًّا قَطُّ، لٰكِنَّ الْعُلَمَاءَ يُصْغُونَ إِلَى السَّمَاءِ بِهَوَائِيَّاتٍ عِمْلَاقَة.',
      ),
    },
    ufo: {
      words: ['flying saucer/flying saucers', 'soucoupe volante/soucoupes volantes', 'صَحْنٌ طَائِر/صُحُونٌ طَائِرَة'],
      attributes: { living: 'non-living' },
      tags: ['UFO', 'spaceship', 'alien', 'imagination'],
      related: ['alien'],
      fact: text(
        'Most of the flying saucers that people reported were really clouds, balloons or bright planets.',
        "La plupart des soucoupes volantes que l'on a cru voir étaient des nuages, des ballons ou des planètes brillantes.",
        'مُعْظَمُ الصُّحُونِ الطَّائِرَةِ الَّتِي ظَنَّ النَّاسُ أَنَّهُمْ رَأَوْهَا كَانَتْ غُيُومًا أَوْ بَالُونَاتٍ أَوْ كَوَاكِبَ لَامِعَة.',
      ),
    },
    satellite: {
      words: ['satellite/satellites', 'satellite/satellites', 'قَمَرٌ صِنَاعِيّ/أَقْمَارٌ صِنَاعِيَّة'],
      attributes: { living: 'non-living', made: 'human-made', travels: 'space' },
      tags: ['orbit', 'signal', 'television', 'weather'],
      ages: [5, 12],
      difficulty: 2,
      fact: text(
        'At night you can see satellites without a telescope: they look like stars that glide across the sky.',
        'La nuit, on peut voir des satellites sans télescope : on dirait des étoiles qui glissent dans le ciel.',
        'نَسْتَطِيعُ أَنْ نَرَى الْأَقْمَارَ الصِّنَاعِيَّةَ لَيْلًا بِلَا تِلِسْكُوبٍ، فَهِيَ تَبْدُو كَنُجُومٍ تَتَحَرَّكُ فِي السَّمَاء.',
      ),
    },
    comet: {
      words: ['comet/comets', 'comète/comètes', 'مُذَنَّب/مُذَنَّبَات'],
      attributes: { living: 'non-living', made: 'natural' },
      tags: ['tail', 'ice', 'astronomy', 'solar system'],
      difficulty: 2,
      related: ['star'],
      fact: text(
        'A comet is a giant dirty snowball, and its tail can be millions of kilometres long.',
        'Une comète est une énorme boule de neige sale, et sa queue peut mesurer des millions de kilomètres.',
        'الْمُذَنَّبُ كُرَةٌ ضَخْمَةٌ مِنَ الْجَلِيدِ وَالْغُبَارِ، وَقَدْ يَبْلُغُ طُولُ ذَيْلِهِ مَلَايِينَ الْكِيلُومِتْرَات.',
      ),
    },
    'moon-rover': {
      words: ['moon rover/moon rovers', 'rover lunaire/rovers lunaires', 'عَرَبَةٌ قَمَرِيَّة/عَرَبَاتٌ قَمَرِيَّة'],
      attributes: { living: 'non-living', made: 'human-made', wheels: '4', power: 'electric' },
      tags: ['lunar rover', 'moon buggy', 'vehicle', 'moon'],
      difficulty: 2,
      related: ['moon'],
      fact: text(
        'Astronauts left three moon cars behind on the Moon, and they are still there.',
        'Des astronautes ont laissé trois voitures lunaires sur la Lune, et elles y sont encore.',
        'تَرَكَ رُوَّادُ الْفَضَاءِ ثَلَاثَ عَرَبَاتٍ عَلَى الْقَمَرِ، وَمَا زَالَتْ هُنَاكَ إِلَى الْيَوْم.',
      ),
    },
    'space-station': {
      words: ['space station/space stations', 'station spatiale/stations spatiales', 'مَحَطَّةُ فَضَاء/مَحَطَّاتُ فَضَاء'],
      attributes: { living: 'non-living', made: 'human-made', travels: 'space' },
      tags: ['ISS', 'orbit', 'astronaut', 'laboratory'],
      difficulty: 2,
      related: ['astronaut'],
      fact: text(
        'On the space station the Sun rises sixteen times a day.',
        'Dans la station spatiale, le Soleil se lève seize fois par jour.',
        'فِي مَحَطَّةِ الْفَضَاءِ تُشْرِقُ الشَّمْسُ سِتَّ عَشْرَةَ مَرَّةً فِي الْيَوْم.',
      ),
    },
  },
);

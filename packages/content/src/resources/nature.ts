import type { CORE_IDS } from '../ids.ts';
import { text } from '../text.ts';
import { group } from './define.ts';

// Leaf and seed say nothing about being alive: even grown-ups argue about it.
export default group<typeof CORE_IDS['nature']>(
  { kind: 'object', category: 'nature', tags: ['nature'], attributes: { made: 'natural' }, worlds: ['science-valley'] },
  {
    sun: {
      words: ['sun', 'soleil', 'شَمْس'],
      attributes: { living: 'non-living' },
      tags: ['sky', 'weather', 'sunny', 'day', 'summer', 'space'],
      worlds: ['science-valley', 'letter-forest'],
      related: ['cloud'],
      fact: text(
        'The Sun is a star. About a million Earths would fit inside it.',
        'Le Soleil est une étoile. On pourrait y ranger environ un million de Terres.',
        'الشَّمْسُ نَجْمٌ كَبِيرٌ جِدًّا، يَتَّسِعُ لِنَحْوِ مِلْيُونِ كُرَةٍ مِثْلِ الْأَرْض.',
      ),
    },
    moon: {
      words: ['moon/moons', 'lune/lunes', 'قَمَر/أَقْمَار'],
      attributes: { color: 'yellow', living: 'non-living', sense: 'see' },
      tags: ['sky', 'night', 'space', 'crescent'],
      worlds: ['science-valley', 'letter-forest', 'code-planet'],
      related: ['star'],
      fact: text(
        'The footprints of the astronauts are still on the Moon, because no wind blows there.',
        "Les traces de pas des astronautes sont encore sur la Lune, car il n'y a pas de vent là-bas.",
        'مَا زَالَتْ آثَارُ أَقْدَامِ رُوَّادِ الْفَضَاءِ عَلَى الْقَمَرِ، لِأَنَّهُ لَا رِيحَ هُنَاك.',
      ),
    },
    star: {
      words: ['star/stars', 'étoile/étoiles', 'نَجْمَة/نُجُوم'],
      attributes: { color: 'yellow', living: 'non-living', sense: 'see' },
      tags: ['sky', 'night', 'space', 'shine'],
      worlds: ['science-valley', 'letter-forest', 'number-kingdom', 'code-planet'],
      related: ['moon'],
      fact: text(
        'The stars are in the sky during the day too. The bright Sun just hides them.',
        'Les étoiles sont dans le ciel même le jour, mais la lumière du Soleil les cache.',
        'النُّجُومُ مَوْجُودَةٌ فِي السَّمَاءِ حَتَّى فِي النَّهَارِ، لٰكِنَّ ضَوْءَ الشَّمْسِ يُخْفِيهَا.',
      ),
    },
    cloud: {
      words: ['cloud/clouds', 'nuage/nuages', 'غَيْمَة/غُيُوم'],
      attributes: { color: 'white', living: 'non-living' },
      tags: ['sky', 'weather', 'cloudy'],
      worlds: ['science-valley', 'letter-forest'],
      related: ['rain'],
      fact: text(
        'A fluffy white cloud can be as heavy as a hundred elephants.',
        'Un beau nuage blanc peut peser aussi lourd que cent éléphants.',
        'قَدْ يَكُونُ وَزْنُ الْغَيْمَةِ الْبَيْضَاءِ كَوَزْنِ مِئَةِ فِيل.',
      ),
    },
    rain: {
      words: ['rain', 'pluie', 'مَطَر'],
      attributes: { living: 'non-living' },
      tags: ['weather', 'water', 'rainy', 'drops'],
      related: ['umbrella', 'cloud'],
      fact: text(
        'The water in the rain is very old. Even the dinosaurs drank it.',
        "L'eau de la pluie est très vieille : les dinosaures la buvaient déjà.",
        'مَاءُ الْمَطَرِ قَدِيمٌ جِدًّا، حَتَّى الدِّينَاصُورَاتُ شَرِبَتْ مِنْه.',
      ),
    },
    snowflake: {
      words: ['snowflake/snowflakes', 'flocon de neige/flocons de neige', 'نُدْفَةُ ثَلْج/نُدَفُ ثَلْج'],
      attributes: { living: 'non-living', season: 'winter' },
      tags: ['weather', 'snow', 'cold', 'ice', 'snowy'],
      fact: text(
        'Count the arms of a snowflake: there are almost always six.',
        "Compte les branches d'un flocon : il y en a presque toujours six.",
        'لِنَعُدَّ أَذْرُعَ نُدْفَةِ الثَّلْجِ: هِيَ سِتٌّ فِي أَغْلَبِ الْأَحْيَان.',
      ),
    },
    rainbow: {
      words: ['rainbow/rainbows', 'arc-en-ciel/arcs-en-ciel', 'قَوْسُ قُزَح/أَقْوَاسُ قُزَح'],
      attributes: { living: 'non-living', sense: 'see' },
      tags: ['sky', 'weather', 'colours', 'rain'],
      worlds: ['science-valley', 'creative-studio'],
      related: ['rain', 'sun'],
      fact: text(
        'You can only see a rainbow when the Sun is behind you.',
        'On ne voit un arc-en-ciel que si le Soleil est derrière soi.',
        'لَا نَرَى قَوْسَ قُزَحَ إِلَّا إِذَا كَانَتِ الشَّمْسُ خَلْفَنَا.',
      ),
    },
    tree: {
      words: ['tree/trees', 'arbre/arbres', 'شَجَرَة/أَشْجَار'],
      attributes: { color: 'green', living: 'living' },
      tags: ['plant', 'forest', 'park', 'life cycle'],
      worlds: ['science-valley', 'letter-forest'],
      related: ['leaf'],
      fact: text(
        'Some trees that are alive today are older than the pyramids of Egypt.',
        "Certains arbres encore vivants sont plus vieux que les pyramides d'Égypte.",
        'بَعْضُ الْأَشْجَارِ الَّتِي تَعِيشُ الْيَوْمَ أَقْدَمُ مِنْ أَهْرَامِ مِصْر.',
      ),
    },
    flower: {
      words: ['flower/flowers', 'fleur/fleurs', 'زَهْرَة/أَزْهَار'],
      attributes: { color: 'pink', living: 'living' },
      tags: ['plant', 'garden', 'spring', 'petals', 'life cycle'],
      worlds: ['science-valley', 'letter-forest', 'number-kingdom'],
      related: ['bee', 'butterfly'],
      fact: text(
        'Bees see patterns on flowers that are invisible to us.',
        'Les abeilles voient sur les fleurs des dessins invisibles pour nous.',
        'يَرَى النَّحْلُ عَلَى الْأَزْهَارِ رُسُومًا لَا تَرَاهَا عُيُونُنَا.',
      ),
    },
    mushroom: {
      words: ['mushroom/mushrooms', 'champignon/champignons', 'فُطْر/حَبَّاتُ فُطْر'],
      attributes: { living: 'living' },
      tags: ['forest', 'autumn', 'fungus'],
      worlds: ['science-valley', 'letter-forest'],
      fact: text(
        'A mushroom is not a plant and not an animal. It belongs to a family of its own.',
        "Le champignon n'est ni une plante ni un animal : il a sa propre famille.",
        'لَيْسَ الْفُطْرُ نَبَاتًا وَلَا حَيَوَانًا، بَلْ لَهُ عَائِلَةٌ خَاصَّةٌ بِه.',
      ),
    },
    leaf: {
      words: ['leaf/leaves', 'feuille/feuilles', 'وَرَقَةُ شَجَر/أَوْرَاقُ شَجَر'],
      attributes: { color: 'green' },
      tags: ['plant', 'tree', 'autumn'],
      worlds: ['science-valley', 'letter-forest'],
      related: ['tree'],
      fact: text(
        'A leaf makes food for its tree from sunlight, air and water.',
        "La feuille prépare la nourriture de son arbre avec du soleil, de l'air et de l'eau.",
        'تَصْنَعُ الْوَرَقَةُ غِذَاءَ الشَّجَرَةِ مِنْ ضَوْءِ الشَّمْسِ وَالْهَوَاءِ وَالْمَاء.',
      ),
    },
    mountain: {
      words: ['mountain/mountains', 'montagne/montagnes', 'جَبَل/جِبَال'],
      attributes: { living: 'non-living' },
      tags: ['landscape', 'high', 'climbing', 'snow', 'geography'],
      worlds: ['science-valley', 'discovery-world', 'code-planet'],
      fact: text(
        'The highest mountain in the world is still growing a little every year.',
        'La plus haute montagne du monde grandit encore un peu chaque année.',
        'مَا زَالَ أَعْلَى جَبَلٍ فِي الْعَالَمِ يَرْتَفِعُ قَلِيلًا كُلَّ سَنَة.',
      ),
    },
    volcano: {
      words: ['volcano/volcanoes', 'volcan/volcans', 'بُرْكَان/بَرَاكِين'],
      attributes: { living: 'non-living' },
      tags: ['landscape', 'lava', 'mountain', 'hot', 'geography'],
      worlds: ['science-valley', 'discovery-world', 'code-planet'],
      fact: text(
        'There are volcanoes under the sea. Some of them grow until they become islands.',
        "Il y a des volcans sous la mer. Certains grandissent jusqu'à devenir des îles.",
        'هُنَاكَ بَرَاكِينُ تَحْتَ الْبَحْرِ، وَبَعْضُهَا يَكْبُرُ حَتَّى يُصْبِحَ جَزِيرَة.',
      ),
    },
    seed: {
      words: ['seed/seeds', 'graine/graines', 'بَذْرَة/بُذُور'],
      attributes: { color: 'brown' },
      tags: ['plant', 'planting', 'garden', 'growing', 'life cycle'],
      related: ['sprout'],
      fact: text(
        'Scientists planted a seed that was two thousand years old, and a palm tree grew from it.',
        'Des scientifiques ont planté une graine vieille de deux mille ans, et un palmier a poussé.',
        'زَرَعَ الْعُلَمَاءُ بَذْرَةً عُمْرُهَا أَلْفَا سَنَةٍ، فَنَبَتَتْ مِنْهَا نَخْلَة.',
      ),
    },
    sprout: {
      words: ['sprout/sprouts', 'jeune pousse/jeunes pousses', 'نَبْتَة/نَبَتَات'],
      attributes: { living: 'living' },
      tags: ['plant', 'seedling', 'garden', 'growing', 'life cycle', 'spring'],
      related: ['seed'],
      fact: text(
        'A young plant always leans towards the light, even when you turn its pot.',
        'La jeune pousse se penche toujours vers la lumière, même si on tourne son pot.',
        'تَمِيلُ النَّبْتَةُ دَائِمًا نَحْوَ الضَّوْءِ، حَتَّى إِذَا أَدَرْنَا أَصِيصَهَا.',
      ),
    },
  },
);

import type { PACK_IDS } from '../ids.ts';
import { text } from '../text.ts';
import { group } from './define.ts';

/** The tree and the sweets do not get this: whether they are "living" is a matter of debate. */
const thing = { living: 'non-living', made: 'human-made' } as const;

export default group<typeof PACK_IDS['pack-christmas']>(
  { kind: 'object', category: 'celebrations', tags: ['Christmas', 'celebration', 'winter', 'December'] },
  {
    'christmas-tree': {
      words: ['Christmas tree/Christmas trees', 'sapin de Noël/sapins de Noël', 'شَجَرَةُ الْمِيلَاد/أَشْجَارُ الْمِيلَاد'],
      attributes: { color: 'green' },
      tags: ['fir tree', 'decoration'],
      related: ['ornament'],
      fact: text(
        'The first Christmas trees were decorated with real apples.',
        'Les premiers sapins de Noël étaient décorés avec de vraies pommes.',
        'كَانَتْ أُولَى أَشْجَارِ الْمِيلَادِ مُزَيَّنَةً بِتُفَّاحٍ حَقِيقِيّ.',
      ),
    },
    gift: {
      words: ['gift/gifts', 'cadeau/cadeaux', 'هَدِيَّة/هَدَايَا'],
      attributes: thing,
      tags: ['present', 'birthday', 'surprise', 'ribbon'],
      fact: text(
        'In some countries, children put out their shoes and find their gifts inside.',
        'Dans certains pays, les enfants posent leurs chaussures et y trouvent leurs cadeaux.',
        'فِي بَعْضِ الْبُلْدَانِ يَضَعُ الْأَطْفَالُ أَحْذِيَتَهُمْ فَيَجِدُونَ هَدَايَاهُمْ فِيهَا.',
      ),
    },
    snowman: {
      words: ['snowman/snowmen', 'bonhomme de neige/bonshommes de neige', 'رَجُلُ ثَلْج/رِجَالُ ثَلْج'],
      attributes: { ...thing, color: 'white', season: 'winter', room: 'outdoors' },
      tags: ['snow', 'cold', 'carrot nose'],
      fact: text(
        'The tallest snowman ever built was taller than a building with ten floors.',
        "Le plus grand bonhomme de neige du monde était plus haut qu'un immeuble de dix étages.",
        'أَطْوَلُ رَجُلِ ثَلْجٍ فِي الْعَالَمِ كَانَ أَعْلَى مِنْ مَبْنًى فِيهِ عَشَرَةُ طَوَابِق.',
      ),
    },
    'santa-hat': {
      words: ['Santa hat/Santa hats', 'bonnet de père Noël/bonnets de père Noël', 'قُبَّعَةُ بَابَا نُوِيل/قُبَّعَاتُ بَابَا نُوِيل'],
      attributes: { ...thing, color: 'red' },
      tags: ['Santa Claus', 'Father Christmas', 'hat', 'clothes'],
      fact: text(
        'In old pictures, Santa Claus sometimes wears green clothes instead of red ones.',
        'Sur les vieilles images, le père Noël est parfois habillé en vert, et pas en rouge.',
        'فِي الصُّوَرِ الْقَدِيمَةِ يَلْبَسُ بَابَا نُوِيل أَحْيَانًا ثِيَابًا خَضْرَاءَ لَا حَمْرَاء.',
      ),
    },
    'jingle-bell': {
      words: ['jingle bell/jingle bells', 'grelot/grelots', 'جَرَسُ الْمِيلَاد/أَجْرَاسُ الْمِيلَاد'],
      attributes: { ...thing, sense: 'hear' },
      tags: ['bell', 'music', 'sound', 'song'],
      fact: text(
        'Little bells like this one were among the first instruments ever played in space.',
        "De petits grelots comme celui-ci comptent parmi les premiers instruments joués dans l'espace.",
        'أَجْرَاسٌ صَغِيرَةٌ مِثْلُ هٰذَا الْجَرَسِ كَانَتْ مِنْ أُولَى الْآلَاتِ الْمُوسِيقِيَّةِ فِي الْفَضَاء.',
      ),
    },
    gingerbread: {
      words: ['gingerbread man/gingerbread men', "bonhomme en pain d'épices/bonshommes en pain d'épices", 'كَعْكَةُ زَنْجَبِيل/كَعَكَاتُ زَنْجَبِيل'],
      attributes: { color: 'brown', made: 'human-made', taste: 'sweet', 'food-group': 'sweet' },
      tags: ['biscuit', 'cookie', 'baking', 'ginger', 'food'],
      fact: text(
        'The biggest gingerbread house in the world was so large that people could walk around inside it.',
        "La plus grande maison en pain d'épices du monde était si vaste qu'on pouvait s'y promener.",
        'أَكْبَرُ بَيْتٍ مِنْ كَعْكِ الزَّنْجَبِيلِ فِي الْعَالَمِ كَانَ وَاسِعًا جِدًّا، حَتَّى إِنَّ النَّاسَ تَجَوَّلُوا فِي دَاخِلِه.',
      ),
    },
    'candy-cane': {
      words: ['candy cane/candy canes', "sucre d'orge/sucres d'orge", 'عَصَا حَلْوَى/عِصِيُّ حَلْوَى'],
      attributes: { made: 'human-made', taste: 'sweet', 'food-group': 'sweet' },
      tags: ['sweet', 'candy', 'sugar', 'stripes'],
      fact: text(
        'Candy canes used to be completely white: the red stripes are only about a hundred years old.',
        "Autrefois, ce bonbon était tout blanc : ses rayures rouges n'ont qu'une centaine d'années.",
        'كَانَتْ عِصِيُّ الْحَلْوَى بَيْضَاءَ تَمَامًا، وَلَمْ تَظْهَرْ خُطُوطُهَا الْحَمْرَاءُ إِلَّا قَبْلَ نَحْوِ مِئَةِ عَام.',
      ),
    },
    ornament: {
      words: ['ornament/ornaments', 'boule de Noël/boules de Noël', 'كُرَةُ زِينَة/كُرَاتُ زِينَة'],
      attributes: thing,
      tags: ['bauble', 'decoration', 'Christmas ball', 'glass'],
      related: ['christmas-tree'],
      fact: text(
        'The first glass ornaments for the tree had the shape of fruits and nuts.',
        'Les premières décorations en verre pour le sapin avaient la forme de fruits et de noix.',
        'كَانَتْ أُولَى الزِّينَاتِ الزُّجَاجِيَّةِ لِلشَّجَرَةِ عَلَى شَكْلِ فَوَاكِهَ وَجَوْز.',
      ),
    },
    reindeer: {
      kind: 'animal',
      words: ['reindeer/reindeer', 'renne/rennes', 'رَنَّة/رَنَّات'],
      attributes: { color: 'brown', living: 'living', habitat: 'polar', movement: 'walk', covering: 'fur', legs: '4' },
      tags: ['animal', 'antlers', 'snow', 'north'],
      related: ['sleigh'],
      fact: text(
        'The eyes of reindeer change colour: they shine golden in summer and blue in winter.',
        "Les yeux des rennes changent de couleur : ils brillent en doré l'été et en bleu l'hiver.",
        'يَتَغَيَّرُ لَوْنُ عُيُونِ الرَّنَّةِ، فَهِيَ تَلْمَعُ بِلَوْنٍ ذَهَبِيٍّ فِي الصَّيْفِ وَأَزْرَقَ فِي الشِّتَاء.',
      ),
    },
    candle: {
      words: ['candle/candles', 'bougie/bougies', 'شَمْعَة/شُمُوع'],
      attributes: { ...thing, sound: 'quiet' },
      tags: ['light', 'flame', 'fire', 'birthday'],
      fact: text(
        'In space, the flame of a candle is round like a little ball.',
        "Dans l'espace, la flamme d'une bougie est ronde comme une petite balle.",
        'فِي الْفَضَاءِ تَكُونُ شُعْلَةُ الشَّمْعَةِ مُسْتَدِيرَةً مِثْلَ كُرَةٍ صَغِيرَة.',
      ),
    },
    sleigh: {
      words: ['sleigh/sleighs', 'traîneau/traîneaux', 'زَلَّاجَة/زَلَّاجَات'],
      attributes: { ...thing, season: 'winter', wheels: '0', room: 'outdoors' },
      tags: ['sledge', 'sled', 'Santa Claus', 'snow', 'vehicle'],
      related: ['reindeer'],
      fact: text(
        'A sleigh glides so quietly over the snow that its horses wear bells to let people know it is coming.',
        "Un traîneau glisse si doucement sur la neige que ses chevaux portent des grelots pour qu'on l'entende arriver.",
        'تَنْزَلِقُ الزَّلَّاجَةُ عَلَى الثَّلْجِ بِلَا صَوْتٍ تَقْرِيبًا، وَلِذٰلِكَ تَحْمِلُ خُيُولُهَا أَجْرَاسًا لِيَسْمَعَهَا النَّاس.',
      ),
    },
    stocking: {
      words: ['Christmas stocking/Christmas stockings', 'chaussette de Noël/chaussettes de Noël', 'جَوْرَبُ الْمِيلَاد/جَوَارِبُ الْمِيلَاد'],
      attributes: thing,
      tags: ['sock', 'fireplace', 'presents'],
      related: ['gift'],
      fact: text(
        'Long ago, an orange in the stocking was a wonderful gift, because oranges were rare.',
        'Autrefois, une orange dans la chaussette était un merveilleux cadeau, car les oranges étaient rares.',
        'قَدِيمًا كَانَتِ الْبُرْتُقَالَةُ فِي الْجَوْرَبِ هَدِيَّةً رَائِعَةً، لِأَنَّ الْبُرْتُقَالَ كَانَ نَادِرًا.',
      ),
    },
  },
);

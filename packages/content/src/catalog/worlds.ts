// All the worlds. The tagline is what the companion says when a child opens a world, so
// it invites the child to do something. The discoveries are small pictures hidden in the
// scene, at the sides and at the bottom where the path does not cover them. Each one tells
// a true fact that a six-year-old wants to pass on at dinner, and never the one that the
// same picture already carries in the library. The Arabic says "we", which fits girls and
// boys alike, and names end the way they are spoken when they stand alone.
import type { WorldId } from '@zero1/core';
import { text, type Text } from '../text.ts';
import type { WorldSeed } from './types.ts';

interface Discovery {
  picture: string;
  /** Where it hides, as fractions of the scene. */
  at: [x: number, y: number];
  fact: Text;
}

interface World extends Omit<WorldSeed, 'id' | 'order' | 'music' | 'surprises'> {
  id: WorldId;
  discoveries: Discovery[];
}

const worlds: World[] = [
  {
    id: 'computer-island',
    name: text('Computer Island', "L'île aux ordinateurs", 'جَزِيرَةُ الْحَاسُوب'),
    tagline: text(
      'Meet the computer and all its friends!',
      "Découvre l'ordinateur et tous ses amis !",
      'لِنَتَعَرَّفْ إِلَى الْحَاسُوبِ وَأَصْدِقَائِه!',
    ),
    palette: { primary: '#2563EB', secondary: '#F2C078', accent: '#FF6B6B' },
    backgroundId: 'bg-beach',
    discoveries: [
      {
        picture: 'mouse', at: [0.82, 0.5],
        fact: text(
          'The very first computer mouse was made of wood, and it had only one button.',
          "La toute première souris d'ordinateur était en bois, et elle n'avait qu'un seul bouton.",
          'أَوَّلُ فَأْرَةِ حَاسُوبٍ فِي الْعَالَمِ كَانَتْ مِنَ الْخَشَبِ، وَكَانَ لَهَا زِرٌّ وَاحِدٌ فَقَطْ.',
        ),
      },
      {
        picture: 'parrot', at: [0.17, 0.25],
        fact: text(
          'Most parrots have a favourite foot, just as you have a favourite hand. Many of them use the left one!',
          'La plupart des perroquets ont une patte préférée, tout comme tu as une main préférée. Beaucoup sont gauchers !',
          'لِمُعْظَمِ الْبَبَّغَاوَاتِ قَدَمٌ مُفَضَّلَةٌ، كَمَا أَنَّ لَنَا يَدًا مُفَضَّلَة. وَكَثِيرٌ مِنْهَا يَسْتَعْمِلُ الْيُسْرَى!',
        ),
      },
      {
        picture: 'crab', at: [0.34, 0.84],
        fact: text(
          'Most crabs walk sideways, because their knees bend to the side.',
          'La plupart des crabes marchent de côté, parce que leurs genoux se plient sur le côté.',
          'يَمْشِي السَّلْطَعُونُ غَالِبًا مَشْيًا جَانِبِيًّا، لِأَنَّ رُكَبَهُ تَنْثَنِي نَحْوَ الْجَانِب.',
        ),
      },
      {
        picture: 'turtle', at: [0.6, 0.82],
        fact: text(
          'Sea turtles lay their eggs in the sand. From warm sand come mostly girls, and from cool sand mostly boys!',
          'La tortue de mer pond ses œufs dans le sable. Du sable chaud sortent surtout des filles, du sable frais surtout des garçons !',
          'تَضَعُ السُّلَحْفَاةُ الْبَحْرِيَّةُ بَيْضَهَا فِي الرَّمْل. وَغَالِبًا مَا تَخْرُجُ الْإِنَاثُ مِنَ الرَّمْلِ الدَّافِئِ، وَالذُّكُورُ مِنَ الرَّمْلِ الْبَارِد!',
        ),
      },
    ],
  },
  {
    id: 'number-kingdom',
    name: text('Number Kingdom', 'Le royaume des nombres', 'مَمْلَكَةُ الْأَعْدَاد'),
    tagline: text(
      'Count, add and play with numbers!',
      'Compte, additionne et joue avec les nombres !',
      'لِنَعُدَّ وَنَجْمَعْ وَنَلْعَبْ مَعَ الْأَعْدَاد!',
    ),
    palette: { primary: '#8B5CF6', secondary: '#FBBF24', accent: '#FF8FBC' },
    backgroundId: 'bg-kingdom',
    discoveries: [
      {
        picture: 'number-0', at: [0.08, 0.48],
        fact: text(
          'Zero came late. People had been counting for thousands of years before somebody invented it!',
          "Le zéro est arrivé très tard. On comptait depuis des milliers d'années quand quelqu'un l'a inventé !",
          'جَاءَ الصِّفْرُ مُتَأَخِّرًا، فَقَدْ ظَلَّ النَّاسُ يَعُدُّونَ مِنْ دُونِهِ آلَافَ السِّنِينَ إِلَى أَنِ اخْتَرَعَهُ أَحَدُهُمْ!',
        ),
      },
      {
        picture: 'hand', at: [0.71, 0.78],
        fact: text(
          'Why do we count in tens? Because we have ten fingers!',
          "Pourquoi compte-t-on par dizaines ? Parce qu'on a dix doigts !",
          'لِمَاذَا نَعُدُّ بِالْعَشَرَات؟ لِأَنَّ لَنَا عَشْرَ أَصَابِع!',
        ),
      },
      {
        picture: 'bee', at: [0.88, 0.45],
        fact: text(
          'A bee has five eyes: two big ones, and three tiny ones on top of its head.',
          'Une abeille a cinq yeux : deux grands, et trois tout petits sur le dessus de la tête.',
          'لِلنَّحْلَةِ خَمْسُ عُيُونٍ: اِثْنَتَانِ كَبِيرَتَانِ، وَثَلَاثٌ صَغِيرَةٌ جِدًّا فِي أَعْلَى رَأْسِهَا.',
        ),
      },
      {
        picture: 'ladybug', at: [0.3, 0.86],
        fact: text(
          "Many grown-ups think that a ladybug's spots show its age. That is not true, and now you know it!",
          "Beaucoup de grandes personnes croient que les points d'une coccinelle indiquent son âge. C'est faux, et maintenant tu le sais !",
          'يَظُنُّ كَثِيرٌ مِنَ الْكِبَارِ أَنَّ نُقَطَ الدُّعْسُوقَةِ تَدُلُّ عَلَى عُمْرِهَا. هٰذَا غَيْرُ صَحِيحٍ، وَنَحْنُ الْآنَ نَعْرِفُ ذٰلِك!',
        ),
      },
    ],
  },
  {
    id: 'letter-forest',
    name: text('Letter Forest', 'La forêt des lettres', 'غَابَةُ الْحُرُوف'),
    tagline: text(
      'Listen to letters and read your first words!',
      'Écoute les lettres et lis tes premiers mots !',
      'لِنَسْتَمِعْ إِلَى الْحُرُوفِ وَنَقْرَأْ كَلِمَاتِنَا الْأُولَى!',
    ),
    palette: { primary: '#5CC45A', secondary: '#C98A4B', accent: '#FBBF24' },
    backgroundId: 'bg-forest',
    discoveries: [
      {
        picture: 'owl', at: [0.12, 0.28],
        fact: text(
          'An owl flies so quietly that you can hardly hear it, because its feathers have soft edges.',
          'Le hibou vole presque sans bruit, car le bord de ses plumes est tout doux.',
          'تَطِيرُ الْبُومَةُ بِهُدُوءٍ شَدِيدٍ حَتَّى إِنَّنَا لَا نَكَادُ نَسْمَعُهَا، لِأَنَّ أَطْرَافَ رِيشِهَا نَاعِمَة.',
        ),
      },
      {
        picture: 'letter-en-a', at: [0.26, 0.77],
        fact: text(
          'Turn this letter upside down, and you see the head of an ox with two horns. That is how the letter began!',
          "Retourne cette lettre, et tu verras la tête d'un bœuf avec deux cornes. C'est ainsi qu'elle est née !",
          'إِذَا قَلَبْنَا هٰذَا الْحَرْفَ، رَأَيْنَا رَأْسَ ثَوْرٍ لَهُ قَرْنَان. هٰكَذَا كَانَ يُرْسَمُ قَبْلَ آلَافِ السِّنِين!',
        ),
      },
      {
        picture: 'mushroom', at: [0.715, 0.79],
        fact: text(
          'In some forests there are mushrooms that glow green in the dark, like little lamps.',
          'Dans certaines forêts, des champignons brillent en vert dans le noir, comme de petites lampes.',
          'فِي بَعْضِ الْغَابَاتِ فُطْرٌ يُضِيءُ فِي الظَّلَامِ بِلَوْنٍ أَخْضَرَ، كَأَنَّهُ مَصَابِيحُ صَغِيرَة.',
        ),
      },
      {
        picture: 'fox', at: [0.585, 0.8],
        fact: text(
          'When it is cold, a fox curls up to sleep and uses its bushy tail as a blanket.',
          'Quand il fait froid, le renard dort roulé en boule, et sa queue touffue lui sert de couverture.',
          'حِينَ يَشْتَدُّ الْبَرْدُ، يَنَامُ الثَّعْلَبُ مُلْتَفًّا عَلَى نَفْسِهِ وَيَتَغَطَّى بِذَيْلِهِ الْكَثِيف.',
        ),
      },
    ],
  },
  {
    id: 'logic-lab',
    name: text('Logic Lab', 'Le labo de la logique', 'مُخْتَبَرُ الْمَنْطِق'),
    tagline: text(
      'Sort, compare and find what comes next!',
      'Trie, compare et trouve la suite !',
      'لِنُرَتِّبْ وَنُقَارِنْ وَنَكْتَشِفْ مَا يَأْتِي بَعْد!',
    ),
    palette: { primary: '#14B8A6', secondary: '#F1F5FF', accent: '#8B5CF6' },
    backgroundId: 'bg-lab',
    discoveries: [
      {
        picture: 'flask', at: [0.165, 0.21],
        fact: text(
          'Glass is made from sand that melts in a very, very hot oven.',
          'Le verre se fabrique avec du sable qui fond dans un four très, très chaud.',
          'يُصْنَعُ الزُّجَاجُ مِنْ رَمْلٍ يَذُوبُ فِي فُرْنٍ حَارٍّ جِدًّا جِدًّا.',
        ),
      },
      {
        picture: 'shape-triangle', at: [0.71, 0.79],
        fact: text(
          'The triangle is a very strong shape. Look for triangles in bridges, cranes and roofs!',
          'Le triangle est une forme très solide. Cherche des triangles dans les ponts, les grues et les toits !',
          'الْمُثَلَّثُ شَكْلٌ مَتِينٌ جِدًّا. لِنَبْحَثْ عَنْهُ فِي الْجُسُورِ وَالرَّافِعَاتِ وَسُقُوفِ الْقِرْمِيد!',
        ),
      },
      {
        picture: 'magnet', at: [0.5, 0.76],
        fact: text(
          'When a magnet breaks in two, each half becomes a whole new magnet!',
          'Quand un aimant se casse en deux, chaque moitié devient un aimant tout entier !',
          'إِذَا انْكَسَرَ الْمِغْنَاطِيسُ نِصْفَيْنِ، صَارَ كُلُّ نِصْفٍ مِنْهُ مِغْنَاطِيسًا كَامِلًا!',
        ),
      },
      {
        picture: 'magnifier', at: [0.27, 0.77],
        fact: text(
          'Look closely at the lines on your fingertips. Nobody else in the whole world has the same ones!',
          "Regarde de près les lignes au bout de tes doigts. Personne d'autre au monde n'a les mêmes !",
          'لِنَنْظُرْ عَنْ قُرْبٍ إِلَى الْخُطُوطِ عَلَى أَطْرَافِ أَصَابِعِنَا. خُطُوطُ كُلِّ إِنْسَانٍ لَا تُشْبِهُ خُطُوطَ أَحَدٍ غَيْرِه!',
        ),
      },
    ],
  },
  {
    id: 'code-planet',
    name: text('Code Planet', 'La planète du code', 'كَوْكَبُ الْبَرْمَجَة'),
    tagline: text(
      'Tell a robot what to do, step by step!',
      "Dis au robot ce qu'il doit faire, pas à pas !",
      'لِنَقُلْ لِلرُّوبُوتِ مَاذَا يَفْعَلُ، خُطْوَةً خُطْوَة!',
    ),
    palette: { primary: '#47249E', secondary: '#14B8A6', accent: '#FBBF24' },
    backgroundId: 'bg-space',
    discoveries: [
      {
        picture: 'planet', at: [0.9, 0.46],
        fact: text(
          'Far away there are planets with two suns. Every evening you would see two sunsets there!',
          "Très loin d'ici, il y a des planètes avec deux soleils. Chaque soir, on y verrait deux couchers de soleil !",
          'بَعِيدًا جِدًّا عَنَّا تُوجَدُ كَوَاكِبُ لَهَا شَمْسَان. لَوْ كُنَّا هُنَاكَ، لَرَأَيْنَا غُرُوبَيْنِ كُلَّ مَسَاء!',
        ),
      },
      {
        picture: 'moon', at: [0.1, 0.42],
        fact: text(
          'On the Moon you would be six times lighter. Imagine how high you could jump!',
          'Sur la Lune, tu pèserais six fois moins. Imagine comme tu sauterais haut !',
          'عَلَى الْقَمَرِ يَصِيرُ وَزْنُنَا أَخَفَّ بِسِتِّ مَرَّات. كَمْ سَنَقْفِزُ عَالِيًا هُنَاك!',
        ),
      },
      {
        picture: 'butterfly', at: [0.42, 0.82],
        fact: text(
          'A mistake in a program is called a bug. One day, people found a real moth inside a computer!',
          "Une erreur dans un programme s'appelle un « bug », comme « insecte » en anglais. Un jour, on a trouvé un vrai papillon de nuit dans un ordinateur !",
          'يُسَمَّى خَطَأُ الْبَرْنَامَجِ بِالْإِنْكِلِيزِيَّةِ «حَشَرَة». وَذَاتَ يَوْمٍ وَجَدَ النَّاسُ فَرَاشَةً حَقِيقِيَّةً دَاخِلَ حَاسُوب!',
        ),
      },
      {
        picture: 'phone', at: [0.69, 0.73],
        fact: text(
          'A phone is thousands of times faster than the computer that brought the astronauts to the Moon.',
          "Un téléphone est des milliers de fois plus rapide que l'ordinateur qui a conduit les astronautes sur la Lune.",
          'الْهَاتِفُ أَسْرَعُ بِآلَافِ الْمَرَّاتِ مِنَ الْحَاسُوبِ الَّذِي أَوْصَلَ رُوَّادَ الْفَضَاءِ إِلَى الْقَمَر.',
        ),
      },
    ],
  },
  {
    id: 'science-valley',
    name: text('Science Valley', 'La vallée des sciences', 'وَادِي الْعُلُوم'),
    tagline: text(
      'Explore animals, weather and your own body!',
      'Découvre les animaux, la météo et ton corps !',
      'لِنَسْتَكْشِفِ الْحَيَوَانَاتِ وَالطَّقْسَ وَأَجْسَامَنَا!',
    ),
    palette: { primary: '#2E9E5B', secondary: '#F2C078', accent: '#FF9640' },
    backgroundId: 'bg-valley',
    discoveries: [
      {
        picture: 'snowflake', at: [0.1, 0.25],
        fact: text(
          'Snow is not really white. Every single snowflake is as clear as glass!',
          "La neige n'est pas vraiment blanche. Chaque flocon est transparent comme du verre !",
          'الثَّلْجُ لَيْسَ أَبْيَضَ فِي الْحَقِيقَةِ، فَكُلُّ نُدْفَةٍ مِنْهُ شَفَّافَةٌ كَالزُّجَاج!',
        ),
      },
      {
        picture: 'fossil', at: [0.9, 0.56],
        fact: text(
          "This animal swam in the sea at the time of the dinosaurs. It looked like an octopus in a snail's shell!",
          "Cet animal nageait dans la mer au temps des dinosaures. On aurait dit une pieuvre dans une coquille d'escargot !",
          'كَانَ هٰذَا الْحَيَوَانُ يَسْبَحُ فِي الْبَحْرِ فِي زَمَنِ الدِّينَاصُورَاتِ، وَكَأَنَّهُ أُخْطُبُوطٌ فِي قَوْقَعَةِ حَلَزُون!',
        ),
      },
      {
        picture: 'frog', at: [0.25, 0.78],
        fact: text(
          'A frog swallows with the help of its eyes! It pulls them in, and they push the food down.',
          "La grenouille avale à l'aide de ses yeux ! Elle les rentre, et ils poussent la nourriture vers le bas.",
          'يَبْلَعُ الضِّفْدَعُ طَعَامَهُ بِمُسَاعَدَةِ عَيْنَيْه! يُدْخِلُهُمَا فِي رَأْسِهِ، فَتَدْفَعَانِ الطَّعَامَ إِلَى الْأَسْفَل.',
        ),
      },
      {
        picture: 'rainbow', at: [0.64, 0.76],
        fact: text(
          'A rainbow is really a whole circle. From an airplane you can sometimes see all of it.',
          'En réalité, un arc-en-ciel est un cercle complet. Depuis un avion, on peut parfois le voir tout entier.',
          'قَوْسُ قُزَحَ دَائِرَةٌ كَامِلَةٌ فِي الْحَقِيقَةِ، وَقَدْ نَرَاهَا كُلَّهَا مِنَ الطَّائِرَة.',
        ),
      },
    ],
  },
  {
    id: 'creative-studio',
    name: text('Creative Studio', "L'atelier créatif", 'مَرْسَمُ الْإِبْدَاع'),
    tagline: text(
      'Play with colours, patterns and music!',
      'Joue avec les couleurs, les motifs et la musique !',
      'لِنَلْعَبْ بِالْأَلْوَانِ وَالْأَنْمَاطِ وَالْمُوسِيقَى!',
    ),
    palette: { primary: '#FF8FBC', secondary: '#FBBF24', accent: '#14B8A6' },
    backgroundId: 'bg-studio',
    discoveries: [
      {
        picture: 'pencil', at: [0.13, 0.26],
        fact: text(
          'The grey stuff inside a pencil is called graphite. Sparkling diamonds are made of exactly the same stuff!',
          "La mine grise d'un crayon est en graphite. Les diamants qui brillent sont faits exactement de la même matière !",
          'الْمَادَّةُ الرَّمَادِيَّةُ فِي قَلَمِ الرَّصَاصِ اسْمُهَا الْغِرَافِيتُ، وَالْأَلْمَاسُ اللَّامِعُ مَصْنُوعٌ مِنَ الْمَادَّةِ نَفْسِهَا!',
        ),
      },
      {
        picture: 'paint-green', at: [0.71, 0.78],
        fact: text(
          'Long ago, painters made their own colours: from stones, from plants and even from insects!',
          'Autrefois, les peintres fabriquaient eux-mêmes leurs couleurs : avec des pierres, des plantes et même des insectes !',
          'قَدِيمًا كَانَ الرَّسَّامُونَ يَصْنَعُونَ أَلْوَانَهُمْ بِأَنْفُسِهِمْ: مِنَ الْحِجَارَةِ وَالنَّبَاتَاتِ، وَحَتَّى مِنَ الْحَشَرَات!',
        ),
      },
      {
        picture: 'octopus', at: [0.56, 0.8],
        fact: text(
          'An octopus can change its colour in less than a second.',
          "Une pieuvre peut changer de couleur en moins d'une seconde.",
          'يَسْتَطِيعُ الْأُخْطُبُوطُ أَنْ يُغَيِّرَ لَوْنَهُ فِي أَقَلَّ مِنْ ثَانِيَة.',
        ),
      },
      {
        picture: 'snail', at: [0.33, 0.87],
        fact: text(
          'Long ago, people in Lebanon made purple from sea snails. It was so precious that kings wore it.',
          "Il y a très longtemps, au Liban, on tirait la couleur pourpre d'escargots de mer. Elle était si précieuse que les rois la portaient.",
          'قَدِيمًا صَنَعَ النَّاسُ فِي لُبْنَانَ اللَّوْنَ الْأُرْجُوَانِيَّ مِنْ حَلَزُونِ الْبَحْرِ، وَكَانَ لَوْنًا ثَمِينًا يَلْبَسُهُ الْمُلُوك.',
        ),
      },
    ],
  },
  {
    id: 'discovery-world',
    name: text('Discovery World', 'Le monde des découvertes', 'عَالَمُ الِاكْتِشَاف'),
    tagline: text(
      'Travel to new countries and famous places!',
      'Pars découvrir des pays et des lieux célèbres !',
      'لِنُسَافِرْ إِلَى بُلْدَانٍ جَدِيدَةٍ وَأَمَاكِنَ شَهِيرَة!',
    ),
    palette: { primary: '#FF9640', secondary: '#93B8FF', accent: '#5CC45A' },
    backgroundId: 'bg-desert',
    discoveries: [
      {
        picture: 'cloud', at: [0.1, 0.25],
        fact: text(
          'Fog is a cloud that lies on the ground. When you walk through fog, you walk through a cloud!',
          'Le brouillard est un nuage posé sur le sol. Quand tu marches dans le brouillard, tu marches dans un nuage !',
          'الضَّبَابُ غَيْمَةٌ نَزَلَتْ إِلَى الْأَرْض. حِينَ نَمْشِي فِي الضَّبَابِ، فَنَحْنُ نَمْشِي دَاخِلَ غَيْمَة!',
        ),
      },
      {
        picture: 'snake', at: [0.225, 0.75],
        fact: text(
          'When a snake grows, it slips out of its old skin in one piece, just as you pull off a sock.',
          'Quand un serpent grandit, il quitte sa vieille peau en un seul morceau, comme on enlève une chaussette.',
          'حِينَ يَكْبَرُ الثُّعْبَانُ، يَخْلَعُ جِلْدَهُ الْقَدِيمَ قِطْعَةً وَاحِدَةً، كَمَا نَخْلَعُ نَحْنُ جَوَارِبَنَا.',
        ),
      },
      {
        picture: 'camel', at: [0.36, 0.82],
        fact: text(
          'A camel can close its nose! That keeps the sand out when the wind blows.',
          "Le dromadaire peut fermer ses narines ! Ainsi, le sable n'y entre pas quand le vent souffle.",
          'يَسْتَطِيعُ الْجَمَلُ أَنْ يُغْلِقَ أَنْفَه! هٰكَذَا لَا يَدْخُلُهُ الرَّمْلُ حِينَ تَهُبُّ الرِّيح.',
        ),
      },
      {
        picture: 'pyramid', at: [0.58, 0.8],
        fact: text(
          'When the Great Pyramid in Egypt was new, it was smooth and white, and it shone in the sun.',
          "Quand la grande pyramide d'Égypte était neuve, elle était lisse et blanche, et elle brillait au soleil.",
          'حِينَ كَانَ الْهَرَمُ الْأَكْبَرُ فِي مِصْرَ جَدِيدًا، كَانَ أَمْلَسَ وَأَبْيَضَ يَلْمَعُ تَحْتَ الشَّمْس.',
        ),
      },
      {
        picture: 'seed', at: [0.715, 0.79],
        fact: text(
          'Seeds love to travel. Some fly with the wind, some swim, and some ride in the tummy of a bird!',
          "Les graines adorent voyager. Certaines volent avec le vent, d'autres nagent, et d'autres encore voyagent dans le ventre d'un oiseau !",
          'تُحِبُّ الْبُذُورُ السَّفَرَ: بَعْضُهَا يَطِيرُ مَعَ الرِّيحِ، وَبَعْضُهَا يَسْبَحُ، وَبَعْضُهَا يُسَافِرُ فِي بَطْنِ عُصْفُور!',
        ),
      },
    ],
  },
  {
    id: 'life-city',
    name: text('Life City', 'La ville de tous les jours', 'مَدِينَةُ الْحَيَاة'),
    tagline: text(
      'Learn what you need every day!',
      'Apprends ce qui est utile tous les jours !',
      'لِنَتَعَلَّمْ مَا يُفِيدُنَا كُلَّ يَوْم!',
    ),
    palette: { primary: '#93B8FF', secondary: '#FF6B6B', accent: '#FBBF24' },
    backgroundId: 'bg-city',
    discoveries: [
      {
        picture: 'bread', at: [0.28, 0.77],
        fact: text(
          'The oldest bread we know was found in Jordan. It is more than 14,000 years old!',
          'Le plus vieux pain connu a été trouvé en Jordanie. Il a plus de 14\u00A0000 ans !',
          'أَقْدَمُ خُبْزٍ نَعْرِفُهُ وُجِدَ فِي الْأُرْدُنِّ، وَعُمْرُهُ أَكْثَرُ مِنْ أَرْبَعَةَ عَشَرَ أَلْفَ سَنَة!',
        ),
      },
      {
        picture: 'cat', at: [0.135, 0.35],
        fact: text(
          "A cat's whiskers tell it whether it fits through a hole, even in the dark.",
          "Grâce à ses moustaches, le chat sent s'il peut passer par un trou, même dans le noir.",
          'بِشَوَارِبِهَا تَعْرِفُ الْقِطَّةُ هَلْ تَسْتَطِيعُ الْمُرُورَ مِنْ فُتْحَةٍ ضَيِّقَةٍ، حَتَّى فِي الظَّلَام.',
        ),
      },
      {
        picture: 'traffic-light', at: [0.84, 0.47],
        fact: text(
          'The first traffic light had no electricity. A policeman moved it by hand!',
          'Le tout premier feu de circulation marchait sans électricité. Un policier le changeait à la main !',
          'لَمْ تَكُنْ أَوَّلُ إِشَارَةٍ ضَوْئِيَّةٍ تَعْمَلُ بِالْكَهْرَبَاءِ، بَلْ كَانَ شُرْطِيٌّ يُحَرِّكُهَا بِيَدِه!',
        ),
      },
      {
        picture: 'dog', at: [0.715, 0.77],
        fact: text(
          'A guide dog leads people who cannot see. It stops at every kerb and watches out for cars!',
          "Un chien guide accompagne les personnes qui ne voient pas. Il s'arrête à chaque trottoir et fait attention aux voitures !",
          'يَقُودُ الْكَلْبُ الْمُرْشِدُ النَّاسَ الَّذِينَ لَا يَرَوْنَ، فَيَقِفُ عِنْدَ كُلِّ رَصِيفٍ وَيَنْتَبِهُ إِلَى السَّيَّارَات!',
        ),
      },
    ],
  },
  {
    id: 'robotics-factory',
    name: text('Robotics Factory', "L'usine à robots", 'مَصْنَعُ الرُّوبُوتَات'),
    tagline: text(
      'Discover what robots are made of!',
      'Découvre de quoi sont faits les robots !',
      'لِنَكْتَشِفْ مِمَّ تُصْنَعُ الرُّوبُوتَات!',
    ),
    palette: { primary: '#8593C4', secondary: '#FF9640', accent: '#14B8A6' },
    backgroundId: 'bg-factory',
    discoveries: [
      {
        picture: 'gear', at: [0.17, 0.31],
        fact: text(
          'When two gears touch side by side, they always turn in opposite directions.',
          'Quand deux roues dentées se touchent côte à côte, elles tournent toujours en sens contraire.',
          'حِينَ يَتَلَامَسُ مُسَنَّنَانِ جَنْبًا إِلَى جَنْبٍ، يَدُورُ كُلٌّ مِنْهُمَا عَكْسَ الْآخَرِ دَائِمًا.',
        ),
      },
      {
        picture: 'helicopter', at: [0.84, 0.24],
        fact: text(
          'A little helicopter travelled from Earth to Mars, and there it flew all by itself!',
          "Un petit hélicoptère a voyagé de la Terre jusqu'à Mars, et là-bas, il a volé tout seul !",
          'سَافَرَتْ مِرْوَحِيَّةٌ صَغِيرَةٌ مِنَ الْأَرْضِ إِلَى الْمِرِّيخِ، وَهُنَاكَ طَارَتْ وَحْدَهَا!',
        ),
      },
      {
        picture: 'robot', at: [0.42, 0.84],
        fact: text(
          'The word "robot" is about 100 years old. It comes from a Czech word for hard work.',
          "Le mot « robot » a environ 100 ans. Il vient d'un mot tchèque qui veut dire « travail pénible ».",
          'عُمْرُ كَلِمَةِ «رُوبُوت» نَحْوُ مِئَةِ سَنَةٍ، وَأَصْلُهَا كَلِمَةٌ تِشِيكِيَّةٌ مَعْنَاهَا الْعَمَلُ الشَّاقّ.',
        ),
      },
      {
        picture: 'lemon', at: [0.64, 0.84],
        fact: text(
          'With a lemon and two different metals you can make a small battery.',
          'Avec un citron et deux métaux différents, on peut fabriquer une petite pile.',
          'بِلَيْمُونَةٍ وَمَعْدِنَيْنِ مُخْتَلِفَيْنِ يُمْكِنُنَا أَنْ نَصْنَعَ بَطَّارِيَّةً صَغِيرَة.',
        ),
      },
    ],
  },
  {
    id: 'digital-heroes',
    name: text('Digital Heroes', 'Les héros du numérique', 'أَبْطَالُ الْعَالَمِ الرَّقْمِيّ'),
    tagline: text(
      'Stay safe online and protect your secrets!',
      'Navigue en sécurité et protège tes secrets !',
      'لِنَبْقَ آمِنِينَ عَلَى الْإِنْتَرْنِتِ وَنَحْمِ أَسْرَارَنَا!',
    ),
    palette: { primary: '#6938D9', secondary: '#F1F5FF', accent: '#FBBF24' },
    backgroundId: 'bg-cyber',
    discoveries: [
      {
        picture: 'envelope', at: [0.185, 0.42],
        fact: text(
          'The first e-mail did not travel far. The two computers stood side by side in the same room!',
          "Le premier e-mail n'est pas allé loin. Les deux ordinateurs étaient côte à côte, dans la même pièce !",
          'لَمْ تُسَافِرْ أَوَّلُ رِسَالَةٍ إِلِكْتُرُونِيَّةٍ بَعِيدًا، فَالْحَاسُوبَانِ كَانَا جَنْبًا إِلَى جَنْبٍ فِي الْغُرْفَةِ نَفْسِهَا!',
        ),
      },
      {
        picture: 'wifi', at: [0.82, 0.45],
        fact: text(
          'Wi-Fi travels on waves that nobody can see. They even go through walls!',
          'Le Wi-Fi voyage sur des ondes que personne ne voit. Elles traversent même les murs !',
          'يَنْتَقِلُ الْوَايْ فَايْ عَلَى مَوْجَاتٍ لَا يَرَاهَا أَحَدٌ، وَهِيَ تَعْبُرُ حَتَّى الْجُدْرَان!',
        ),
      },
      {
        picture: 'key', at: [0.3, 0.82],
        fact: text(
          'In ancient Egypt, a door key was made of wood, and it looked like a big toothbrush!',
          "Dans l'Égypte ancienne, la clé d'une porte était en bois, et elle ressemblait à une grande brosse à dents !",
          'فِي مِصْرَ الْقَدِيمَةِ كَانَ مِفْتَاحُ الْبَابِ مِنَ الْخَشَبِ، وَكَانَ يُشْبِهُ فُرْشَاةَ أَسْنَانٍ كَبِيرَة!',
        ),
      },
      {
        picture: 'password', at: [0.66, 0.82],
        fact: text(
          'A long password is a strong password. Three funny words in a row are easy to remember!',
          "Un mot de passe long est un mot de passe solide. Trois mots rigolos à la suite, c'est facile à retenir !",
          'كَلِمَةُ السِّرِّ الطَّوِيلَةُ قَوِيَّة. وَثَلَاثُ كَلِمَاتٍ مُضْحِكَةٍ مُتَتَالِيَةٍ يَسْهُلُ تَذَكُّرُهَا!',
        ),
      },
    ],
  },
  {
    id: 'game-garden',
    name: text('Game Garden', 'Le jardin des jeux', 'حَدِيقَةُ الْأَلْعَاب'),
    tagline: text(
      'Play against a friend, think ahead and aim well!',
      'Joue avec tes amis, réfléchis bien et vise juste !',
      'لِنَلْعَبْ مَعَ الْأَصْدِقَاءِ وَنُفَكِّرْ جَيِّدًا وَنُصَوِّبْ بِدِقَّة!',
    ),
    palette: { primary: '#6DB33F', secondary: '#C98A4B', accent: '#FF6B6B' },
    backgroundId: 'bg-games',
    discoveries: [
      {
        picture: 'horse', at: [0.91, 0.66],
        fact: text(
          'In chess, only the horse may jump over the other pieces!',
          'Aux échecs, seul le cheval a le droit de sauter par-dessus les autres pièces !',
          'فِي الشِّطْرَنْجِ، الْحِصَانُ وَحْدَهُ يَقْفِزُ فَوْقَ الْقِطَعِ الْأُخْرَى!',
        ),
      },
      {
        picture: 'elephant', at: [0.05, 0.86],
        fact: text(
          'One chess piece is a bishop in English, a fool in French, and an elephant in Arabic!',
          "Aux échecs, le fou s'appelle « évêque » en anglais et « éléphant » en arabe !",
          'فِي الشِّطْرَنْجِ قِطْعَةٌ اسْمُهَا الْفِيل. بِالْإِنْكِلِيزِيَّةِ اسْمُهَا الْأُسْقُفُ، وَبِالْفَرَنْسِيَّةِ اسْمُهَا الْمُهَرِّج!',
        ),
      },
      {
        picture: 'ball', at: [0.73, 0.79],
        fact: text(
          'The famous black and white football is made of thirty-two pieces: twelve black ones and twenty white ones!',
          'Le célèbre ballon de football noir et blanc a trente-deux morceaux : douze noirs et vingt blancs !',
          'كُرَةُ الْقَدَمِ السَّوْدَاءُ وَالْبَيْضَاءُ مَصْنُوعَةٌ مِنَ اثْنَتَيْنِ وَثَلَاثِينَ قِطْعَة: اثْنَتَا عَشْرَةَ سَوْدَاءُ وَعِشْرُونَ بَيْضَاء!',
        ),
      },
      {
        picture: 'sheep', at: [0.36, 0.8],
        fact: text(
          'Before there were lawnmowers, hungry sheep kept the grass of playing fields short!',
          "Avant les tondeuses, c'étaient des moutons affamés qui gardaient l'herbe des terrains de jeu bien courte !",
          'قَبْلَ اخْتِرَاعِ آلَةِ جَزِّ الْعُشْبِ، كَانَتِ الْخِرَافُ الْجَائِعَةُ تُبْقِي عُشْبَ الْمَلَاعِبِ قَصِيرًا!',
        ),
      },
    ],
  },
  {
    id: 'my-classroom',
    name: text('My Classroom', 'Ma classe', 'صَفِّي'),
    tagline: text(
      'Play the games made for your class!',
      'Joue aux jeux préparés pour ta classe !',
      'لِنَلْعَبْ أَلْعَابَ صَفِّنَا!',
    ),
    palette: { primary: '#FF6B6B', secondary: '#C98A4B', accent: '#5CC45A' },
    backgroundId: 'bg-classroom',
    // It shows the teacher's games in a list, so there is nowhere to hide anything.
    discoveries: [],
  },
];

export default worlds.map(
  ({ discoveries, ...world }, order): WorldSeed => ({
    ...world,
    order,
    music: world.id,
    // A profile remembers found discoveries in one list, so their ids carry the world.
    surprises: discoveries.map(({ picture, at: [x, y], fact }) => ({ id: `${world.id}-${picture}`, x, y, resourceId: picture, fact })),
  }),
);

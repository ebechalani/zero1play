// What children earn. Presents come often during the first hours and the distances grow from there;
// the last goals take weeks. They honour effort, improvement, perseverance, curiosity and mastery,
// never speed, luck, or being better than somebody else.
//
// The worlds alone are enough to reach every goal, in each language. Packs only make it quicker.
// The portal warns about a goal that nobody can reach, and its tests ask it about these here.
//
// A description says what the child did, and then something about the thing itself. It is made to
// be read aloud, so numbers are words. The Arabic says "we", which fits girls and boys alike.
import { text } from '../text.ts';
import type { RewardSeed } from './types.ts';

type Entry = Omit<RewardSeed, 'art' | 'order'>;

const FIRST_HOURS: Entry[] = [
  {
    id: 'wallpaper-sky', type: 'wallpaper', rule: { kind: 'welcome' },
    name: text('Morning sky', 'Ciel du matin', 'سَمَاءُ الصَّبَاح'),
    description: text(
      'Welcome! This bright sky is for the walls of your room.',
      'Bienvenue ! Ce beau ciel est pour les murs de ta chambre.',
      'أَهْلًا وَسَهْلًا! هٰذِهِ السَّمَاءُ الْجَمِيلَةُ لِجُدْرَانِ الْغُرْفَة.',
    ),
  },
  {
    id: 'rug', type: 'furniture', rule: { kind: 'welcome' },
    name: text('Cuddly rug', 'Tapis tout doux', 'السَّجَّادَةُ النَّاعِمَة'),
    description: text(
      'A present to welcome you. One soft rug, and a room begins to feel like home.',
      'Un cadeau de bienvenue. Un tapis tout doux, et la chambre devient un petit nid.',
      'هَدِيَّةُ تَرْحِيب. كُلُّ غُرْفَةٍ تُصْبِحُ أَدْفَأَ بِسَجَّادَةٍ نَاعِمَة.',
    ),
  },
  {
    id: 'badge-first-steps', type: 'badge', rule: { kind: 'activities', count: 1 },
    name: text('Off we go!', 'C’est parti !', 'اِنْطَلَقْنَا!'),
    description: text(
      'You finished your very first game. Every adventure begins with one step.',
      'Tu as terminé ton tout premier jeu. Toutes les aventures commencent par un pas.',
      'أَنْهَيْنَا أَوَّلَ لُعْبَة. كُلُّ مُغَامَرَةٍ تَبْدَأُ بِخُطْوَة.',
    ),
  },
  {
    id: 'bed', type: 'furniture', rule: { kind: 'stars', count: 3 },
    name: text('Dream bed', 'Lit de rêve', 'سَرِيرُ الْأَحْلَام'),
    description: text(
      'You collected three stars. A comfy bed is the best place for dreaming.',
      'Tu as récolté trois étoiles. Un bon lit, c’est l’endroit idéal pour rêver.',
      'جَمَعْنَا ثَلَاثَ نُجُوم. وَالسَّرِيرُ الْمُرِيحُ أَفْضَلُ مَكَانٍ لِلْأَحْلَام.',
    ),
  },
  {
    id: 'plant-cactus', type: 'plant', rule: { kind: 'perseverance', count: 1 },
    name: text('Brave little cactus', 'Petit cactus courageux', 'الصَّبَّارُ الصَّبُور'),
    description: text(
      'You finished a tricky game. A cactus does not give up either, even without rain.',
      'Tu as terminé un jeu difficile. Le cactus aussi tient bon, même sans pluie.',
      'أَكْمَلْنَا لُعْبَةً صَعْبَةً حَتَّى النِّهَايَة. وَالصَّبَّارُ أَيْضًا يَصْبِرُ عَلَى الْعَطَش.',
    ),
  },
  {
    id: 'lamp-moon', type: 'furniture', rule: { kind: 'stars', count: 6 },
    name: text('Moon lamp', 'Lampe lune', 'مِصْبَاحُ الْقَمَر'),
    description: text(
      'You collected six stars. Here is a little moon to keep them company.',
      'Tu as récolté six étoiles. Voici une petite lune pour leur tenir compagnie.',
      'جَمَعْنَا سِتَّ نُجُوم. وَهٰذَا قَمَرٌ صَغِيرٌ يُضِيءُ مَعَهَا.',
    ),
  },
  {
    id: 'glasses-round', type: 'accessory', rule: { kind: 'surprises', count: 3 },
    name: text('Look-closer glasses', 'Lunettes pour tout voir', 'نَظَّارَةُ الِاكْتِشَاف'),
    description: text(
      'You discovered three well-hidden things. Put these on, and look even closer.',
      'Tu as découvert trois choses bien cachées. Avec ces lunettes, aucun détail ne t’échappe.',
      'اِكْتَشَفْنَا ثَلَاثَةَ أَشْيَاءَ مَخْفِيَّة. بِهٰذِهِ النَّظَّارَةِ نَرَى حَتَّى أَصْغَرَ التَّفَاصِيل.',
    ),
  },
  {
    id: 'pet-fish-bowl', type: 'pet', rule: { kind: 'stars', count: 15 },
    name: text('Bubbles the fish', 'Bulle le poisson', 'السَّمَكَةُ فُقَّاعَة'),
    description: text(
      'You collected fifteen stars. Bubbles sleeps with open eyes, because she has no eyelids.',
      'Tu as récolté quinze étoiles. Bulle dort les yeux ouverts, car il n’a pas de paupières.',
      'جَمَعْنَا خَمْسَ عَشْرَةَ نَجْمَة. تَنَامُ فُقَّاعَةُ وَعَيْنَاهَا مَفْتُوحَتَانِ، لِأَنَّهَا بِلَا جُفُون.',
    ),
  },
  {
    id: 'plant-sunflower', type: 'plant', rule: { kind: 'improvement', count: 1 },
    name: text('Cheerful sunflower', 'Joyeux tournesol', 'دَوَّارُ الشَّمْسِ الْمَرِح'),
    description: text(
      'You did better than last time. A sunflower also grows a little every day.',
      'Tu as fait mieux que la dernière fois. Le tournesol aussi grandit un peu chaque jour.',
      'لَعِبْنَا أَفْضَلَ مِنَ الْمَرَّةِ السَّابِقَة. وَدَوَّارُ الشَّمْسِ أَيْضًا يَكْبُرُ قَلِيلًا كُلَّ يَوْم.',
    ),
  },
  {
    id: 'pet-cat', type: 'pet', rule: { kind: 'activities', count: 10 },
    name: text('Pixel the cat', 'Pixel le chat', 'الْقِطُّ بِكْسِل'),
    description: text(
      'You finished ten different games. Pixel sleeps for more than half the day, and plays for the rest.',
      'Tu as terminé dix jeux différents. Pixel dort plus de la moitié de la journée. Le reste du temps, il joue.',
      'أَنْهَيْنَا عَشْرَ أَلْعَابٍ مُخْتَلِفَة. يَنَامُ بِكْسِل أَكْثَرَ مِنْ نِصْفِ الْيَوْمِ، وَالْبَاقِي لِلْمَرَح.',
    ),
  },
  {
    id: 'badge-never-give-up', type: 'badge', rule: { kind: 'perseverance', count: 4 },
    name: text('Right to the end', 'Jusqu’au bout !', 'حَتَّى النِّهَايَة!'),
    description: text(
      'Four times a game was tricky, and four times you kept going.',
      'Quatre fois, un jeu était difficile. Quatre fois, tu as continué.',
      'أَرْبَعَ مَرَّاتٍ كَانَتِ اللُّعْبَةُ صَعْبَةً، وَأَرْبَعَ مَرَّاتٍ أَكْمَلْنَاهَا.',
    ),
  },
  {
    id: 'badge-explorer', type: 'badge', rule: { kind: 'worlds', count: 3 },
    name: text('Island hopper', 'D’île en île', 'مِنْ جَزِيرَةٍ إِلَى جَزِيرَة'),
    description: text(
      'You played in three worlds. On every island, something different is waiting.',
      'Tu as joué dans trois mondes. Sur chaque île, il y a autre chose à découvrir.',
      'لَعِبْنَا فِي ثَلَاثَةِ عَوَالِم. فِي كُلِّ جَزِيرَةٍ شَيْءٌ جَدِيد.',
    ),
  },
  {
    id: 'beanbag', type: 'furniture', rule: { kind: 'stars', count: 25 },
    name: text('Cosy beanbag', 'Pouf tout moelleux', 'الْمَقْعَدُ الْمُرِيح'),
    description: text(
      'You collected twenty-five stars. A beanbag takes the shape of whoever sits in it.',
      'Tu as récolté vingt-cinq étoiles. Un pouf prend la forme de la personne qui s’assoit dedans.',
      'جَمَعْنَا خَمْسًا وَعِشْرِينَ نَجْمَة. هٰذَا الْمَقْعَدُ يَأْخُذُ شَكْلَ مَنْ يَجْلِسُ عَلَيْه.',
    ),
  },
  {
    id: 'trophy-bronze', type: 'trophy', rule: { kind: 'stars', count: 35 },
    name: text('Bronze cup', 'Coupe de bronze', 'الْكَأْسُ الْبُرُونْزِيَّة'),
    description: text(
      'You collected thirty-five stars. Bronze is made of two metals: copper and tin.',
      'Tu as récolté trente-cinq étoiles. Le bronze est fait de deux métaux : le cuivre et l’étain.',
      'جَمَعْنَا خَمْسًا وَثَلَاثِينَ نَجْمَة. الْبُرُونْزُ خَلِيطٌ مِنْ مَعْدِنَيْنِ: النُّحَاسِ وَالْقَصْدِير.',
    ),
  },
  {
    id: 'badge-curious', type: 'badge', rule: { kind: 'surprises', count: 10 },
    name: text('Eureka!', 'Eurêka !', 'وَجَدْتُهَا!'),
    description: text(
      'You discovered ten well-hidden things. Eureka means: I have found it!',
      'Tu as découvert dix choses bien cachées. Eurêka veut dire : j’ai trouvé !',
      'اِكْتَشَفْنَا عَشَرَةَ أَشْيَاءَ مَخْفِيَّة. «وَجَدْتُهَا!» هٰكَذَا صَاحَ أَرْخَمِيدِسُ عِنْدَمَا عَرَفَ الْحَلّ.',
    ),
  },
];

/** Two from every world, one on the way and one for its big challenge, and Zero's thank-you. */
const WORLDS: Entry[] = [
  {
    id: 'desk', type: 'furniture', rule: { kind: 'mastery', worldId: 'computer-island' },
    name: text('Desk for big ideas', 'Bureau à idées', 'مَكْتَبُ الْأَفْكَار'),
    description: text(
      'You mastered the big challenge of Computer Island. There is room for a keyboard, a mouse and your ideas.',
      'Tu as réussi le grand défi de l’île aux ordinateurs. Il y a de la place pour un clavier, une souris et tes idées.',
      'نَجَحْنَا فِي التَّحَدِّي الْكَبِيرِ فِي جَزِيرَةِ الْحَاسُوب. هُنَا مَكَانٌ لِلَوْحَةِ الْمَفَاتِيحِ وَالْفَأْرَةِ وَالْأَفْكَار.',
    ),
  },
  {
    id: 'badge-counting', type: 'badge', rule: { kind: 'activities', count: 4, worldId: 'number-kingdom' },
    name: text('One, two, three!', 'Un, deux, trois !', 'وَاحِدٌ، اِثْنَانِ، ثَلَاثَة!'),
    description: text(
      'You finished four games in Number Kingdom. After every number, there is always another one.',
      'Tu as terminé quatre jeux au royaume des nombres. Après chaque nombre, il y en a toujours un autre.',
      'أَنْهَيْنَا أَرْبَعَ أَلْعَابٍ فِي مَمْلَكَةِ الْأَعْدَاد. وَبَعْدَ كُلِّ عَدَدٍ يَأْتِي عَدَدٌ آخَر.',
    ),
  },
  {
    id: 'hat-crown', type: 'accessory', rule: { kind: 'mastery', worldId: 'number-kingdom' },
    name: text('Crown of numbers', 'Couronne des nombres', 'تَاجُ الْأَعْدَاد'),
    description: text(
      'You mastered the big challenge of Number Kingdom. Even kings and queens start counting at one.',
      'Tu as réussi le grand défi du royaume des nombres. Même les rois et les reines comptent en commençant par un.',
      'نَجَحْنَا فِي التَّحَدِّي الْكَبِيرِ فِي مَمْلَكَةِ الْأَعْدَاد. حَتَّى الْمُلُوكُ يَبْدَؤُونَ الْعَدَّ مِنْ وَاحِد.',
    ),
  },
  {
    id: 'badge-words', type: 'badge', rule: { kind: 'activities', count: 4, worldId: 'letter-forest' },
    name: text('The magic of words', 'La magie des mots', 'سِحْرُ الْكَلِمَات'),
    description: text(
      'You finished four games in Letter Forest. A few letters are enough for thousands of words.',
      'Tu as terminé quatre jeux dans la forêt des lettres. Quelques lettres suffisent pour des milliers de mots.',
      'أَنْهَيْنَا أَرْبَعَ أَلْعَابٍ فِي غَابَةِ الْحُرُوف. حُرُوفٌ قَلِيلَةٌ تَكْفِي لِآلَافِ الْكَلِمَات.',
    ),
  },
  {
    id: 'pet-parrot', type: 'pet', rule: { kind: 'mastery', worldId: 'letter-forest' },
    name: text('Echo the parrot', 'Écho le perroquet', 'الْبَبَّغَاءُ صَدَى'),
    description: text(
      'You mastered the big challenge of Letter Forest. Echo loves new words and repeats them.',
      'Tu as réussi le grand défi de la forêt des lettres. Écho adore les mots nouveaux et les répète.',
      'نَجَحْنَا فِي التَّحَدِّي الْكَبِيرِ فِي غَابَةِ الْحُرُوف. صَدَى تُحِبُّ الْكَلِمَاتِ الْجَدِيدَةَ وَتُرَدِّدُهَا.',
    ),
  },
  {
    id: 'badge-logic', type: 'badge', rule: { kind: 'activities', count: 3, worldId: 'logic-lab' },
    name: text('Puzzle power', 'Méninges en marche', 'قُوَّةُ التَّفْكِير'),
    description: text(
      'You finished three games in Logic Lab. Look, think, try: that is the key to every puzzle.',
      'Tu as terminé trois jeux au labo de la logique. Observer, réfléchir, essayer : voilà la clé des énigmes.',
      'أَنْهَيْنَا ثَلَاثَ أَلْعَابٍ فِي مُخْتَبَرِ الْمَنْطِق. نَنْظُرُ وَنُفَكِّرُ وَنُجَرِّبُ: هٰكَذَا نَحُلُّ الْأَلْغَاز.',
    ),
  },
  {
    id: 'deco-clock', type: 'decoration', rule: { kind: 'mastery', worldId: 'logic-lab' },
    name: text('Tick-tock clock', 'Horloge tic-tac', 'سَاعَةُ تِكْ تَاكْ'),
    description: text(
      'You mastered the big challenge of Logic Lab. Tick, tock, tick, tock: that is a pattern you can hear.',
      'Tu as réussi le grand défi du labo de la logique. Tic, tac, tic, tac : voilà une suite que l’on entend.',
      'نَجَحْنَا فِي التَّحَدِّي الْكَبِيرِ فِي مُخْتَبَرِ الْمَنْطِق. تِكْ، تَاكْ، تِكْ، تَاكْ: هٰذَا نَمَطٌ نَسْمَعُه.',
    ),
  },
  {
    id: 'badge-coder', type: 'badge', rule: { kind: 'activities', count: 3, worldId: 'code-planet' },
    name: text('I speak robot', 'Je parle robot', 'أَتَكَلَّمُ لُغَةَ الرُّوبُوت'),
    description: text(
      'You finished three games on Code Planet. Robots do exactly what we tell them, step by step.',
      'Tu as terminé trois jeux sur la planète du code. Un robot fait exactement ce qu’on lui dit, pas à pas.',
      'أَنْهَيْنَا ثَلَاثَ أَلْعَابٍ عَلَى كَوْكَبِ الْبَرْمَجَة. الرُّوبُوتُ يُنَفِّذُ مَا نَقُولُهُ لَهُ تَمَامًا، خُطْوَةً خُطْوَة.',
    ),
  },
  {
    id: 'pet-robot-dog', type: 'pet', rule: { kind: 'mastery', worldId: 'code-planet' },
    name: text('Bolt the robot dog', 'Boulon le chien robot', 'الْكَلْبُ الْآلِيُّ بَرْق'),
    description: text(
      'You mastered the big challenge of Code Planet. Bolt sits, rolls and beeps on command.',
      'Tu as réussi le grand défi de la planète du code. Boulon s’assoit, roule et fait bip sur commande.',
      'نَجَحْنَا فِي التَّحَدِّي الْكَبِيرِ عَلَى كَوْكَبِ الْبَرْمَجَة. بَرْقٌ يَجْلِسُ وَيَدُورُ وَيُصَفِّرُ عِنْدَمَا نَطْلُبُ مِنْهُ ذٰلِك.',
    ),
  },
  {
    id: 'badge-scientist', type: 'badge', rule: { kind: 'activities', count: 3, worldId: 'science-valley' },
    name: text('Why? How?', 'Pourquoi ? Comment ?', 'لِمَاذَا؟ وَكَيْف؟'),
    description: text(
      'You finished three games in Science Valley. Every discovery begins with a question.',
      'Tu as terminé trois jeux dans la vallée des sciences. Chaque découverte commence par une question.',
      'أَنْهَيْنَا ثَلَاثَ أَلْعَابٍ فِي وَادِي الْعُلُوم. كُلُّ اكْتِشَافٍ يَبْدَأُ بِسُؤَال.',
    ),
  },
  {
    id: 'invention-weather-station', type: 'invention', rule: { kind: 'mastery', worldId: 'science-valley' },
    name: text('Weather watcher', 'Station météo', 'مَحَطَّةُ الطَّقْس'),
    description: text(
      'You mastered the big challenge of Science Valley. This station measures the wind, the rain and how warm it is.',
      'Tu as réussi le grand défi de la vallée des sciences. Cette station mesure le vent, la pluie et la température.',
      'نَجَحْنَا فِي التَّحَدِّي الْكَبِيرِ فِي وَادِي الْعُلُوم. هٰذِهِ الْمَحَطَّةُ تَقِيسُ الرِّيحَ وَالْمَطَرَ وَالْحَرَارَة.',
    ),
  },
  {
    id: 'badge-artist', type: 'badge', rule: { kind: 'activities', count: 3, worldId: 'creative-studio' },
    name: text('Splash of colour', 'Pluie de couleurs', 'رَشَّةُ أَلْوَان'),
    description: text(
      'You finished three games in Creative Studio. Red, blue and yellow can be mixed into many other colours.',
      'Tu as terminé trois jeux à l’atelier créatif. Avec du rouge, du bleu et du jaune, on obtient plein d’autres couleurs.',
      'أَنْهَيْنَا ثَلَاثَ أَلْعَابٍ فِي مَرْسَمِ الْإِبْدَاع. مِنَ الْأَحْمَرِ وَالْأَزْرَقِ وَالْأَصْفَرِ نَصْنَعُ أَلْوَانًا كَثِيرَة.',
    ),
  },
  {
    id: 'deco-painting', type: 'decoration', rule: { kind: 'mastery', worldId: 'creative-studio' },
    name: text('Fit for a museum', 'Digne d’un musée', 'لَوْحَةٌ لِلْمُتْحَف'),
    description: text(
      'You mastered the big challenge of Creative Studio. Every painting starts with an empty page.',
      'Tu as réussi le grand défi de l’atelier créatif. Tous les tableaux commencent par une feuille blanche.',
      'نَجَحْنَا فِي التَّحَدِّي الْكَبِيرِ فِي مَرْسَمِ الْإِبْدَاع. كُلُّ لَوْحَةٍ تَبْدَأُ بِوَرَقَةٍ بَيْضَاء.',
    ),
  },
  {
    id: 'badge-traveller', type: 'badge', rule: { kind: 'activities', count: 3, worldId: 'discovery-world' },
    name: text('Around the world', 'Tour du monde', 'جَوْلَةٌ حَوْلَ الْعَالَم'),
    description: text(
      'You finished three games in Discovery World. There are more than one hundred and ninety countries on Earth.',
      'Tu as terminé trois jeux dans le monde des découvertes. Il y a plus de cent quatre-vingt-dix pays sur la Terre.',
      'أَنْهَيْنَا ثَلَاثَ أَلْعَابٍ فِي عَالَمِ الِاكْتِشَاف. عَلَى الْأَرْضِ أَكْثَرُ مِنْ مِئَةٍ وَتِسْعِينَ بَلَدًا.',
    ),
  },
  {
    id: 'deco-globe', type: 'decoration', rule: { kind: 'mastery', worldId: 'discovery-world' },
    name: text('Spinning globe', 'Globe qui tourne', 'مُجَسَّمُ الْأَرْضِ الدَّوَّار'),
    description: text(
      'You mastered the big challenge of Discovery World. The real Earth needs a whole day to turn once.',
      'Tu as réussi le grand défi du monde des découvertes. La vraie Terre met un jour entier à faire un tour sur elle-même.',
      'نَجَحْنَا فِي التَّحَدِّي الْكَبِيرِ فِي عَالَمِ الِاكْتِشَاف. الْأَرْضُ الْحَقِيقِيَّةُ تَدُورُ حَوْلَ نَفْسِهَا مَرَّةً كُلَّ يَوْم.',
    ),
  },
  {
    id: 'badge-helper', type: 'badge', rule: { kind: 'activities', count: 3, worldId: 'life-city' },
    name: text('Helping hand', 'Coup de main', 'يَدُ الْمُسَاعَدَة'),
    description: text(
      'You finished three games in Life City. A helping hand makes two people happy.',
      'Tu as terminé trois jeux dans la ville de tous les jours. Un coup de main, et deux personnes sourient.',
      'أَنْهَيْنَا ثَلَاثَ أَلْعَابٍ فِي مَدِينَةِ الْحَيَاة. الْمُسَاعَدَةُ تُفْرِحُ اثْنَيْنِ: مَنْ يُعْطِي وَمَنْ يَأْخُذ.',
    ),
  },
  {
    id: 'pet-dog', type: 'pet', rule: { kind: 'mastery', worldId: 'life-city' },
    name: text('Biscuit the dog', 'Biscuit le chien', 'الْكَلْبُ بَسْكُوت'),
    description: text(
      'You mastered the big challenge of Life City. Biscuit likes walks, fresh water and good company.',
      'Tu as réussi le grand défi de la ville de tous les jours. Biscuit aime les promenades, l’eau fraîche et la bonne compagnie.',
      'نَجَحْنَا فِي التَّحَدِّي الْكَبِيرِ فِي مَدِينَةِ الْحَيَاة. بَسْكُوت يُحِبُّ النُّزْهَةَ وَالْمَاءَ الْبَارِدَ وَالْأَصْدِقَاء.',
    ),
  },
  {
    id: 'badge-engineer', type: 'badge', rule: { kind: 'activities', count: 3, worldId: 'robotics-factory' },
    name: text('Nuts and bolts', 'Vis et boulons', 'بَرَاغِيُّ وَمُسَنَّنَات'),
    description: text(
      'You finished three games in Robotics Factory. Even the biggest machine is made of small parts.',
      'Tu as terminé trois jeux dans l’usine à robots. Même la plus grande machine est faite de petites pièces.',
      'أَنْهَيْنَا ثَلَاثَ أَلْعَابٍ فِي مَصْنَعِ الرُّوبُوتَات. حَتَّى أَكْبَرُ الْآلَاتِ مَصْنُوعَةٌ مِنْ قِطَعٍ صَغِيرَة.',
    ),
  },
  {
    id: 'invention-robot-arm', type: 'invention', rule: { kind: 'mastery', worldId: 'robotics-factory' },
    name: text('Handy robot arm', 'Bras robotisé serviable', 'الذِّرَاعُ الْآلِيَّةُ النَّشِيطَة'),
    description: text(
      'You mastered the big challenge of Robotics Factory. This arm never gets tired of helping.',
      'Tu as réussi le grand défi de l’usine à robots. Ce bras aide sans jamais se fatiguer.',
      'نَجَحْنَا فِي التَّحَدِّي الْكَبِيرِ فِي مَصْنَعِ الرُّوبُوتَات. هٰذِهِ الذِّرَاعُ لَا تَتْعَبُ مِنَ الْمُسَاعَدَة.',
    ),
  },
  {
    id: 'badge-digital-hero', type: 'badge', rule: { kind: 'activities', count: 3, worldId: 'digital-heroes' },
    name: text('Shield of heroes', 'Bouclier des héros', 'دِرْعُ الْأَبْطَال'),
    description: text(
      'You finished three games with the Digital Heroes. Heroes think first, and then they click.',
      'Tu as terminé trois jeux avec les héros du numérique. Les héros réfléchissent d’abord, puis ils cliquent.',
      'أَنْهَيْنَا ثَلَاثَ أَلْعَابٍ مَعَ أَبْطَالِ الْعَالَمِ الرَّقْمِيّ. الْأَبْطَالُ يُفَكِّرُونَ أَوَّلًا، ثُمَّ يَنْقُرُون.',
    ),
  },
  {
    id: 'tent-play', type: 'furniture', rule: { kind: 'mastery', worldId: 'digital-heroes' },
    name: text('Secret tent', 'Tente secrète', 'الْخَيْمَةُ السِّرِّيَّة'),
    description: text(
      'You mastered the big challenge of the Digital Heroes. A secret tent has a password, and a good password stays a secret.',
      'Tu as réussi le grand défi des héros du numérique. Une tente secrète a un mot de passe, et un bon mot de passe reste secret.',
      'نَجَحْنَا فِي التَّحَدِّي الْكَبِيرِ مَعَ أَبْطَالِ الْعَالَمِ الرَّقْمِيّ. لِلْخَيْمَةِ السِّرِّيَّةِ كَلِمَةُ سِرٍّ، وَكَلِمَةُ السِّرِّ تَبْقَى سِرًّا.',
    ),
  },
  {
    id: 'badge-games', type: 'badge', rule: { kind: 'activities', count: 3, worldId: 'game-garden' },
    name: text('Your turn!', 'À toi de jouer !', 'حَانَ دَوْرُنَا!'),
    description: text(
      'You finished three games in Game Garden. Whoever wins, the best part is playing together.',
      'Tu as terminé trois jeux au jardin des jeux. Qu’on gagne ou qu’on perde, le mieux, c’est de jouer ensemble.',
      'أَنْهَيْنَا ثَلَاثَ أَلْعَابٍ فِي حَدِيقَةِ الْأَلْعَاب. الْأَجْمَلُ مِنَ الْفَوْزِ أَنْ نَلْعَبَ مَعًا.',
    ),
  },
  {
    id: 'table-games', type: 'furniture', rule: { kind: 'mastery', worldId: 'game-garden' },
    name: text('Table for two players', 'Table pour deux joueurs', 'طَاوِلَةُ الْأَلْعَاب'),
    description: text(
      'You mastered the big challenge of Game Garden. A chess board has sixty-four squares, half of them light and half of them dark.',
      'Tu as réussi le grand défi du jardin des jeux. Un échiquier a soixante-quatre cases : une moitié claire, une moitié foncée.',
      'نَجَحْنَا فِي التَّحَدِّي الْكَبِيرِ فِي حَدِيقَةِ الْأَلْعَاب. فِي رُقْعَةِ الشِّطْرَنْجِ أَرْبَعَةٌ وَسِتُّونَ مُرَبَّعًا، نِصْفُهَا فَاتِحٌ وَنِصْفُهَا غَامِق.',
    ),
  },
  {
    id: 'deco-rocket', type: 'decoration', rule: { kind: 'mission', missionId: 'repair-the-spaceship' },
    name: text('Zero’s little rocket', 'La petite fusée de Zéro', 'صَارُوخُ زِيرُو الصَّغِير'),
    description: text(
      'You helped Zero repair his rocket and fly home. This little one is his thank-you.',
      'Tu as aidé Zéro à réparer sa fusée et à rentrer à la maison. Cette petite fusée est sa façon de dire merci.',
      'سَاعَدْنَا زِيرُو عَلَى إِصْلَاحِ صَارُوخِهِ وَالْعَوْدَةِ إِلَى الْبَيْت. وَهٰذَا الصَّارُوخُ الصَّغِيرُ هَدِيَّةُ شُكْرٍ مِنْه.',
    ),
  },
];

const LONG_WAY: Entry[] = [
  {
    id: 'wallpaper-forest', type: 'wallpaper', rule: { kind: 'activities', count: 20 },
    name: text('Whispering forest', 'Forêt qui murmure', 'الْغَابَةُ الْهَامِسَة'),
    description: text(
      'You finished twenty different games. Every tree in a forest was once a tiny seed.',
      'Tu as terminé vingt jeux différents. Chaque arbre de la forêt a été un jour une toute petite graine.',
      'أَنْهَيْنَا عِشْرِينَ لُعْبَةً مُخْتَلِفَة. كُلُّ شَجَرَةٍ فِي الْغَابَةِ كَانَتْ يَوْمًا بَذْرَةً صَغِيرَة.',
    ),
  },
  {
    id: 'deco-music-box', type: 'decoration', rule: { kind: 'activities', count: 5, engineId: 'memory' },
    name: text('Dancing music box', 'Boîte à musique', 'عُلْبَةُ الْمُوسِيقَى'),
    description: text(
      'You finished five memory games. The music box remembers its song with little pins.',
      'Tu as terminé cinq jeux de mémoire. La boîte à musique retient sa chanson grâce à de petites pointes.',
      'أَنْهَيْنَا خَمْسَ أَلْعَابِ ذَاكِرَة. عُلْبَةُ الْمُوسِيقَى تَحْفَظُ لَحْنَهَا بِدَبَابِيسَ صَغِيرَة.',
    ),
  },
  {
    id: 'wallpaper-stars', type: 'wallpaper', rule: { kind: 'stars', count: 60 },
    name: text('Sky full of stars', 'Ciel plein d’étoiles', 'سَمَاءٌ مَلِيئَةٌ بِالنُّجُوم'),
    description: text(
      'You collected sixty stars. Now they shine on your walls, too.',
      'Tu as récolté soixante étoiles. Maintenant, elles brillent aussi sur tes murs.',
      'جَمَعْنَا سِتِّينَ نَجْمَة. وَالْآنَ تَلْمَعُ النُّجُومُ عَلَى الْجُدْرَانِ أَيْضًا.',
    ),
  },
  {
    id: 'pet-turtle', type: 'pet', rule: { kind: 'perseverance', count: 10 },
    name: text('Patience the turtle', 'Patience la tortue', 'السُّلَحْفَاةُ سَلْحُوفَة'),
    description: text(
      'Ten times, you finished a tricky game. Patience walks slowly, and she gets there.',
      'Dix fois, tu as terminé un jeu difficile. Patience marche lentement, et elle arrive au but.',
      'أَكْمَلْنَا عَشْرَ أَلْعَابٍ صَعْبَة. سَلْحُوفَةُ تَمْشِي بِبُطْءٍ، وَتَصِلُ فِي النِّهَايَة.',
    ),
  },
  {
    id: 'deco-bunting', type: 'decoration', rule: { kind: 'activities', count: 30 },
    name: text('Party flags', 'Guirlande de fanions', 'أَعْلَامُ الْحَفْلَة'),
    description: text(
      'You finished thirty different games. That calls for a party!',
      'Tu as terminé trente jeux différents. Ça se fête !',
      'أَنْهَيْنَا ثَلَاثِينَ لُعْبَةً مُخْتَلِفَة. هَيَّا نَحْتَفِلْ!',
    ),
  },
  {
    id: 'headphones-star', type: 'accessory', rule: { kind: 'activities', count: 6, engineId: 'listen-select' },
    name: text('Star headphones', 'Casque audio étoilé', 'سَمَّاعَةُ النُّجُوم'),
    description: text(
      'You finished six listening games. Inside, there is a tiny loudspeaker for each ear.',
      'Tu as terminé six jeux d’écoute. À l’intérieur, il y a un petit haut-parleur pour chaque oreille.',
      'أَنْهَيْنَا سِتَّ أَلْعَابِ اسْتِمَاع. فِي السَّمَّاعَةِ مُكَبِّرُ صَوْتٍ صَغِيرٌ لِكُلِّ أُذُن.',
    ),
  },
  {
    id: 'deco-lights', type: 'decoration', rule: { kind: 'stars', count: 80 },
    name: text('Coloured lights', 'Guirlande lumineuse', 'مَصَابِيحُ مُلَوَّنَة'),
    description: text(
      'You collected eighty stars. These lights shine like them, in every colour.',
      'Tu as récolté quatre-vingts étoiles. Ces lumières brillent comme elles, de toutes les couleurs.',
      'جَمَعْنَا ثَمَانِينَ نَجْمَة. وَهٰذِهِ الْمَصَابِيحُ تَلْمَعُ مِثْلَهَا بِكُلِّ الْأَلْوَان.',
    ),
  },
  {
    id: 'trophy-silver', type: 'trophy', rule: { kind: 'stars', count: 100 },
    name: text('Silver cup', 'Coupe d’argent', 'الْكَأْسُ الْفِضِّيَّة'),
    description: text(
      'You collected one hundred stars. No other metal reflects light as well as silver.',
      'Tu as récolté cent étoiles. Aucun métal ne renvoie mieux la lumière que l’argent.',
      'جَمَعْنَا مِئَةَ نَجْمَة. لَا مَعْدِنَ يَعْكِسُ الضَّوْءَ مِثْلَ الْفِضَّة.',
    ),
  },
  {
    id: 'hat-wizard', type: 'accessory', rule: { kind: 'mastery', count: 5 },
    name: text('Wizard’s hat', 'Chapeau magique', 'قُبَّعَةُ السِّحْر'),
    description: text(
      'You mastered five big challenges. It looks like magic, but it was practice.',
      'Tu as réussi cinq grands défis. On dirait de la magie, mais c’est de l’entraînement.',
      'نَجَحْنَا فِي خَمْسَةِ تَحَدِّيَاتٍ كَبِيرَة. يَبْدُو ذٰلِكَ كَالسِّحْرِ، لٰكِنَّهُ ثَمَرَةُ التَّمْرِين.',
    ),
  },
  {
    id: 'hat-explorer', type: 'accessory', rule: { kind: 'worlds', count: 6 },
    name: text('Explorer’s hat', 'Chapeau d’aventure', 'قُبَّعَةُ الْمُغَامَرَة'),
    description: text(
      'You played in six worlds. The wide brim keeps the sun out of your eyes.',
      'Tu as joué dans six mondes. Le large bord du chapeau protège les yeux du soleil.',
      'لَعِبْنَا فِي سِتَّةِ عَوَالِم. الْقُبَّعَةُ الْعَرِيضَةُ تَحْمِي الْعَيْنَيْنِ مِنَ الشَّمْس.',
    ),
  },
  {
    id: 'plant-monstera', type: 'plant', rule: { kind: 'surprises', count: 20 },
    name: text('Jungle plant', 'Plante de la jungle', 'نَبْتَةُ الْأَدْغَال'),
    description: text(
      'You discovered twenty well-hidden things. Look closely: the leaves of this plant have windows.',
      'Tu as découvert vingt choses bien cachées. Regarde de près : les feuilles de cette plante ont des fenêtres.',
      'اِكْتَشَفْنَا عِشْرِينَ شَيْئًا مَخْفِيًّا. فِي أَوْرَاقِ هٰذِهِ النَّبْتَةِ فُتُحَاتٌ مِثْلُ النَّوَافِذ.',
    ),
  },
  {
    id: 'sofa', type: 'furniture', rule: { kind: 'worlds', count: 8 },
    name: text('Traveller’s sofa', 'Canapé du grand voyage', 'أَرِيكَةُ الرَّاحَة'),
    description: text(
      'You played in eight worlds. After a long journey, it feels good to sit down together.',
      'Tu as joué dans huit mondes. Après un long voyage, ça fait du bien de s’asseoir ensemble.',
      'لَعِبْنَا فِي ثَمَانِيَةِ عَوَالِم. بَعْدَ رِحْلَةٍ طَوِيلَةٍ، مَا أَجْمَلَ أَنْ نَجْلِسَ مَعًا!',
    ),
  },
  {
    id: 'wallpaper-candy', type: 'wallpaper', rule: { kind: 'activities', count: 50 },
    name: text('Sweet walls', 'Murs en bonbons', 'جُدْرَانٌ مِنْ حَلْوَى'),
    description: text(
      'You finished fifty different games. These walls look delicious, but they taste of paper.',
      'Tu as terminé cinquante jeux différents. Ces murs ont l’air délicieux, mais ils ont un goût de papier.',
      'أَنْهَيْنَا خَمْسِينَ لُعْبَةً مُخْتَلِفَة. تَبْدُو الْجُدْرَانُ لَذِيذَةً، لٰكِنَّ طَعْمَهَا طَعْمُ الْوَرَق!',
    ),
  },
  {
    id: 'badge-growing', type: 'badge', rule: { kind: 'improvement', count: 3 },
    name: text('Better and better', 'De mieux en mieux', 'أَفْضَلُ فَأَفْضَل'),
    description: text(
      'Three times, you did better than the time before. Small steps take us far.',
      'Trois fois, tu as fait mieux que la fois d’avant. Les petits pas mènent loin.',
      'لَعِبْنَا أَفْضَلَ مِنْ قَبْلُ ثَلَاثَ مَرَّات. الْخُطُوَاتُ الصَّغِيرَةُ تُوصِلُنَا بَعِيدًا.',
    ),
  },
  {
    id: 'bookshelf', type: 'furniture', rule: { kind: 'activities', count: 5, engineId: 'match-words' },
    name: text('Story shelf', 'Étagère à histoires', 'رَفُّ الْحِكَايَات'),
    description: text(
      'You finished five games with words. There is plenty of room here for new stories.',
      'Tu as terminé cinq jeux avec des mots. Il y a ici plein de place pour de nouvelles histoires.',
      'أَنْهَيْنَا خَمْسَ أَلْعَابٍ مَعَ الْكَلِمَات. وَعَلَى الرَّفِّ مَكَانٌ لِحِكَايَاتٍ جَدِيدَة.',
    ),
  },
  {
    id: 'scarf-rainbow', type: 'accessory', rule: { kind: 'perseverance', count: 20 },
    name: text('Rainbow scarf', 'Écharpe arc-en-ciel', 'وِشَاحُ قَوْسِ قُزَح'),
    description: text(
      'Twenty times, you finished a tricky game. A rainbow needs both: rain and sunshine.',
      'Vingt fois, tu as terminé un jeu difficile. Un arc-en-ciel a besoin des deux : la pluie et le soleil.',
      'أَكْمَلْنَا عِشْرِينَ لُعْبَةً صَعْبَة. وَقَوْسُ قُزَحَ يَحْتَاجُ إِلَى الْمَطَرِ وَالشَّمْسِ مَعًا.',
    ),
  },
  {
    id: 'hat-astronaut', type: 'accessory', rule: { kind: 'stars', count: 140 },
    name: text('Space helmet', 'Casque spatial', 'خُوذَةُ الْفَضَاء'),
    description: text(
      'You collected one hundred and forty stars. There is no air in space, so astronauts take some with them.',
      'Tu as récolté cent quarante étoiles. Dans l’espace, il n’y a pas d’air : les astronautes en emportent avec eux.',
      'جَمَعْنَا مِئَةً وَأَرْبَعِينَ نَجْمَة. لَا هَوَاءَ فِي الْفَضَاءِ، لِذٰلِكَ يَحْمِلُهُ رُوَّادُ الْفَضَاءِ مَعَهُمْ.',
    ),
  },
  {
    id: 'wallpaper-sea', type: 'wallpaper', rule: { kind: 'worlds', count: 10 },
    name: text('The big blue', 'La grande bleue', 'الْبَحْرُ الْكَبِير'),
    description: text(
      'You played in ten worlds. The sea lies between all the islands and joins them together.',
      'Tu as joué dans dix mondes. La mer passe entre toutes les îles et les relie.',
      'لَعِبْنَا فِي عَشَرَةِ عَوَالِم. وَالْبَحْرُ يَصِلُ بَيْنَ كُلِّ الْجُزُر.',
    ),
  },
  {
    id: 'trophy-gold', type: 'trophy', rule: { kind: 'stars', count: 180 },
    name: text('Golden cup', 'Coupe d’or', 'الْكَأْسُ الذَّهَبِيَّة'),
    description: text(
      'You collected one hundred and eighty stars. Gold never rusts, so it keeps its shine.',
      'Tu as récolté cent quatre-vingts étoiles. L’or ne rouille jamais : il garde tout son éclat.',
      'جَمَعْنَا مِئَةً وَثَمَانِينَ نَجْمَة. الذَّهَبُ لَا يَصْدَأُ، لِذٰلِكَ يَبْقَى لَامِعًا.',
    ),
  },
  {
    id: 'deco-telescope', type: 'decoration', rule: { kind: 'surprises', count: 35 },
    name: text('Stargazer', 'La tête dans les étoiles', 'رَاصِدُ النُّجُوم'),
    description: text(
      'You discovered thirty-five well-hidden things. With a telescope you can even see the mountains on the Moon.',
      'Tu as découvert trente-cinq choses bien cachées. Avec un télescope, on voit même les montagnes de la Lune.',
      'اِكْتَشَفْنَا خَمْسَةً وَثَلَاثِينَ شَيْئًا مَخْفِيًّا. بِالتِّلِسْكُوبِ نَرَى حَتَّى جِبَالَ الْقَمَر.',
    ),
  },
  {
    id: 'trophy-worlds', type: 'trophy', rule: { kind: 'mastery', count: 12 },
    name: text('Cup of all the worlds', 'Coupe de tous les mondes', 'كَأْسُ كُلِّ الْعَوَالِم'),
    description: text(
      'You mastered twelve big challenges. There is no other cup like this one.',
      'Tu as réussi douze grands défis. Il n’existe aucune autre coupe comme celle-ci.',
      'نَجَحْنَا فِي اثْنَيْ عَشَرَ تَحَدِّيًا كَبِيرًا. لَيْسَ لِهٰذِهِ الْكَأْسِ مَثِيل.',
    ),
  },
  {
    id: 'tree-bonsai', type: 'plant', rule: { kind: 'improvement', count: 12 },
    name: text('Tiny old tree', 'Petit arbre centenaire', 'الشَّجَرَةُ الصَّغِيرَة'),
    description: text(
      'Twelve times, you did better than the time before. A bonsai grows slowly, and it can live for hundreds of years.',
      'Douze fois, tu as fait mieux que la fois d’avant. Un bonsaï pousse lentement, et il peut vivre des centaines d’années.',
      'لَعِبْنَا أَفْضَلَ مِنْ قَبْلُ اثْنَتَيْ عَشْرَةَ مَرَّة. شَجَرَةُ الْبُونْسَايِ تَنْمُو بِبُطْءٍ، وَقَدْ تَعِيشُ مِئَاتِ السِّنِين.',
    ),
  },
  {
    id: 'swing', type: 'furniture', rule: { kind: 'improvement', count: 7 },
    name: text('Higher and higher', 'Toujours plus haut', 'أَعْلَى فَأَعْلَى'),
    description: text(
      'Seven times, you did better than the time before. On a swing, too, every push takes you a little higher.',
      'Sept fois, tu as fait mieux que la fois d’avant. Sur une balançoire aussi, chaque élan nous emmène un peu plus haut.',
      'لَعِبْنَا أَفْضَلَ مِنْ قَبْلُ سَبْعَ مَرَّات. وَالْأُرْجُوحَةُ أَيْضًا تَعْلُو أَكْثَرَ مَعَ كُلِّ دَفْعَة.',
    ),
  },
  {
    id: 'invention-bubble-machine', type: 'invention', rule: { kind: 'improvement', count: 20 },
    name: text('Bubble machine', 'Machine à bulles', 'آلَةُ الْفُقَّاعَات'),
    description: text(
      'Twenty times, you did better than the time before. That is how inventions are made: try, improve, try again.',
      'Vingt fois, tu as fait mieux que la fois d’avant. C’est ainsi que l’on invente : essayer, améliorer, recommencer.',
      'لَعِبْنَا أَفْضَلَ مِنْ قَبْلُ عِشْرِينَ مَرَّة. هٰكَذَا تُولَدُ الِاخْتِرَاعَاتُ: نُجَرِّبُ وَنُحَسِّنُ وَنُجَرِّبُ مِنْ جَدِيد.',
    ),
  },
  {
    id: 'invention-gear-lamp', type: 'invention', rule: { kind: 'perseverance', count: 40 },
    name: text('Clockwork lamp', 'Lampe à engrenages', 'مِصْبَاحُ الْمُسَنَّنَات'),
    description: text(
      'Forty times, you finished a tricky game. The first light bulbs took a great many tries, too.',
      'Quarante fois, tu as terminé un jeu difficile. Les premières ampoules aussi ont demandé beaucoup d’essais.',
      'أَكْمَلْنَا أَرْبَعِينَ لُعْبَةً صَعْبَة. وَالْمِصْبَاحُ الْكَهْرَبَائِيُّ الْأَوَّلُ احْتَاجَ أَيْضًا إِلَى مُحَاوَلَاتٍ كَثِيرَة.',
    ),
  },
];

/** A reward is called like its drawing. Rooms and portraits find what was earned by that name. */
export default [...FIRST_HOURS, ...WORLDS, ...LONG_WAY].map((reward, order): RewardSeed => ({ ...reward, art: reward.id, order }));

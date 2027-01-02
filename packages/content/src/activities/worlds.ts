// The adventures of the worlds. The last one of each world is its challenge.
import { WORLD_IDS, type WorldId } from '@zero1/core';
import templates from '../catalog/templates.ts';
import { GAMES } from './games/index.ts';
import { isNewest } from './newest.ts';
import { ARABIC_ALPHABET, LATIN_ALPHABET, range, text, type ActivitySeed } from './seed.ts';

const PAINTS = ['red', 'blue', 'yellow', 'green', 'orange', 'purple'].map((color) => `paint-${color}`);
const SAFETY = ['shield', 'padlock', 'password', 'envelope', 'wifi', 'warning-sign', 'id-card', 'key'];

type WorldSeeds = Partial<Record<WorldId, Omit<ActivitySeed, 'world'>[]>>;

const WORLDS: WorldSeeds = {
  'computer-island': [
    {
      id: 'meet-the-computer', template: 'listen-pick', ages: [3, 7], skills: ['computer-parts', 'listening-vocabulary'],
      title: text('Meet the computer', "Découvre l'ordinateur", 'لِنَتَعَرَّفْ إِلَى الْحَاسُوب'),
      resources: ['computer', 'mouse', 'keyboard', 'printer', 'headphones', 'speaker'],
    },
    {
      id: 'computer-shadows', template: 'match-shadows', ages: [3, 7], skills: ['computer-parts', 'mouse-drag'],
      title: text('Shadows on the desk', 'Ombres sur le bureau', 'ظِلَالٌ عَلَى الْمَكْتَب'),
      resources: ['computer', 'mouse', 'keyboard', 'camera', 'phone', 'speaker', 'laptop', 'printer'],
    },
    {
      id: 'device-pairs', template: 'memory-pictures', ages: [4, 8], skills: ['computer-parts', 'visual-memory'],
      title: text('Device pairs', "Paires d'appareils", 'ذَاكِرَةُ الْأَجْهِزَة'),
      resources: ['computer', 'laptop', 'tablet', 'mouse', 'keyboard', 'printer', 'headphones', 'camera', 'phone'],
    },
    {
      id: 'listen-to-the-machines', template: 'sounds-pick', ages: [4, 8], skills: ['sounds-around-us', 'computer-parts'],
      title: text('Listen to the machines', 'Écoute les machines', 'لِنَسْتَمِعْ إِلَى الْآلَات'),
      resources: ['keyboard', 'camera', 'phone', 'clock', 'robot'],
    },
    {
      id: 'device-words', template: 'picture-to-word', ages: [5, 9], skills: ['computer-parts', 'reading-words'],
      title: text('What is it called?', "Comment ça s'appelle ?", 'مَا اسْمُه؟'),
      resources: ['computer', 'mouse', 'keyboard', 'printer', 'tablet', 'phone', 'camera', 'speaker'],
    },
    {
      id: 'in-or-out', template: 'two-groups', ages: [6, 10], level: 2, mastery: true, skills: ['input-output', 'sort-by-attribute'],
      title: text('In or out?', 'Entrée ou sortie ?', 'إِدْخَالٌ أَمْ إِخْرَاج؟'), preset: { attributeId: 'io', levels: { 1: { count: 3 }, 2: { count: 4, rounds: 3 }, 3: { count: 5, rounds: 3 } } },
      resources: ['keyboard', 'mouse', 'camera', 'printer', 'speaker', 'headphones'],
    },
  ],
  'number-kingdom': [
    {
      id: 'count-the-fruit', template: 'count-objects', ages: [3, 6], skills: ['count-to-5'],
      title: text('Count the fruit', 'Compte les fruits', 'لِنَعُدَّ الْفَوَاكِه'),
      resources: ['apple', 'strawberry', 'lemon', 'pear', 'orange'],
    },
    {
      id: 'collect-the-eggs', template: 'count-tap', ages: [3, 6], skills: ['count-to-5', 'number-recognition'],
      title: text('Collect the eggs', 'Ramasse les œufs', 'لِنَجْمَعِ الْبَيْض'), resources: ['egg'], background: 'bg-farm',
    },
    {
      id: 'the-number-i-hear', template: 'listen-pick', ages: [4, 7], skills: ['number-recognition'],
      title: text('The number I hear', "Le nombre que j'entends", 'الْعَدَدُ الَّذِي أَسْمَعُه'), resources: range('number-', 1, 10),
    },
    {
      id: 'number-pairs', template: 'memory-pictures', ages: [4, 8], skills: ['number-recognition', 'visual-memory'],
      title: text('Number pairs', 'Paires de nombres', 'ذَاكِرَةُ الْأَعْدَاد'), resources: range('number-', 1, 9),
    },
    {
      id: 'count-the-stars', template: 'count-objects', ages: [4, 8], level: 2, skills: ['count-to-10'],
      title: text('Count in the night sky', 'Compte dans le ciel étoilé', 'لِنَعُدَّ فِي سَمَاءِ اللَّيْل'), resources: ['star', 'moon', 'planet', 'rocket'], background: 'bg-space',
    },
    {
      id: 'how-many-altogether', template: 'first-additions', ages: [5, 9], skills: ['addition-to-10'],
      title: text('How many altogether?', 'Combien en tout ?', 'كَمِ الْمَجْمُوع؟'), resources: ['apple', 'cherry', 'cookie', 'strawberry'],
    },
    {
      id: 'some-fly-away', template: 'first-subtractions', ages: [6, 10], level: 2, mastery: true, skills: ['subtraction-to-10'],
      title: text('Some fly away', "Ça s'envole !", 'بَعْضُهَا يَطِير'), resources: ['balloon', 'butterfly', 'ladybug', 'bee'],
    },
  ],
  'letter-forest': [
    {
      id: 'who-is-in-the-forest', template: 'listen-pick', ages: [3, 7], skills: ['listening-vocabulary'],
      title: text('Who is in the forest?', 'Qui est dans la forêt ?', 'مَنْ فِي الْغَابَة؟'), resources: ['bear', 'fox', 'owl', 'snail', 'frog', 'butterfly', 'snake'],
    },
    // The whole alphabet, in three steps. In Arabic, letters that look alike stay together.
    {
      id: 'letters-i-hear', template: 'listen-pick', ages: [4, 7], languages: ['en', 'fr'], skills: ['letter-recognition'],
      title: text('Letters A to H', 'Les lettres de A à H', 'الْحُرُوفُ اللَّاتِينِيَّةُ مِنْ A إِلَى H'), resources: LATIN_ALPHABET.slice(0, 8),
    },
    {
      id: 'letters-i-to-q', template: 'listen-pick', ages: [4, 7], languages: ['en', 'fr'], skills: ['letter-recognition'],
      title: text('Letters I to Q', 'Les lettres de I à Q', 'الْحُرُوفُ اللَّاتِينِيَّةُ مِنْ I إِلَى Q'), resources: LATIN_ALPHABET.slice(8, 17),
    },
    {
      id: 'letters-r-to-z', template: 'listen-pick', ages: [4, 7], languages: ['en', 'fr'], skills: ['letter-recognition'],
      title: text('Letters R to Z', 'Les lettres de R à Z', 'الْحُرُوفُ اللَّاتِينِيَّةُ مِنْ R إِلَى Z'), resources: LATIN_ALPHABET.slice(17),
    },
    {
      id: 'arabic-letters-i-hear', template: 'listen-pick', ages: [4, 7], languages: ['ar'], skills: ['letter-recognition'],
      title: text('Arabic letters: alif to dhaal', "Lettres arabes : d'alif à dhal", 'الْحُرُوفُ مِنَ الْأَلِفِ إِلَى الذَّال'), resources: ARABIC_ALPHABET.slice(0, 9),
    },
    {
      id: 'arabic-letters-ra-to-zah', template: 'listen-pick', ages: [4, 7], languages: ['ar'], skills: ['letter-recognition'],
      title: text('Arabic letters: raa to zaah', 'Lettres arabes : de ra à zah', 'الْحُرُوفُ مِنَ الرَّاءِ إِلَى الظَّاء'), resources: ARABIC_ALPHABET.slice(9, 17),
    },
    {
      id: 'arabic-letters-ayn-to-ya', template: 'listen-pick', ages: [4, 7], languages: ['ar'], skills: ['letter-recognition'],
      title: text('Arabic letters: ayn to yaa', 'Lettres arabes : de ayn à ya', 'الْحُرُوفُ مِنَ الْعَيْنِ إِلَى الْيَاء'), resources: ARABIC_ALPHABET.slice(17),
    },
    {
      id: 'letter-pairs', template: 'memory-pictures', ages: [4, 8], languages: ['en', 'fr'], skills: ['letter-recognition', 'visual-memory'],
      title: text('Letter pairs', 'Paires de lettres', 'ذَاكِرَةُ الْحُرُوفِ اللَّاتِينِيَّة'), resources: LATIN_ALPHABET,
    },
    {
      id: 'arabic-letter-pairs', template: 'memory-pictures', ages: [4, 8], languages: ['ar'], skills: ['letter-recognition', 'visual-memory'],
      title: text('Arabic letter pairs', 'Paires de lettres arabes', 'ذَاكِرَةُ الْحُرُوف'), resources: ARABIC_ALPHABET,
    },
    {
      id: 'my-first-words', template: 'picture-to-word', ages: [5, 8], skills: ['reading-words'],
      title: text('My first words', 'Mes premiers mots', 'كَلِمَاتِي الْأُولَى'), resources: ['sun', 'moon', 'house', 'ball', 'cat', 'tree', 'book', 'car'],
    },
    {
      id: 'which-animal-is-it', template: 'word-to-picture', ages: [5, 9], skills: ['reading-words'],
      title: text('Which animal is it?', 'Quel animal est-ce ?', 'أَيُّ حَيَوَانٍ هٰذَا؟'), resources: ['cat', 'dog', 'cow', 'horse', 'rabbit', 'duck', 'fish', 'lion'],
    },
    {
      id: 'join-the-words', template: 'connect-words', ages: [5, 9], level: 2, skills: ['reading-words'],
      title: text('Join the words', 'Relie les mots', 'لِنَصِلِ الْكَلِمَات'), resources: ['apple', 'banana', 'orange', 'strawberry', 'grapes', 'lemon', 'pear'],
    },
    {
      id: 'word-memory', template: 'memory-words', ages: [6, 10], level: 2, mastery: true, skills: ['reading-words', 'visual-memory'],
      title: text('Picture and word pairs', 'Une image, un mot', 'الصُّورَةُ وَكَلِمَتُهَا'), resources: ['sun', 'moon', 'star', 'cloud', 'tree', 'flower', 'house', 'book'],
    },
  ],
  'logic-lab': [
    {
      id: 'shape-shadows', template: 'match-shadows', ages: [3, 6], skills: ['shapes'],
      title: text('Shape shadows', 'Les ombres des formes', 'ظِلَالُ الْأَشْكَال'),
      resources: ['shape-circle', 'shape-square', 'shape-triangle', 'shape-star', 'shape-heart', 'shape-diamond', 'shape-hexagon'],
    },
    {
      id: 'what-comes-next', template: 'continue-pattern', ages: [4, 7], skills: ['patterns-ab', 'shapes'],
      title: text('What comes next?', "Qu'est-ce qui vient après ?", 'مَاذَا يَأْتِي بَعْدَ ذٰلِك؟'), resources: ['shape-circle', 'shape-square', 'shape-triangle', 'shape-star', 'shape-heart'],
    },
    {
      id: 'colour-baskets', template: 'sort-baskets', ages: [4, 7], skills: ['sort-by-attribute', 'colours'], preset: { attributeId: 'color' },
      title: text('Colour baskets', 'Paniers de couleurs', 'سِلَالُ الْأَلْوَان'), resources: ['apple', 'strawberry', 'cherry', 'tomato', 'banana', 'lemon', 'chick', 'star', 'frog', 'broccoli', 'leaf', 'crocodile'],
    },
    {
      id: 'the-missing-piece', template: 'missing-in-pattern', ages: [5, 8], skills: ['patterns-ab'],
      title: text('The missing toy', 'Le jouet qui manque', 'اللُّعْبَةُ الضَّائِعَة'), resources: ['ball', 'teddy-bear', 'kite', 'balloon', 'drum'],
    },
    {
      id: 'whose-shadow-is-it', template: 'memory-shadows', ages: [5, 9], skills: ['visual-memory', 'matching'],
      title: text('Whose shadow is it?', 'À qui est cette ombre ?', 'لِمَنْ هٰذَا الظِّلّ؟'),
      resources: ['giraffe', 'camel', 'octopus', 'snail', 'crocodile', 'butterfly', 'turtle', 'monkey', 'duck'], background: 'bg-jungle',
    },
    {
      id: 'count-the-sides', template: 'sort-baskets', ages: [5, 9], level: 2, skills: ['shapes', 'sort-by-attribute'], preset: { attributeId: 'sides', levels: { 2: { count: 5 }, 3: { count: 6, rounds: 3 } } },
      title: text('How many sides?', 'Combien de côtés ?', 'كَمْ ضِلْعًا؟'), resources: ['shape-circle', 'shape-oval', 'shape-triangle', 'shape-square', 'shape-rectangle', 'shape-diamond', 'shape-hexagon'],
    },
    {
      id: 'pattern-master', template: 'continue-pattern', ages: [6, 10], level: 3, mastery: true, skills: ['patterns-complex'],
      // For those who know the easy rows by heart. The other games with rows begin with two pictures in turn.
      preset: { levels: { 1: { types: ['AAB', 'ABB', 'ABC'], gaps: 2, choices: 3 }, 2: { types: ['ABC', 'AABB', 'ABBC'], gaps: 3, choices: 4 }, 3: { types: ['AABB', 'ABBC', 'ABCD'], gaps: 4, choices: 5 } } },
      title: text('Pattern master', "L'as des suites", 'أَسْرَارُ الْأَنْمَاط'), resources: ['flask', 'magnifier', 'microscope', 'light-bulb', 'magnet', 'telescope'],
    },
  ],
  'code-planet': [
    {
      // The way ends at a star, so what lies on it must be something else.
      id: 'first-steps', template: 'robot-first-steps', ages: [4, 8], skills: ['sequencing-commands'], preset: { itemId: 'battery' },
      title: text('First steps', 'Premiers pas', 'الْخُطُوَاتُ الْأُولَى'), resources: ['star', 'mountain', 'planet'],
    },
    {
      id: 'through-the-maze', template: 'robot-maze', ages: [5, 9], skills: ['sequencing-commands'],
      title: text('Through the maze', 'À travers le labyrinthe', 'عَبْرَ الْمَتَاهَة'), resources: ['rocket', 'mountain', 'volcano', 'planet'],
    },
    {
      id: 'left-or-right', template: 'robot-maze', ages: [6, 10], level: 2, skills: ['left-right', 'sequencing-commands'],
      title: text('Left or right?', 'Gauche ou droite ?', 'يَسَارٌ أَمْ يَمِين؟'), resources: ['house', 'tree', 'mushroom', 'flower'], background: 'bg-forest',
    },
    {
      id: 'collect-the-batteries', template: 'robot-maze', ages: [6, 10], level: 2, skills: ['sequencing-commands', 'left-right'], preset: { itemId: 'battery' },
      title: text('Collect the batteries', 'Ramasse les piles', 'لِنَجْمَعِ الْبَطَّارِيَّات'), resources: ['robot', 'computer', 'gear', 'magnet'], background: 'bg-factory',
    },
    {
      id: 'again-and-again', template: 'robot-loops', ages: [7, 12], level: 3, skills: ['loops'],
      title: text('Again and again', 'Encore et encore', 'مَرَّةً بَعْدَ مَرَّة'), resources: ['rocket', 'planet', 'mountain', 'volcano'],
    },
    {
      id: 'find-the-mistake', template: 'robot-debug', ages: [7, 12], level: 2, mastery: true, skills: ['debugging'], preset: { itemId: 'gear' },
      title: text('Find the mistake', "Trouve l'erreur", 'لِنَبْحَثْ عَنِ الْخَطَأ'), resources: ['star', 'planet', 'volcano'],
    },
  ],
  'science-valley': [
    {
      id: 'my-body', template: 'listen-pick', ages: [3, 6], skills: ['body-parts', 'listening-vocabulary'],
      title: text('My body', 'Mon corps', 'جِسْمِي'), resources: ['eye', 'ear', 'nose', 'mouth', 'hand', 'foot'],
    },
    {
      id: 'weather-pairs', template: 'memory-pictures', ages: [4, 8], skills: ['weather', 'visual-memory'],
      title: text('Weather pairs', 'Les paires de la météo', 'ذَاكِرَةُ الطَّقْس'), resources: ['sun', 'cloud', 'rain', 'snowflake', 'rainbow', 'thermometer', 'umbrella', 'moon'],
    },
    {
      id: 'sounds-of-nature', template: 'sounds-pick', ages: [3, 7], skills: ['sounds-around-us', 'living-things'],
      title: text('Sounds of nature', 'Les sons de la nature', 'أَصْوَاتُ الطَّبِيعَة'), resources: ['frog', 'owl', 'bee', 'chick', 'rain'],
    },
    {
      id: 'alive-or-not', template: 'two-groups', ages: [4, 8], skills: ['living-things', 'sort-by-attribute'], preset: { attributeId: 'living' },
      title: text('Alive or not?', 'Vivant ou non ?', 'حَيٌّ أَمْ غَيْرُ حَيّ؟'), resources: ['cow', 'frog', 'butterfly', 'fish', 'tree', 'flower', 'ball', 'car', 'teddy-bear', 'chair', 'rocket', 'robot'],
    },
    {
      id: 'scientists-tools', template: 'match-shadows', ages: [4, 8], skills: ['science-tools'],
      title: text("The scientist's tools", 'Les outils des scientifiques', 'أَدَوَاتُ الْعُلَمَاء'), resources: ['microscope', 'flask', 'magnifier', 'telescope', 'thermometer', 'light-bulb', 'magnet'],
    },
    {
      id: 'animal-homes', template: 'sort-baskets', ages: [5, 9], level: 2, skills: ['animal-habitats', 'sort-by-attribute'], preset: { attributeId: 'habitat' },
      title: text('Where do they live?', 'Où vivent-ils ?', 'أَيْنَ تَعِيشُ الْحَيَوَانَات؟'), resources: ['cow', 'hen', 'sheep', 'goat', 'fish', 'whale', 'octopus', 'dolphin', 'lion', 'zebra', 'giraffe', 'elephant'],
    },
    {
      id: 'fur-feathers-scales', template: 'sort-baskets', ages: [6, 10], level: 2, mastery: true, skills: ['animal-features', 'sort-by-attribute'], preset: { attributeId: 'covering' },
      title: text('Fur, feathers or scales?', 'Poils, plumes ou écailles ?', 'فَرْوٌ أَمْ رِيشٌ أَمْ حَرَاشِف؟'), resources: ['cat', 'rabbit', 'bear', 'dog', 'hen', 'owl', 'parrot', 'duck', 'fish', 'snake', 'crocodile'],
    },
  ],
  'creative-studio': [
    {
      id: 'listen-to-the-colours', template: 'listen-pick', ages: [3, 6], skills: ['colours', 'listening-vocabulary'],
      title: text('Listen to the colours', 'Écoute les couleurs', 'لِنَسْتَمِعْ إِلَى الْأَلْوَان'), resources: PAINTS,
    },
    {
      id: 'painted-patterns', template: 'continue-pattern', ages: [4, 7], skills: ['patterns-ab', 'colours'],
      title: text('Painted patterns', 'Suites de couleurs', 'أَنْمَاطٌ مُلَوَّنَة'), resources: PAINTS,
    },
    {
      id: 'which-instrument-is-playing', template: 'sounds-pick', ages: [3, 8], skills: ['music-instruments', 'sounds-around-us'],
      title: text('Which instrument is playing?', 'Quel instrument entends-tu ?', 'أَيَّ آلَةٍ نَسْمَع؟'), resources: ['drum', 'guitar', 'trumpet', 'piano', 'desk-bell'],
    },
    {
      id: 'music-pairs', template: 'memory-pictures', ages: [4, 8], skills: ['music-instruments', 'visual-memory'], preset: { levels: { 3: { pairs: 7 } } },
      title: text('Music pairs', 'Paires musicales', 'ذَاكِرَةُ الْمُوسِيقَى'), resources: ['drum', 'guitar', 'trumpet', 'piano', 'desk-bell', 'headphones', 'speaker'],
    },
    {
      id: 'colour-words', template: 'picture-to-word', ages: [5, 9], skills: ['colours', 'reading-words'],
      title: text('Colour words', 'Les mots des couleurs', 'كَلِمَاتُ الْأَلْوَان'), resources: PAINTS,
    },
    {
      id: 'artists-corner', template: 'missing-in-pattern', ages: [6, 10], level: 3, mastery: true, skills: ['patterns-complex', 'colours'],
      title: text("The artist's corner", "Le coin de l'artiste", 'رُكْنُ الْفَنَّان'), resources: ['paintbrush', 'palette', 'crayons', 'scissors', 'pencil', 'paint-red', 'paint-blue'],
    },
  ],
  'discovery-world': [
    {
      id: 'pack-the-suitcase', template: 'count-tap', ages: [3, 7], skills: ['count-to-5', 'number-recognition'],
      title: text('Get ready to travel', 'Prépare ton voyage', 'لِنَسْتَعِدَّ لِلسَّفَر'), resources: ['compass', 'map', 'water-bottle', 'camera'],
    },
    {
      id: 'flag-pairs', template: 'memory-pictures', ages: [4, 9], skills: ['countries', 'visual-memory'],
      title: text('Flag pairs', 'Paires de drapeaux', 'ذَاكِرَةُ الْأَعْلَام'), resources: ['flag-lebanon', 'flag-france', 'flag-uk', 'flag-canada', 'flag-japan', 'flag-brazil', 'flag-egypt', 'flag-uae', 'flag-italy'],
    },
    {
      id: 'sounds-on-the-way', template: 'sounds-pick', ages: [3, 8], skills: ['sounds-around-us', 'transport'],
      title: text('Sounds on the way', 'Les bruits du voyage', 'أَصْوَاتٌ فِي الطَّرِيق'), resources: ['airplane', 'helicopter', 'train', 'car', 'bicycle', 'ambulance'],
    },
    {
      id: 'shadows-of-the-world', template: 'match-shadows', ages: [4, 9], skills: ['famous-places'],
      title: text('Shadows of the world', 'Les ombres du monde', 'ظِلَالُ الْعَالَم'), resources: ['pyramid', 'eiffel-tower', 'cedar', 'lighthouse', 'castle', 'tent', 'compass'],
    },
    {
      id: 'land-water-or-air', template: 'sort-baskets', ages: [4, 8], level: 2, skills: ['transport', 'sort-by-attribute'], preset: { attributeId: 'travels', levels: { 3: { count: 8 } } },
      title: text('Land, water or air?', 'Terre, eau ou air ?', 'بَرٌّ أَمْ مَاءٌ أَمْ جَوّ؟'), resources: ['car', 'bus', 'train', 'bicycle', 'truck', 'boat', 'submarine', 'airplane', 'helicopter', 'drone'],
    },
    {
      id: 'travel-words', template: 'word-to-picture', ages: [6, 10], level: 2, skills: ['reading-words', 'famous-places'],
      title: text('Travel words', 'Les mots du voyage', 'كَلِمَاتُ السَّفَر'), resources: ['pyramid', 'castle', 'lighthouse', 'mountain', 'map', 'compass', 'passport', 'suitcase'],
    },
    {
      id: 'which-country-is-it', template: 'picture-to-word', ages: [6, 12], level: 2, mastery: true, skills: ['countries', 'reading-words'],
      title: text('Which country is it?', 'Quel pays est-ce ?', 'أَيُّ بَلَدٍ هٰذَا؟'), resources: ['flag-lebanon', 'flag-france', 'flag-uk', 'flag-canada', 'flag-japan', 'flag-brazil', 'flag-egypt', 'flag-uae'],
    },
  ],
  'life-city': [
    {
      id: 'what-goes-together', template: 'match-related', ages: [3, 7], skills: ['daily-life', 'matching'],
      title: text('What goes together?', "Qu'est-ce qui va ensemble ?", 'لِكُلِّ شَيْءٍ رَفِيقُه'),
      resources: ['toothbrush', 'toothpaste', 'soap', 'towel', 'key', 'padlock', 'socks', 'shoe', 'spoon', 'cup', 'hen', 'egg', 'bee', 'honey'],
      preset: { pairs: [['toothbrush', 'toothpaste'], ['soap', 'towel'], ['key', 'padlock'], ['socks', 'shoe'], ['spoon', 'cup'], ['hen', 'egg'], ['bee', 'honey']].map(([a, b]) => ({ a, b })) },
    },
    {
      id: 'how-do-they-feel', template: 'listen-pick', ages: [3, 7], skills: ['feelings', 'listening-vocabulary'],
      title: text('How do they feel?', 'Que ressentent-ils ?', 'بِمَ يَشْعُرُون؟'), resources: ['face-happy', 'face-sad', 'face-angry', 'face-surprised', 'face-scared', 'face-calm'],
    },
    {
      id: 'tidy-the-house', template: 'sort-baskets', ages: [4, 8], skills: ['daily-life', 'sort-by-attribute'],
      title: text('Tidy the house', 'Range la maison', 'لِنُرَتِّبِ الْبَيْت'),
      resources: ['bed', 'teddy-bear', 'shirt', 'cup', 'spoon', 'cheese', 'milk', 'toothbrush', 'toothpaste', 'soap'],
      preset: {
        question: text('Where do they belong?', 'Où est leur place ?', 'أَيْنَ مَكَانُهَا؟'),
        baskets: [
          { id: 'bedroom', label: text('Bedroom', 'Chambre', 'غُرْفَةُ نَوْم'), color: '#8B5CF6', iconId: 'moon' },
          { id: 'kitchen', label: text('Kitchen', 'Cuisine', 'مَطْبَخ'), color: '#FF9640', iconId: 'bread' },
          { id: 'bathroom', label: text('Bathroom', 'Salle de bains', 'حَمَّام'), color: '#14B8A6', iconId: 'towel' },
        ],
        items: [
          ...['bed', 'teddy-bear', 'shirt'].map((resourceId) => ({ resourceId, basketId: 'bedroom' })),
          ...['cup', 'spoon', 'cheese', 'milk'].map((resourceId) => ({ resourceId, basketId: 'kitchen' })),
          ...['toothbrush', 'toothpaste', 'soap'].map((resourceId) => ({ resourceId, basketId: 'bathroom' })),
        ],
      },
    },
    {
      id: 'safe-on-the-road', template: 'memory-pictures', ages: [4, 9], skills: ['road-safety', 'visual-memory'],
      title: text('Safe on the road', 'En sécurité sur la route', 'السَّلَامَةُ عَلَى الطَّرِيق'), resources: ['traffic-light', 'stop-sign', 'helmet', 'bicycle', 'bus', 'car', 'ambulance', 'fire-truck'],
    },
    {
      id: 'words-around-the-house', template: 'match-words-drag', ages: [5, 9], level: 2, skills: ['daily-life', 'reading-words'],
      title: text('Words around the house', 'Les mots de la maison', 'كَلِمَاتُ الْبَيْت'),
      resources: ['bed', 'chair', 'lamp', 'clock', 'cup', 'spoon', 'key', 'umbrella'],
    },
    {
      id: 'fruit-or-vegetable', template: 'two-groups', ages: [4, 8], skills: ['healthy-food', 'sort-by-attribute'], preset: { attributeId: 'food-group' },
      title: text('Fruit or vegetable?', 'Fruit ou légume ?', 'فَوَاكِهُ أَمْ خُضَار؟'), resources: ['apple', 'banana', 'orange', 'grapes', 'strawberry', 'pear', 'carrot', 'broccoli', 'eggplant', 'pepper'],
    },
    {
      id: 'pay-with-coins', template: 'count-tap', ages: [5, 10], level: 2, mastery: true, skills: ['count-to-10', 'money'],
      title: text('Pay with coins', 'Paye avec des pièces', 'لِنَدْفَعْ بِالْقِطَعِ النَّقْدِيَّة'), resources: ['coin'],
    },
  ],
  'robotics-factory': [
    {
      id: 'robot-parts', template: 'listen-pick', ages: [4, 8], skills: ['robot-parts', 'listening-vocabulary'],
      title: text('Robot parts', 'Les pièces du robot', 'أَجْزَاءُ الرُّوبُوت'), resources: ['gear', 'battery', 'motor', 'wheel', 'sensor', 'light-bulb', 'antenna', 'robot-arm'],
    },
    {
      id: 'the-right-part', template: 'match-shadows', ages: [4, 8], skills: ['robot-parts', 'mouse-drag'],
      title: text('The right part', 'La bonne pièce', 'الْقِطْعَةُ الصَّحِيحَة'), resources: ['gear', 'battery', 'motor', 'wheel', 'antenna', 'light-bulb', 'magnet', 'screwdriver'],
    },
    {
      id: 'count-the-gears', template: 'count-objects', ages: [5, 9], level: 2, skills: ['count-to-10'], preset: { layout: 'rows' },
      title: text('Count the parts', 'Compte les pièces', 'لِنَعُدَّ الْقِطَع'), resources: ['gear', 'wheel', 'battery', 'light-bulb'],
    },
    {
      id: 'electric-or-by-hand', template: 'two-groups', ages: [6, 10], skills: ['electricity', 'sort-by-attribute'], preset: { attributeId: 'power' },
      title: text('Electric or by hand?', 'Électrique ou à la main ?', 'كَهْرَبَائِيٌّ أَمْ يَدَوِيّ؟'), resources: ['computer', 'drone', 'printer', 'lamp', 'robot', 'screwdriver', 'scissors', 'spoon', 'paintbrush', 'pencil'],
    },
    {
      id: 'bring-the-battery', template: 'robot-maze', ages: [6, 10], level: 2, skills: ['sequencing-commands', 'left-right'],
      title: text('Bring the battery', 'Apporte la pile', 'لِنُحْضِرِ الْبَطَّارِيَّة'), resources: ['robot', 'battery', 'gear', 'motor', 'wheel'],
    },
    {
      id: 'repair-the-program', template: 'robot-debug', ages: [7, 12], level: 3, mastery: true, skills: ['debugging', 'loops'],
      title: text('Repair the program', 'Répare le programme', 'لِنُصْلِحِ الْبَرْنَامَج'), resources: ['robot', 'light-bulb', 'gear', 'magnet'],
    },
  ],
  'digital-heroes': [
    {
      id: 'words-for-heroes', template: 'listen-pick', ages: [5, 9], skills: ['online-safety', 'listening-vocabulary'],
      title: text('Words for heroes', 'Les mots des héros', 'كَلِمَاتُ الْأَبْطَال'),
      // The password is drawn with a key, so nobody could tell which picture "key" means.
      resources: SAFETY.filter((id) => id !== 'key'),
    },
    {
      id: 'safety-pairs', template: 'memory-pictures', ages: [5, 9], skills: ['online-safety', 'visual-memory'],
      title: text('Safety pairs', 'Les paires de la sécurité', 'ذَاكِرَةُ الْأَمَان'), resources: SAFETY,
    },
    {
      id: 'secret-or-share', template: 'two-groups', ages: [6, 12], skills: ['private-information'],
      title: text('Keep it secret?', 'À garder secret ?', 'هَلْ نَحْفَظُهُ سِرًّا؟'),
      instructions: text(
        'What tells who you are and where you live? Keep it secret. What you like can be shared.',
        'Garde secret ce qui dit qui tu es et où tu habites. Ce que tu aimes, tu peux le partager.',
        'مَا يَدُلُّ عَلَى هُوِيَّتِنَا وَعُنْوَانِنَا يَبْقَى سِرًّا. وَمَا نُحِبُّهُ يُمْكِنُ أَنْ نُشَارِكَه.',
      ),
      resources: ['password', 'id-card', 'house', 'phone', 'passport', 'ball', 'cat', 'apple', 'palette', 'guitar'],
      preset: {
        question: text('Can I tell everybody online?', 'Je peux le dire à tout le monde sur internet ?', 'هَلْ أُخْبِرُ الْجَمِيعَ بِهِ عَلَى الْإِنْتَرْنِت؟'),
        baskets: [
          { id: 'secret', label: text('Secret', 'Secret', 'سِرّ'), color: '#8B5CF6', iconId: 'padlock' },
          { id: 'share', label: text('Okay to share', 'Je peux partager', 'أُشَارِكُه'), color: '#5CC45A', iconId: 'envelope' },
        ],
        items: [
          ...['password', 'id-card', 'house', 'phone', 'passport'].map((resourceId) => ({ resourceId, basketId: 'secret' })),
          ...['ball', 'cat', 'apple', 'palette', 'guitar'].map((resourceId) => ({ resourceId, basketId: 'share' })),
        ],
      },
    },
    {
      id: 'the-safe-path', template: 'robot-maze', ages: [6, 10], level: 2, skills: ['online-safety', 'sequencing-commands'],
      title: text('The safe path', 'Le chemin sûr', 'الطَّرِيقُ الْآمِن'), resources: ['shield', 'warning-sign'],
    },
    {
      id: 'the-secret-code', template: 'missing-in-pattern', ages: [6, 12], level: 3, mastery: true, skills: ['patterns-complex', 'online-safety'],
      preset: { levels: { 1: { types: ['AAB', 'ABB', 'ABC'], gaps: 2, choices: 3 }, 2: { types: ['ABC', 'AABB', 'ABBC'], gaps: 3, choices: 4 }, 3: { types: ['ABBC', 'ABCD'], gaps: 4, choices: 5 } } },
      title: text('The secret code', 'Le code secret', 'الرَّمْزُ السِّرِّيّ'), resources: ['key', 'padlock', 'shield', 'password', 'wifi', 'envelope'],
    },
  ],
};

/** The way through a world begins with games for the youngest. Of games for the same age, the one that starts easier comes first, and the challenge stands at the end. */
const easiestFirst = (seeds: ActivitySeed[]) => {
  const place = ({ ages: [from, to], level = 1, mastery = false }: ActivitySeed) => [Number(mastery), from, level, to];
  return seeds.toSorted((a, b) => {
    const [one, other] = [place(a), place(b)];
    const differs = one.findIndex((value, i) => value !== other[i]);
    return differs === -1 ? 0 : one[differs] - other[differs];
  });
};

const engines = new Map(templates.map(({ id, engineId }) => [id, engineId]));
/** Two games of one kind feel alike, whatever is in their pictures. */
export const kindOf = ({ template }: ActivitySeed) => engines.get(template);

/** Among the games for one age no kind comes twice in a row, as long as there is another one. So the way stays full of surprises. */
const wellMixed = (seeds: ActivitySeed[]) => {
  const way: ActivitySeed[] = [];
  const rest = [...seeds];
  while (rest.length > 0) {
    const before = way.length > 0 ? kindOf(way.at(-1)!) : undefined;
    const group = rest.filter(({ ages: [from], mastery = false }) => from === rest[0].ages[0] && mastery === (rest[0].mastery ?? false));
    // What makes up more than half of the group cannot wait, or it would be left over at the end.
    const urgent = group.find((seed) => kindOf(seed) !== before && group.filter((other) => kindOf(other) === kindOf(seed)).length * 2 > group.length);
    const next = urgent ?? group.find((seed) => kindOf(seed) !== before) ?? group[0];
    way.push(next);
    rest.splice(rest.indexOf(next), 1);
  }
  return way;
};

export const WORLD_ACTIVITIES: ActivitySeed[] = WORLD_IDS.flatMap((world) =>
  wellMixed(easiestFirst([...(WORLDS[world] ?? []).map((seed) => ({ ...seed, world })), ...GAMES.filter((game) => game.world === world)])),
).map((seed) => ({ ...seed, isNew: isNewest(seed.id) }));

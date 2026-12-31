// What a teacher can start from. The place in this list is the order: the easiest to use come first.
// Names are short and work as the beginning of a title, because a new activity is called
// "Memory cards: Farm animals". Children read titles, so the names carry all vowel marks in
// Arabic. The descriptions are for teachers.
import { text } from '../text.ts';
import type { TemplateSeed } from './types.ts';

const templates: Omit<TemplateSeed, 'order'>[] = [
  // Any pictures will do: choose a few and play.
  {
    id: 'memory-pictures', engineId: 'memory', group: 'matching', preset: { pairing: 'same' },
    name: text('Memory cards', 'Jeu de mémoire', 'بِطَاقَاتُ الذَّاكِرَة'),
    description: text(
      'The classic memory game: children turn over two cards and look for the same picture.',
      'Le jeu de mémoire classique : les enfants retournent deux cartes et cherchent les paires.',
      'لعبة الذاكرة المعروفة: يقلب الأطفال بطاقتين ويبحثون عن الصورة نفسها.',
    ),
  },
  {
    id: 'match-shadows', engineId: 'drag-drop', group: 'matching', preset: { mode: 'shadow' },
    name: text('Match the shadows', 'À chaque image son ombre', 'لِكُلِّ صُورَةٍ ظِلُّهَا'),
    description: text(
      'Children drag each picture onto its shadow and practise moving things with the mouse or a finger.',
      "Les enfants s'exercent à glisser chaque image sur son ombre, avec la souris ou le doigt.",
      'يسحب الأطفال كل صورة إلى ظلها، ويتدربون على استعمال الفأرة أو الإصبع.',
    ),
  },
  {
    id: 'listen-pick', engineId: 'listen-select', group: 'language', preset: { prompt: 'name' },
    name: text('Listen and choose', 'Écoute et choisis', 'لِنَسْتَمِعْ وَنَخْتَرْ'),
    description: text(
      'Children hear a word and touch the picture that goes with it.',
      "Les enfants entendent un mot et touchent l'image qui lui correspond.",
      'يسمع الأطفال كلمة ويلمسون الصورة المناسبة لها.',
    ),
  },
  {
    id: 'count-objects', engineId: 'counting', group: 'math', preset: { mode: 'count' },
    name: text('Count and choose', 'Compte et choisis', 'لِنَعُدَّ وَنَخْتَرْ'),
    description: text(
      'Children count the things they see and choose the right number.',
      "Les enfants comptent les objets qu'ils voient et choisissent le bon nombre.",
      'يعدّ الأطفال الأشياء التي يرونها ويختارون العدد المناسب.',
    ),
  },
  {
    id: 'picture-to-word', engineId: 'match-words', group: 'language', preset: { mode: 'picture-to-word' },
    name: text('Find the word', 'Trouve le mot', 'لِنَبْحَثْ عَنِ الْكَلِمَة'),
    description: text(
      'Children look at a picture and choose its written word.',
      'Les enfants regardent une image et choisissent le mot écrit qui lui correspond.',
      'ينظر الأطفال إلى صورة ويختارون كلمتها المكتوبة.',
    ),
  },
  {
    id: 'word-to-picture', engineId: 'match-words', group: 'language', preset: { mode: 'word-to-picture' },
    name: text('Find the picture', "Trouve l'image", 'لِنَبْحَثْ عَنِ الصُّورَة'),
    description: text(
      'Children read a word and choose its picture.',
      "Les enfants lisent un mot et choisissent l'image qui lui correspond.",
      'يقرأ الأطفال كلمة ويختارون صورتها.',
    ),
  },
  {
    id: 'continue-pattern', engineId: 'pattern', group: 'logic', preset: { mode: 'continue' },
    name: text('Continue the pattern', 'Continue la suite', 'لِنُكْمِلِ النَّمَط'),
    description: text(
      'Children discover the rule of a pattern and add what comes next.',
      "Les enfants découvrent la règle d'une suite et ajoutent ce qui vient après.",
      'يكتشف الأطفال قاعدة النمط ويضيفون ما يأتي بعده.',
    ),
  },
  {
    id: 'count-tap', engineId: 'counting', group: 'math', preset: { mode: 'collect' },
    name: text('Collect the right number', 'Ramasse le bon nombre', 'لِنَلْتَقِطِ الْعَدَدَ الْمَطْلُوب'),
    description: text(
      'Children see a number and collect exactly that many things.',
      "Les enfants voient un nombre et ramassent exactement autant d'objets.",
      'يرى الأطفال عددًا ويلتقطون من الأشياء ما يساويه تمامًا.',
    ),
  },
  {
    id: 'memory-shadows', engineId: 'memory', group: 'matching', preset: { pairing: 'shadow' },
    name: text('Memory with shadows', 'Jeu de mémoire avec des ombres', 'ذَاكِرَةُ الظِّلَال'),
    description: text(
      'A memory game in which children look for the shadow of each picture.',
      "Un jeu de mémoire où les enfants cherchent l'ombre de chaque image.",
      'لعبة ذاكرة يبحث فيها الأطفال عن ظل كل صورة.',
    ),
  },
  {
    id: 'match-words-drag', engineId: 'drag-drop', group: 'language', preset: { mode: 'words' },
    name: text('Match the words', 'À chaque image son mot', 'لِكُلِّ صُورَةٍ كَلِمَتُهَا'),
    description: text(
      'Children read the words and drag each picture to the right one.',
      'Les enfants lisent les mots et glissent chaque image vers le bon.',
      'يقرأ الأطفال الكلمات ويسحبون كل صورة إلى كلمتها.',
    ),
  },
  {
    id: 'connect-words', engineId: 'match-words', group: 'language', preset: { mode: 'connect' },
    name: text('Join pictures and words', 'Relie les images aux mots', 'لِنَصِلِ الصُّوَرَ بِالْكَلِمَات'),
    description: text(
      'Children tie a rope from every picture to its word.',
      'Les enfants tendent une corde de chaque image à son mot.',
      'يمدّ الأطفال حبلًا من كل صورة إلى كلمتها.',
    ),
  },
  {
    id: 'memory-words', engineId: 'memory', group: 'matching', preset: { pairing: 'word' },
    name: text('Memory with words', 'Jeu de mémoire avec des mots', 'ذَاكِرَةُ الْكَلِمَات'),
    description: text(
      'A memory game for young readers, who look for the word of each picture.',
      'Un jeu de mémoire pour jeunes lecteurs, qui cherchent le mot de chaque image.',
      'لعبة ذاكرة للقراء الصغار، يبحثون فيها عن كلمة كل صورة.',
    ),
  },
  {
    id: 'missing-in-pattern', engineId: 'pattern', group: 'logic', preset: { mode: 'missing' },
    name: text('Find what is missing', 'Trouve ce qui manque', 'لِنَكْتَشِفِ النَّاقِص'),
    description: text(
      'Children discover the rule of a pattern and fill the gaps in it.',
      "Les enfants découvrent la règle d'une suite et en remplissent les trous.",
      'يكتشف الأطفال قاعدة النمط ويملؤون الفراغات فيه.',
    ),
  },

  // These need pictures that carry a fact or a sound, or children who are a step further.
  {
    id: 'sort-baskets', engineId: 'sorting', group: 'logic', preset: {},
    name: text('Sort into baskets', 'Trie dans les paniers', 'لِنُصَنِّفْ فِي السِّلَال'),
    description: text(
      'Children put each picture into the right basket, for example by colour or by where an animal lives.',
      "Les enfants mettent chaque image dans le bon panier, par exemple selon la couleur ou le milieu de vie d'un animal.",
      'يضع الأطفال كل صورة في السلة المناسبة، مثلًا بحسب اللون أو مكان عيش الحيوان.',
    ),
  },
  {
    // The engine cannot limit the number of baskets: two of them come from the pictures.
    // An even number of pictures on the hardest level then makes two groups of the same size.
    id: 'two-groups', engineId: 'sorting', group: 'logic', preset: { levels: { 3: { count: 8 } } },
    name: text('Two groups', 'Deux groupes', 'مَجْمُوعَتَان'),
    description: text(
      'Children decide for each picture which of two groups it belongs to.',
      'Pour chaque image, les enfants décident auquel des deux groupes elle appartient.',
      'يقرر الأطفال إلى أي من المجموعتين تنتمي كل صورة.',
    ),
  },
  {
    id: 'match-related', engineId: 'drag-drop', group: 'matching', preset: { mode: 'pairs' },
    name: text('What goes together', 'Ce qui va ensemble', 'لِكُلِّ شَيْءٍ رَفِيقُه'),
    description: text(
      'Children bring together things that belong together, such as a key and a padlock.',
      'Les enfants réunissent ce qui va ensemble, comme une clé et un cadenas.',
      'يجمع الأطفال الأشياء التي يكمل بعضها بعضًا، كالمفتاح والقفل.',
    ),
  },
  {
    id: 'sounds-pick', engineId: 'listen-select', group: 'language', preset: { prompt: 'sound' },
    name: text('Guess the sound', 'Devine le bruit', 'لِنُخَمِّنِ الصَّوْت'),
    description: text(
      'Children hear a sound, such as an animal or an engine, and find out where it comes from.',
      "Les enfants entendent un bruit, celui d'un animal ou d'un moteur, et trouvent d'où il vient.",
      'يسمع الأطفال صوت حيوان أو محرك، ويكتشفون من أين يأتي.',
    ),
  },
  {
    id: 'first-additions', engineId: 'counting', group: 'math', preset: { mode: 'add' },
    name: text('First additions', 'Premières additions', 'خُطُوَاتٌ أُولَى فِي الْجَمْع'),
    description: text(
      'Children put two groups together and find out how many there are altogether.',
      'Les enfants réunissent deux groupes et trouvent combien il y en a en tout.',
      'يضمّ الأطفال مجموعتين ويعرفون كم صار العدد.',
    ),
  },
  {
    id: 'first-subtractions', engineId: 'counting', group: 'math', preset: { mode: 'subtract' },
    name: text('First subtractions', 'Premières soustractions', 'خُطُوَاتٌ أُولَى فِي الطَّرْح'),
    description: text(
      'Some things go away, and children find out how many are left.',
      "Des objets s'en vont, et les enfants trouvent combien il en reste.",
      'تذهب بعض الأشياء، ويعرف الأطفال كم بقي منها.',
    ),
  },

  // Commands for a robot, from the first arrow to finding a mistake.
  {
    id: 'robot-first-steps', engineId: 'robot-grid', group: 'coding',
    preset: {
      mode: 'program',
      levels: {
        1: { control: 'arrows', repeat: false, cols: 4, rows: 3, walls: 1, items: 0 },
        2: { control: 'arrows', repeat: false, cols: 5, rows: 3, walls: 2, items: 0 },
        3: { control: 'arrows', repeat: false, cols: 5, rows: 4, walls: 3, items: 1 },
      },
    },
    name: text("The robot's first steps", 'Les premiers pas du robot', 'خُطُوَاتُ الرُّوبُوتِ الْأُولَى'),
    description: text(
      'Children use arrows to lead a robot to its goal over an almost empty field.',
      'Avec des flèches, les enfants guident un robot vers son but sur un terrain presque vide.',
      'يقود الأطفال بالأسهم روبوتًا إلى هدفه في ساحة شبه خالية.',
    ),
  },
  {
    // The way itself stays free, so with this many walls hardly any other way is left.
    id: 'robot-maze', engineId: 'robot-grid', group: 'coding',
    preset: {
      mode: 'program',
      levels: {
        1: { control: 'arrows', repeat: false, cols: 5, rows: 4, walls: 9, items: 0 },
        2: { control: 'turns', repeat: false, cols: 5, rows: 4, walls: 9, items: 1 },
        3: { control: 'turns', repeat: false, cols: 7, rows: 5, walls: 16, items: 1 },
      },
    },
    name: text('Robot maze', 'Le labyrinthe du robot', 'مَتَاهَةُ الرُّوبُوت'),
    description: text(
      'Children write a program that leads a robot through a maze.',
      'Les enfants écrivent un programme qui guide un robot à travers un labyrinthe.',
      'يكتب الأطفال برنامجًا يقود روبوتًا عبر متاهة.',
    ),
  },
  {
    // With the repeat block the engine invents ways that repeat themselves.
    id: 'robot-loops', engineId: 'robot-grid', group: 'coding',
    preset: {
      mode: 'program',
      levels: {
        1: { control: 'arrows', repeat: true, cols: 5, rows: 4, walls: 2, items: 0 },
        2: { control: 'arrows', repeat: true, cols: 6, rows: 5, walls: 4, items: 0 },
        3: { control: 'turns', repeat: true, cols: 6, rows: 5, walls: 6, items: 1 },
      },
    },
    name: text('Robot loops', 'Les boucles du robot', 'الرُّوبُوتُ يُكَرِّر'),
    description: text(
      'Children discover that one repeat block can do the work of many commands.',
      "Les enfants découvrent qu'un seul bloc « répéter » remplace de nombreuses commandes.",
      'يكتشف الأطفال أن كتلة تكرار واحدة تغني عن أوامر كثيرة.',
    ),
  },
  {
    id: 'robot-debug', engineId: 'robot-grid', group: 'coding', preset: { mode: 'debug' },
    name: text("Repair the robot's program", 'Répare le programme du robot', 'لِنُصْلِحْ بَرْنَامَجَ الرُّوبُوت'),
    description: text(
      'A program has one mistake, and children find it and fix it.',
      'Un programme contient une erreur : les enfants la trouvent et la corrigent.',
      'في البرنامج خطأ واحد، يبحث عنه الأطفال ويصلحونه.',
    ),
  },
];

export default templates.map((template, order): TemplateSeed => ({ ...template, order }));

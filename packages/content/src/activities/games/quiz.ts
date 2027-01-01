import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

/** Ten questions to begin with, about school and friends. Teachers put their own in their place. */
const QUESTIONS = {
  en: [
    'What do we say when somebody helps us? = Thank you! / Good night! / Never mind the elephant!',
    'A friend falls down in the playground. What do we do? = We help our friend up. / We run away. / We laugh loudly.',
    'What do we do before we cross the road? = We stop and look. / We close our eyes. / We tie a balloon to our nose.',
    'Two of us want the same ball. What is a good idea? = We take turns. / We hide the ball. / We eat the ball.',
    'Where do we put paper that nobody needs any more? = into the paper bin / under the teacher’s chair / into the fish tank',
    'What do we do when we want to say something in class? = We raise a hand. / We climb onto the table. / We ring a cow bell.',
    'What belongs in a school bag? = books and pencils / a sleeping cat / three buckets of sand / a pot of soup / a bicycle / a snowman',
    'A new child comes into our class. What do we say? = Welcome, come and play! / This is our chair! / Nothing at all',
    'What do we do when we have made a mistake? = We try again. / We never write again. / We blame the pencil.',
    'How many days of the week are there? = 7 / 5 / 10 / 12 / 6 / 8',
  ],
  fr: [
    'Que dit-on quand quelqu’un nous aide ? = Merci ! / Bonne nuit ! / Attention à l’éléphant !',
    'Un ami tombe dans la cour. Que fait-on ? = On l’aide à se relever. / On se sauve. / On rit très fort.',
    'Que fait-on avant de traverser la rue ? = On s’arrête et on regarde. / On ferme les yeux. / On attache un ballon à son nez.',
    'Deux enfants veulent le même ballon. Quelle est la bonne idée ? = Jouer chacun son tour. / Cacher le ballon. / Manger le ballon.',
    'Où met-on le papier dont on n’a plus besoin ? = dans la corbeille à papier / sous la chaise de la maîtresse / dans l’aquarium',
    'Que fait-on pour prendre la parole en classe ? = On lève la main. / On grimpe sur la table. / On sonne une cloche de vache.',
    'Que met-on dans son cartable ? = des livres et des crayons / un chat qui dort / trois seaux de sable / une marmite de soupe / un vélo / un bonhomme de neige',
    'Une nouvelle élève arrive dans la classe. Que lui dit-on ? = Bienvenue, viens jouer ! / C’est notre chaise ! / Rien du tout',
    'Que fait-on quand on s’est trompé ? = On essaie encore. / On n’écrit plus jamais. / On gronde le crayon.',
    'Combien de jours y a-t-il dans une semaine ? = 7 / 5 / 10 / 12 / 6 / 8',
  ],
  ar: [
    'مَاذَا نَقُولُ لِمَنْ يُسَاعِدُنَا؟ = شُكْرًا! / تُصْبِحُونَ عَلَى خَيْر! / اِنْتَبِهُوا إِلَى الْفِيل!',
    'وَقَعَ صَدِيقُنَا فِي الْمَلْعَبِ. مَاذَا نَفْعَل؟ = نُسَاعِدُهُ عَلَى الْوُقُوف / نَهْرُبُ بَعِيدًا / نَضْحَكُ بِصَوْتٍ عَالٍ',
    'مَاذَا نَفْعَلُ قَبْلَ أَنْ نَعْبُرَ الشَّارِع؟ = نَقِفُ وَنَنْظُر / نُغْمِضُ عُيُونَنَا / نَرْبِطُ بَالُونًا بِأَنْفِنَا',
    'طِفْلَانِ يُرِيدَانِ الْكُرَةَ نَفْسَهَا. مَا الْفِكْرَةُ الْجَيِّدَة؟ = نَلْعَبُ بِالتَّنَاوُب / نُخَبِّئُ الْكُرَة / نَأْكُلُ الْكُرَة',
    'أَيْنَ نَضَعُ الْوَرَقَ الَّذِي لَا نَحْتَاجُ إِلَيْه؟ = فِي سَلَّةِ الْوَرَق / تَحْتَ كُرْسِيِّ الْمُعَلِّمَة / فِي حَوْضِ السَّمَك',
    'مَاذَا نَفْعَلُ لِنَتَكَلَّمَ فِي الصَّفّ؟ = نَرْفَعُ يَدَنَا / نَصْعَدُ عَلَى الطَّاوِلَة / نَقْرَعُ جَرَسَ بَقَرَة',
    'مَاذَا نَضَعُ فِي الْحَقِيبَةِ الْمَدْرَسِيَّة؟ = كُتُبًا وَأَقْلَامًا / قِطَّةً نَائِمَة / ثَلَاثَةَ دِلَاءٍ مِنَ الرَّمْل / قِدْرَ حَسَاء / دَرَّاجَة / رَجُلَ ثَلْج',
    'وَصَلَتْ تِلْمِيذَةٌ جَدِيدَةٌ إِلَى صَفِّنَا. مَاذَا نَقُولُ لَهَا؟ = أَهْلًا بِكِ، لِنَلْعَبْ مَعًا! / هٰذَا كُرْسِيُّنَا! / لَا نَقُولُ شَيْئًا',
    'مَاذَا نَفْعَلُ عِنْدَمَا نُخْطِئ؟ = نُحَاوِلُ مِنْ جَدِيد / لَا نَكْتُبُ أَبَدًا / نَلُومُ الْقَلَم',
    'كَمْ يَوْمًا فِي الْأُسْبُوع؟ = 7 / 5 / 10 / 12 / 6 / 8',
  ],
};

/** Things that children know, with short names in at least two of our languages. */
const WORDS = [
  'apple', 'banana', 'orange', 'pear', 'lemon', 'cherry', 'carrot', 'tomato', 'bread', 'cheese', 'egg', 'milk', 'cake', 'honey',
  'cow', 'horse', 'sheep', 'hen', 'duck', 'goat', 'dog', 'cat', 'bee', 'frog', 'lion', 'monkey', 'zebra', 'tiger', 'bear', 'fox', 'snake', 'fish', 'whale', 'crab',
  'sun', 'moon', 'star', 'cloud', 'rain', 'tree', 'flower', 'leaf', 'eye', 'nose', 'hand', 'foot', 'car', 'bus', 'train', 'boat', 'book', 'pencil', 'ball', 'house', 'bed', 'lamp', 'clock', 'cup', 'key', 'hat', 'shoe',
];

const games: ActivitySeed[] = [
  {
    id: 'clever-questions', world: 'discovery-world', template: 'questions-about-the-world', ages: [6, 12], skills: ['animals-of-the-world', 'planets'],
    title: text('Clever questions', 'Questions de petits curieux', 'أَسْئِلَةٌ لِلْأَذْكِيَاء'),
    resources: [],
  },
  {
    id: 'the-word-detectives', world: 'letter-forest', template: 'name-the-word-class', ages: [7, 12], skills: ['word-classes'],
    title: text('The word detectives', 'Les détectives des mots', 'مُحَقِّقُو الْكَلِمَات'),
    resources: [],
  },
  {
    id: 'quick-eyes', world: 'letter-forest', template: 'did-you-see-it', ages: [6, 10], skills: ['reading-fluently'],
    title: text('Quick eyes', 'Des yeux de lynx', 'عُيُونٌ سَرِيعَة'),
    resources: WORDS,
  },
  {
    id: 'quiz-of-the-class', world: 'discovery-world', template: 'my-own-questions', ages: [6, 12], skills: ['school-things'],
    title: text('The quiz of our class', 'Le quiz de la classe', 'أَسْئِلَةُ صَفِّنَا'),
    preset: { own: QUESTIONS }, resources: [],
  },
];

export default games;

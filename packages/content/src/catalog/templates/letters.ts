import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'the-missing-letter', engineId: 'letters', group: 'language', preset: { mode: 'missing' },
    name: text('The missing letter', 'La lettre qui manque', 'الْحَرْفُ النَّاقِص'),
    description: text(
      'A picture and its word with a gap. Children put the missing letter in, from three letters at first, later with a whole keyboard.',
      'Une image et son mot avec un trou. Les enfants remettent la lettre qui manque : d’abord parmi trois lettres, plus tard avec tout un clavier.',
      'صورة وكلمتها وفيها فراغ. يضع الأطفال الحرف الناقص: من ثلاثة أحرف أولًا، ثم من لوحة مفاتيح كاملة.',
    ),
  },
  {
    id: 'guess-the-word', engineId: 'letters', group: 'language', preset: { mode: 'guess' },
    name: text('Guess the word', 'Devine le mot', 'لِنَحْزِرِ الْكَلِمَة'),
    description: text(
      'A hidden word, letter by letter. Every letter found lets a flower grow, every other one brings a small cloud. After seven clouds it rains, and the flowers bloom all the same.',
      'Un mot caché, lettre par lettre. Chaque lettre trouvée fait pousser une fleur, chaque autre amène un petit nuage. Au septième nuage, il pleut, et les fleurs s’ouvrent quand même.',
      'كلمة مخفية تُكتشف حرفًا حرفًا. كل حرف صحيح تنمو معه زهرة، وكل حرف آخر يجلب غيمة صغيرة. عند الغيمة السابعة تمطر، وتتفتح الأزهار أيضًا.',
    ),
  },
  {
    id: 'letter-in-the-word', engineId: 'letters', group: 'language', preset: { mode: 'in-word' },
    name: text('The letter in the word', 'La lettre dans le mot', 'الْحَرْفُ فِي الْكَلِمَة'),
    description: text(
      'Balloons carry pictures and their words. Children touch the words that have the letter: at the beginning, anywhere, or two letters that make one sound.',
      'Des ballons portent des images et leurs mots. Les enfants touchent les mots qui ont la lettre : au début, n’importe où, ou deux lettres qui font un seul son.',
      'بالونات تحمل صورًا وكلماتها. يلمس الأطفال الكلمات التي فيها الحرف: في أولها، أو في أي مكان، أو فيها حرف مد.',
    ),
  },
  {
    id: 'build-the-word', engineId: 'letters', group: 'language', preset: { mode: 'build' },
    name: text('Build the word', 'Construis le mot', 'لِنَبْنِ الْكَلِمَة'),
    description: text(
      'A picture and the letters of its word, mixed up. Short words with an outline at first, later long ones with one letter too many.',
      'Une image et les lettres de son mot, mélangées. D’abord des mots courts avec un modèle, plus tard des mots longs avec une lettre en trop.',
      'صورة وحروف كلمتها مبعثرة. كلمات قصيرة مع أثر الحروف أولًا، ثم كلمات طويلة مع حرف زائد.',
    ),
  },
];

export default templates;

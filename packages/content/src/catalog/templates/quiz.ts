import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'my-own-questions', engineId: 'quiz', group: 'language',
    // A list of questions that somebody has written is asked to its end.
    preset: { mode: 'own', levels: { 1: { rounds: 40 }, 2: { rounds: 40 }, 3: { rounds: 40 } } },
    name: text('Quiz', 'Quiz', 'أَسْئِلَةٌ وَأَجْوِبَة'),
    description: text(
      'Write your own questions, one in each line, with two to six answers. The game reads them aloud and mixes the answers.',
      'Écrivez vos propres questions, une par ligne, avec deux à six réponses. Le jeu les lit à voix haute et mélange les réponses.',
      'اكتب أسئلتك الخاصة، سؤالًا في كل سطر، مع جوابين إلى ستة أجوبة. تقرأها اللعبة بصوت عال وتخلط الأجوبة.',
    ),
  },
  {
    id: 'questions-about-the-world', engineId: 'quiz', group: 'science', preset: { mode: 'world' },
    name: text('Questions about the world', 'Questions sur le monde', 'أَسْئِلَةٌ عَنِ الْعَالَم'),
    description: text(
      'Ready-made questions about animals, nature, the body, the Earth and everyday life. After each answer, children learn one surprising thing more. You choose the topics.',
      'Des questions toutes prêtes sur les animaux, la nature, le corps, la Terre et la vie de tous les jours. Après chaque réponse, une petite surprise à découvrir. Vous choisissez les thèmes.',
      'أسئلة جاهزة عن الحيوانات والطبيعة والجسم والأرض والحياة اليومية. بعد كل جواب يتعلم الأطفال معلومة مدهشة. ويمكنك اختيار الموضوعات.',
    ),
  },
  {
    id: 'name-the-word-class', engineId: 'quiz', group: 'language', preset: { mode: 'grammar' },
    name: text('Word detectives', 'Les détectives des mots', 'مُحَقِّقُو الْكَلِمَات'),
    description: text(
      'Children find nouns and verbs in a sentence, and later adjectives, pronouns, articles and adverbs. Arabic has its own word classes.',
      'Les enfants trouvent les noms et les verbes d’une phrase, puis les adjectifs, les pronoms, les articles et les adverbes. L’arabe a ses propres classes de mots.',
      'يبحث الأطفال في الجملة عن الاسم والفعل والحرف، ثم عن الصفة والضمير. وللإنكليزية والفرنسية أقسام كلام خاصة بهما.',
    ),
  },
  {
    id: 'did-you-see-it', engineId: 'quiz', group: 'language',
    preset: { mode: 'spot', levels: { 1: { rounds: 4 }, 2: { rounds: 4 }, 3: { rounds: 4 } } },
    name: text('Did you see it?', 'L’as-tu vu ?', 'هَلْ رَأَيْنَاهَا؟'),
    description: text(
      'Words appear for a moment, one after the other. Then children say which ones they have read. You choose the pictures whose names appear, the pace and the direction.',
      'Des mots apparaissent un instant, l’un après l’autre. Ensuite, les enfants disent lesquels ils ont lus. Vous choisissez les images dont les noms apparaissent, la vitesse et la direction.',
      'تظهر كلمات لحظة قصيرة، الواحدة بعد الأخرى، ثم يقول الأطفال أيها قرأوا. تختار أنت الصور التي تظهر أسماؤها والسرعة والاتجاه.',
    ),
  },
];

export default templates;

import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'memory-for-two', engineId: 'memory', group: 'strategy',
    preset: { pairing: 'same', against: 'friend', levels: { 1: { pairs: 4, rounds: 2 }, 2: { pairs: 6, rounds: 2 }, 3: { pairs: 9, rounds: 1 } } },
    name: text('Memory for two', 'Memory à deux', 'ذَاكِرَةٌ لِاثْنَيْن'),
    description: text(
      'Two children take turns, or a child plays against the friend on the screen. A pair gives another turn, and whoever finds more pairs wins.',
      'Deux enfants jouent chacun leur tour, ou un enfant joue contre l’ami à l’écran. Une paire donne le droit de rejouer, et celui qui trouve le plus de paires gagne.',
      'يلعب طفلان بالتناوب، أو يلعب طفل ضد الصديق على الشاشة. من يجد زوجًا يلعب مرة أخرى، ويفوز من يجد أزواجًا أكثر.',
    ),
  },
  {
    id: 'sound-pairs', engineId: 'memory', group: 'creative', preset: { pairing: 'sounds' },
    name: text('Sound pairs', 'Paires de sons', 'أَزْوَاجُ الْأَصْوَات'),
    description: text(
      'Every card makes a sound: animals and things, instruments, then little tunes. Which two sound the same?',
      'Chaque carte fait un son : des animaux et des choses, des instruments, puis de petites mélodies. Lesquelles font le même ?',
      'لكل بطاقة صوت: حيوانات وأشياء، ثم آلات موسيقية، ثم ألحان قصيرة. أي بطاقتين لهما الصوت نفسه؟',
    ),
  },
  {
    id: 'big-and-small-letters', engineId: 'memory', group: 'language', preset: { pairing: 'case' },
    name: text('Big and small letters', 'Majuscules et minuscules', 'الْحَرْفُ فِي الْكَلِمَة'),
    description: text(
      'Find each capital and its small letter. In Arabic, a letter and the form it takes inside a word.',
      'Retrouver chaque majuscule et sa minuscule. En arabe, une lettre et la forme qu’elle prend dans un mot.',
      'إيجاد كل حرف وشكله في أول الكلمة أو وسطها أو آخرها. وفي الإنجليزية والفرنسية: الحرف الكبير والحرف الصغير.',
    ),
  },
  {
    id: 'number-and-quantity', engineId: 'memory', group: 'math', preset: { pairing: 'quantity' },
    name: text('Numbers and things', 'Nombres et quantités', 'الْعَدَدُ وَالْأَشْيَاء'),
    description: text(
      'A number and as many things make a pair: 5 and five apples.',
      'Un nombre et autant de choses forment une paire : 5 et cinq pommes.',
      'العدد وأشياء بعدده يكوّنان زوجًا: العدد 5 وخمس تفاحات.',
    ),
  },
  {
    id: 'sum-pairs', engineId: 'memory', group: 'math', preset: { pairing: 'sum' },
    name: text('Sum pairs', 'Paires de calculs', 'الْعَمَلِيَّةُ وَنَاتِجُهَا'),
    description: text(
      'A sum and its result make a pair. Plus, minus, times or divided by, with small or big numbers.',
      'Un calcul et son résultat forment une paire. Additions, soustractions, multiplications ou divisions, avec de petits ou de grands nombres.',
      'العملية وناتجها يكوّنان زوجًا: جمع أو طرح أو ضرب أو قسمة، بأعداد صغيرة أو كبيرة.',
    ),
  },
];

export default templates;

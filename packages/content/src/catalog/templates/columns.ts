import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'add-in-columns', engineId: 'columns', group: 'math', preset: { mode: 'plus' },
    name: text('Add in columns', 'Poser une addition', 'الْجَمْعُ الْعَمُودِيّ'),
    description: text(
      'Children add digit under digit on squared paper, first without carrying, then with it. Blocks show how ten ones become a ten. You can write your own sums.',
      'Les enfants posent des additions sur du papier quadrillé, d’abord sans retenue, puis avec. Des cubes montrent comment dix unités font une dizaine. Vous pouvez écrire vos propres opérations.',
      'يجمع الأطفال رقمًا تحت رقم على ورق مربّعات، من دون حمل أولًا ثم مع الحمل. وتُظهر المكعبات كيف تصبح عشرة آحاد عشرةً واحدة. ويمكنكم كتابة عمليات من اختياركم.',
    ),
  },
  {
    id: 'subtract-in-columns', engineId: 'columns', group: 'math', preset: { mode: 'minus' },
    name: text('Take away in columns', 'Poser une soustraction', 'الطَّرْحُ الْعَمُودِيّ'),
    description: text(
      'Children take away digit under digit. Choose the way you teach: break a ten into ten ones, or add ten above and one ten below.',
      'Les enfants posent des soustractions. Choisissez votre méthode : casser une dizaine en dix unités, ou ajouter dix en haut et une dizaine en bas.',
      'يطرح الأطفال رقمًا تحت رقم. اختاروا الطريقة التي تعلّمونها: تفكيك عشرة إلى عشرة آحاد، أو إضافة عشرة في الأعلى وعشرة في الأسفل.',
    ),
  },
  {
    id: 'multiply-in-columns', engineId: 'columns', group: 'math',
    preset: { mode: 'times', levels: { 1: { digits: 2 }, 2: { digits: 2 }, 3: { digits: 3 } } },
    name: text('Multiply in columns', 'Poser une multiplication', 'الضَّرْبُ الْعَمُودِيّ'),
    description: text(
      'Children multiply a number of two or three digits by one digit, column by column, and carry what is too much.',
      'Les enfants multiplient un nombre de deux ou trois chiffres par un seul chiffre, colonne par colonne, avec les retenues.',
      'يضرب الأطفال عددًا من رقمين أو ثلاثة أرقام في رقم واحد، عمودًا بعد عمود، مع حمل ما يزيد على تسعة.',
    ),
  },
];

export default templates;

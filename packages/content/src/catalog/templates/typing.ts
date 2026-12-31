import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'press-any-key', engineId: 'typing', group: 'digital', preset: { mode: 'free' },
    name: text('Press any key', 'Appuie sur une touche', 'لِنَضْغَطْ عَلَى أَيِّ مِفْتَاح'),
    description: text(
      'Every key makes a huge letter appear, with its sound and a picture that begins with it. Digits show that many things. Nothing can go wrong.',
      'Chaque touche fait apparaître une lettre géante, avec son nom et une image qui commence par elle. Un chiffre montre autant d’objets. On ne peut pas se tromper.',
      'كل مفتاح يُظهر حرفًا كبيرًا مع اسمه وصورة تبدأ به. والرقم يُظهر العدد نفسه من الأشياء. لا مجال للخطأ.',
    ),
  },
  {
    id: 'catch-the-letters', engineId: 'typing', group: 'digital', preset: { mode: 'letters' },
    name: text('Catch the letters', 'Attrape les lettres', 'لِنَلْتَقِطِ الْحُرُوف'),
    description: text(
      'Letters float down on parachutes, balloons and leaves, and their key lets them pop. Those that land wait on the grass, so nobody loses.',
      'Des lettres descendent en parachute, en ballon ou sur une feuille, et leur touche les fait éclater. Celles qui se posent attendent dans l’herbe : personne ne perd.',
      'تهبط الحروف بالمظلات والبالونات وأوراق الشجر، ومفتاح كل حرف يفرقعه. وما يصل إلى العشب ينتظر هناك، فلا أحد يخسر.',
    ),
  },
  {
    id: 'type-the-words', engineId: 'typing', group: 'digital', preset: { mode: 'words' },
    name: text('Type the words', 'Écris les mots', 'لِنَكْتُبِ الْكَلِمَات'),
    description: text(
      'Children type the name of a picture letter by letter. First the letters stand in their places, later the word hides after a moment.',
      'Les enfants tapent le nom d’une image lettre par lettre. Au début, les lettres sont à leur place ; plus tard, le mot se cache après un instant.',
      'يكتب الأطفال اسم الصورة حرفًا حرفًا. في البداية تظهر الحروف في أماكنها، ثم تختفي الكلمة بعد لحظة.',
    ),
  },
  {
    id: 'count-the-dice', engineId: 'typing', group: 'math', preset: { mode: 'dice' },
    name: text('Count the dice', 'Compte les dés', 'لِنَعُدَّ نِقَاطَ النَّرْد'),
    description: text(
      'Dice come down on parachutes, and children type how many dots they see: up to 6 at first, then two dice or a domino up to 12.',
      'Des dés descendent en parachute, et les enfants tapent le nombre de points : jusqu’à 6 au début, puis deux dés ou un domino jusqu’à 12.',
      'تهبط أحجار النرد بالمظلات، ويكتب الأطفال عدد النقاط: حتى 6 في البداية، ثم حجران أو حجر دومينو حتى 12.',
    ),
  },
  {
    id: 'write-freely', engineId: 'typing', group: 'digital', preset: { mode: 'write' },
    name: text('Write freely', 'Écris librement', 'لِنَكْتُبْ مَا نُحِبّ'),
    description: text(
      'A white page and a keyboard. Children write what they like, make the letters bigger or smaller and can hear their text. Nothing is saved.',
      'Une page blanche et un clavier. Les enfants écrivent ce qu’ils veulent, agrandissent ou réduisent les lettres et peuvent écouter leur texte. Rien n’est enregistré.',
      'صفحة بيضاء ولوحة مفاتيح. يكتب الأطفال ما يشاؤون، ويكبّرون الحروف أو يصغّرونها، ويمكنهم سماع نصهم. لا يُحفظ شيء.',
    ),
  },
];

export default templates;

import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'follow-the-path', engineId: 'trace', group: 'logic', preset: { mode: 'lines' },
    name: text('Follow the path', 'Suis le chemin', 'لِنَتْبَعِ الطَّرِيق'),
    description: text(
      'Children lead somebody home along straight lines, waves, zigzags and loops. The first step towards writing.',
      'Les enfants guident un personnage jusqu’à son but : lignes droites, vagues, zigzags et boucles. Le premier pas vers l’écriture.',
      'يقود الأطفال رفيقا إلى هدفه على خطوط مستقيمة وأمواج وخطوط متعرجة وحلقات. إنها الخطوة الأولى نحو الكتابة.',
    ),
  },
  {
    id: 'trace-letters', engineId: 'trace', group: 'language', preset: { mode: 'letters', letterCase: 'small' },
    name: text('Write the letters', 'Écris les lettres', 'لِنَكْتُبِ الْحُرُوف'),
    description: text(
      'Small letters in English and French, and all 28 letters in Arabic, stroke by stroke and in the right direction. At level 3 children write on an empty sheet, with a small model beside it.',
      'Les minuscules en français et en anglais, les 28 lettres en arabe, trait par trait et dans le bon sens. Au niveau 3, les enfants écrivent sur une feuille vide, à côté d’un petit modèle.',
      'الحروف العربية الثمانية والعشرون، والحروف الصغيرة في الإنكليزية والفرنسية، خطًا بعد خط وفي الاتجاه الصحيح. في المستوى الثالث يكتب الأطفال على صفحة فارغة وبجانبها نموذج صغير.',
    ),
  },
  {
    id: 'trace-capitals', engineId: 'trace', group: 'language', preset: { mode: 'letters', letterCase: 'capitals' },
    name: text('Write the capital letters', 'Écris les majuscules', 'لِنَكْتُبِ الْحُرُوفَ الْكَبِيرَة'),
    description: text(
      'The 26 capital letters, for children who read English or French. They are easier to write than small letters.',
      'Les 26 majuscules, pour les enfants qui lisent le français ou l’anglais. Elles sont plus faciles à tracer que les minuscules.',
      'الحروف الكبيرة الستة والعشرون لمن يقرأ الإنكليزية أو الفرنسية. كتابتها أسهل من كتابة الحروف الصغيرة.',
    ),
  },
  {
    id: 'trace-numbers', engineId: 'trace', group: 'math', preset: { mode: 'digits' },
    name: text('Write the numbers', 'Écris les chiffres', 'لِنَكْتُبِ الْأَرْقَام'),
    description: text(
      'The numbers from 0 to 9, stroke by stroke. Children who read Arabic numerals write ٠ to ٩.',
      'Les chiffres de 0 à 9, trait par trait. Les enfants qui lisent les chiffres arabes orientaux écrivent de ٠ à ٩.',
      'الأرقام من 0 إلى 9 خطًا بعد خط. ومن يقرأ الأرقام المشرقية يكتب من ٠ إلى ٩.',
    ),
  },
  {
    id: 'trace-shapes', engineId: 'trace', group: 'logic', preset: { mode: 'shapes' },
    name: text('Draw the shapes', 'Dessine les formes', 'لِنَرْسُمِ الْأَشْكَال'),
    description: text(
      'Circle, square, triangle, star, house and more. The finished shape is filled with colour and smiles.',
      'Cercle, carré, triangle, étoile, maison et d’autres. La forme terminée se remplit de couleur et sourit.',
      'دائرة ومربع ومثلث ونجمة وبيت وغيرها. يمتلئ الشكل عند اكتماله باللون ويبتسم.',
    ),
  },
];

export default templates;

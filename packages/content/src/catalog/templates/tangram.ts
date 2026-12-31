import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'first-shapes-picture', engineId: 'tangram', group: 'logic', preset: { mode: 'first' },
    name: text('Pictures from shapes', 'Images en formes', 'صُوَرٌ مِنْ أَشْكَال'),
    description: text(
      'Children lay simple pictures from big circles, bars, squares and triangles. Every place can be seen on the board.',
      'Les enfants composent des images simples avec de grands ronds, barres, carrés et triangles. Chaque place est visible sur le plateau.',
      'يركّب الأطفال صورًا بسيطة من دوائر وعصيّ ومربعات ومثلثات كبيرة. كل مكان ظاهر على اللوحة.',
    ),
  },
  {
    id: 'tangram', engineId: 'tangram', group: 'logic', preset: { mode: 'tangram' },
    name: text('Tangram', 'Le tangram', 'التَّانْغْرَام'),
    description: text(
      'Children fill a figure with the seven pieces of the tangram, first with outlines to help, later with the silhouette alone. Every arrangement that fills it is right.',
      'Les enfants remplissent une figure avec les sept pièces du tangram, d’abord avec des contours, puis avec la silhouette seule. Tout assemblage qui la remplit est juste.',
      'يملأ الأطفال شكلًا بقطع التانغرام السبع، بمساعدة الحدود أولًا ثم بالظل وحده. كل ترتيب يملأ الشكل صحيح.',
    ),
  },
];

export default templates;

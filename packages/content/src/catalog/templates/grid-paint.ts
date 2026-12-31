import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'paint-the-squares', engineId: 'grid-paint', group: 'creative',
    preset: { mode: 'free', levels: { 1: { rounds: 3 }, 2: { rounds: 3 }, 3: { rounds: 3 } } },
    name: text('Paint the squares', 'Colorie les cases', 'لِنُلَوِّنِ الْمُرَبَّعَات'),
    description: text(
      'Children paint big squares with a finger or the mouse. On the big board, mirrors paint along. At the end the picture plays itself as a tune.',
      'Les enfants colorient de grandes cases avec le doigt ou la souris. Sur le grand plateau, des miroirs peignent avec eux. À la fin, l’image devient une petite musique.',
      'يلون الأطفال مربعات كبيرة بالإصبع أو بالفأرة. وعلى اللوح الكبير ترسم المرايا معهم. وفي النهاية تتحول الصورة إلى لحن قصير.',
    ),
  },
  {
    id: 'copy-the-pattern', engineId: 'grid-paint', group: 'creative', preset: { mode: 'copy' },
    name: text('Paint the same picture', 'Peins la même image', 'لِنَرْسُمِ الصُّورَةَ نَفْسَهَا'),
    description: text(
      'Children copy pictures and patterns square by square, from 3 × 3 to 8 × 8. Also a worksheet on squared paper.',
      'Les enfants reproduisent des images et des motifs case par case, de 3 × 3 à 8 × 8. Aussi en fiche quadrillée.',
      'ينقل الأطفال صورًا وزخارف مربعًا بعد مربع، من 3 × 3 إلى 8 × 8. وتتوفر أيضًا ورقة عمل بمربعات.',
    ),
  },
  {
    id: 'mirror-the-pattern', engineId: 'grid-paint', group: 'creative', preset: { mode: 'mirror' },
    name: text('In the mirror', 'Dans le miroir', 'فِي الْمِرْآة'),
    description: text(
      'Half of a picture is there, and children paint its mirror image. At level 3 the mirror also lies like a lake.',
      'La moitié d’une image est donnée ; les enfants peignent son reflet. Au niveau 3, le miroir est aussi couché comme un lac.',
      'نصف الصورة موجود، ويرسم الأطفال انعكاسه في المرآة. وفي المستوى الثالث تكون المرآة أفقية أيضًا مثل بحيرة.',
    ),
  },
  {
    id: 'lay-the-mosaic', engineId: 'grid-paint', group: 'logic', preset: { mode: 'mosaic' },
    name: text('Lay the mosaic', 'La mosaïque', 'لِنَصْنَعِ الْفُسَيْفِسَاء'),
    description: text(
      'Children rebuild a mosaic from squares, circles, triangles and half circles, and take care which way each tile points.',
      'Les enfants refont une mosaïque avec des carrés, des ronds, des triangles et des demi-ronds, en observant l’orientation de chaque pièce.',
      'يعيد الأطفال صنع فسيفساء من مربعات ودوائر ومثلثات وأنصاف دوائر، وينتبهون إلى اتجاه كل قطعة.',
    ),
  },
];

export default templates;

import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'colour-the-island', engineId: 'map-colors', group: 'logic', preset: { form: 'map' },
    name: text('Colour the island', 'Colorie l’île', 'لِنُلَوِّنِ الْجَزِيرَة'),
    description: text(
      'Every region of the island gets a colour, and neighbours never have the same one. You choose how many regions there are and whether there is a colour to spare. Every island is new. Also a worksheet.',
      'Chaque région de l’île reçoit une couleur, et deux voisines n’ont jamais la même. Vous choisissez le nombre de régions et s’il y a une couleur de plus que nécessaire. L’île change à chaque fois. Aussi en fiche.',
      'لكل منطقة في الجزيرة لون، ولا يكون لمنطقتين متجاورتين اللون نفسه. تختار عدد المناطق، وهل يوجد لون إضافي. الجزيرة جديدة في كل مرة. وتتوفر أيضًا ورقة عمل.',
    ),
  },
  {
    id: 'colour-the-lamps', engineId: 'map-colors', group: 'logic', preset: { form: 'net' },
    name: text('Colour the lamps', 'Colorie les lampes', 'لِنُلَوِّنِ الْمَصَابِيح'),
    description: text(
      'Lamps hang on ropes, and two lamps on one rope shine in different colours. Older children learn to think ahead: which lamp has only one colour left? Also a worksheet.',
      'Des lampes sont reliées par des cordes, et deux lampes reliées brillent de couleurs différentes. Les plus grands apprennent à prévoir : à quelle lampe ne reste-t-il qu’une seule couleur ? Aussi en fiche.',
      'مصابيح تربطها حبال، وكل مصباحين على حبل واحد يضيئان بلونين مختلفين. يتعلم الأكبر سنًا التفكير مسبقًا: أي مصباح بقي له لون واحد فقط؟ وتتوفر أيضًا ورقة عمل.',
    ),
  },
];

export default templates;

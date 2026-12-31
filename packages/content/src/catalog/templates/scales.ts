import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'keep-the-balance', engineId: 'scales', group: 'math', preset: { mode: 'things' },
    name: text('Keep the balance', 'En équilibre', 'لِنَحْفَظِ التَّوَازُن'),
    description: text(
      'Children fill the empty pan until the scales are in balance. First the same things lie on both sides, later one thing weighs as much as two, three or four others.',
      'Les enfants remplissent le plateau vide jusqu’à l’équilibre. D’abord avec les mêmes objets des deux côtés, puis avec un objet qui pèse autant que deux, trois ou quatre autres.',
      'يملأ الأطفال الكفة الفارغة حتى يتوازن الميزان. في البداية توضع الأشياء نفسها في الجهتين، ثم يصبح وزن شيء واحد مساويًا لوزن شيئين أو ثلاثة أو أربعة.',
    ),
  },
  {
    id: 'balance-the-numbers', engineId: 'scales', group: 'math', preset: { mode: 'numbers' },
    name: text('Balance the numbers', 'Des nombres en équilibre', 'أَعْدَادٌ فِي تَوَازُن'),
    description: text(
      'Two weights lie on one side: which ones make the same on the other? Children meet the equals sign, add up to 10, 20 or 100, and subtract with weights on both pans.',
      'Deux poids sont posés d’un côté : lesquels font autant de l’autre ? Les enfants découvrent le signe égal, additionnent jusqu’à 10, 20 ou 100 et soustraient avec des poids sur les deux plateaux.',
      'وزنان في جهة: ما الأوزان التي تساويهما في الجهة الأخرى؟ يكتشف الأطفال علامة المساواة، ويجمعون حتى 10 أو 20 أو 100، ويطرحون بوضع أوزان على الكفتين.',
    ),
  },
  {
    id: 'how-heavy-is-it', engineId: 'scales', group: 'math', preset: { mode: 'weigh' },
    name: text('How heavy is it?', 'Combien ça pèse ?', 'كَمْ يَزِن؟'),
    description: text(
      'Children weigh a parcel with real weights and choose the right label. In whole kilograms, in grams, or both: 1 kg 250 g = 1250 g. Ounces and pounds are possible, too.',
      'Les enfants pèsent un colis avec de vrais poids et choisissent la bonne étiquette. En kilogrammes, en grammes ou les deux : 1 kg 250 g = 1250 g. Les onces et les livres sont aussi possibles.',
      'يزن الأطفال طردًا بأوزان حقيقية ويختارون الملصق الصحيح: بالكيلوغرام أو بالغرام أو بكليهما: 1 كغ 250 غ = 1250 غ. ويمكن اختيار الأونصة والباوند أيضًا.',
    ),
  },
];

export default templates;

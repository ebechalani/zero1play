import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'rocket-sums', engineId: 'sums', group: 'math', preset: { mode: 'rocket', signs: ['plus'] },
    name: text('Sums that lift a rocket', 'Des calculs pour la fusée', 'مَسَائِلُ تَرْفَعُ الصَّارُوخ'),
    description: text(
      'Ten sums, and every right answer lifts the rocket: past the clouds and the moon, to another planet. Plus, minus, times, divided or mixed.',
      'Dix calculs, et chaque bonne réponse fait monter la fusée : au-delà des nuages et de la Lune, jusqu’à une autre planète. Additions, soustractions, multiplications, divisions ou mélange.',
      'عشر مسائل، وكل جواب صحيح يرفع الصاروخ: فوق الغيوم والقمر، حتى كوكب آخر. جمع أو طرح أو ضرب أو قسمة أو خليط منها.',
    ),
  },
  {
    id: 'times-tables', engineId: 'sums', group: 'math', preset: { mode: 'rocket', signs: ['times'] },
    name: text('Times tables', 'Les tables de multiplication', 'جَدْوَلُ الضَّرْب'),
    description: text(
      'Children practise the times tables you choose, and a rocket flies higher with every answer.',
      'Les enfants s’entraînent sur les tables que vous choisissez, et une fusée monte à chaque réponse.',
      'يتدرب الأطفال على جداول الضرب التي تختارونها، ويرتفع صاروخ مع كل جواب.',
    ),
  },
  {
    id: 'friends-of-ten', engineId: 'sums', group: 'math', preset: { mode: 'ten' },
    name: text('Friends of ten', 'Les amis de dix', 'أَصْدِقَاءُ الْعَشَرَة'),
    description: text(
      'Children fill a box up to ten, find two numbers that make ten, and stop at ten to solve larger sums.',
      'Les enfants complètent une boîte jusqu’à dix, trouvent deux nombres qui font dix et passent par la dizaine pour de plus grands calculs.',
      'يكمل الأطفال علبة حتى العشرة، ويجدون عددين مجموعهما عشرة، ويتوقفون عند العشرة ليحلّوا مسائل أكبر.',
    ),
  },
  {
    id: 'the-magic-hat', engineId: 'sums', group: 'math', preset: { mode: 'hat' },
    name: text('The magic hat', 'Le chapeau magique', 'الْقُبَّعَةُ السِّحْرِيَّة'),
    description: text(
      'Things go into a hat and some come out again. Children keep track, and in the end everybody counts together.',
      'Des objets entrent dans un chapeau, certains en ressortent. Les enfants suivent, et à la fin tout le monde compte ensemble.',
      'تدخل أشياء في قبعة ويخرج بعضها. يتابع الأطفال ما يحدث، وفي النهاية يعدّ الجميع معًا.',
    ),
  },
];

export default templates;

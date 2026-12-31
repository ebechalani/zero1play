import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'the-journey-of-water', engineId: 'lab', group: 'science', preset: { scene: 'water' },
    name: text('The journey of water', 'Le voyage de l’eau', 'رِحْلَةُ الْمَاء'),
    description: text(
      'Children send a drop round the water cycle: the sun warms the sea, the wind pushes the cloud, rain and snow fall, and through the water tower and the sewage works everything comes back to the sea.',
      'Les enfants font voyager une goutte : le soleil chauffe la mer, le vent pousse le nuage, la pluie et la neige tombent, puis tout revient à la mer en passant par le château d’eau et la station d’épuration.',
      'يرسل الأطفال قطرة في دورة الماء: تدفئ الشمس البحر، وتدفع الريح الغيمة، ويسقط المطر والثلج، ثم يعود الماء إلى البحر مرورًا بالخزان ومحطة التنقية.',
    ),
  },
  {
    id: 'the-canal-lock', engineId: 'lab', group: 'science', preset: { scene: 'lock' },
    name: text('The canal lock', 'L’écluse', 'هَوِيسُ الْقَنَاة'),
    description: text(
      'Children lift and lower boats with nothing but water. They open gates and sluices in the right order and see why a gate only opens when the water is equally high on both sides.',
      'Les enfants font monter et descendre des bateaux rien qu’avec de l’eau. Ils ouvrent portes et vannes dans le bon ordre et voient pourquoi une porte ne s’ouvre que si l’eau est à la même hauteur des deux côtés.',
      'يرفع الأطفال القوارب وينزلونها بالماء وحده. يفتحون البوابات والصمامات بالترتيب الصحيح ويرون لماذا لا تنفتح البوابة إلا إذا تساوى الماء في الجهتين.',
    ),
  },
  {
    id: 'power-for-the-town', engineId: 'lab', group: 'science', preset: { scene: 'energy' },
    name: text('Power for the town', 'De l’électricité pour la ville', 'كَهْرَبَاءُ الْمَدِينَة'),
    description: text(
      'Children light up a small town with sun, wind and water. What is made and what is used have to match, also when clouds come, the wind stops and evening falls.',
      'Les enfants éclairent une petite ville avec le soleil, le vent et l’eau. Il faut produire autant qu’on utilise, même quand les nuages arrivent, que le vent tombe et que le soir vient.',
      'ينير الأطفال مدينة صغيرة بالشمس والرياح والماء. يجب أن يتساوى ما ننتجه وما نستهلكه، حتى حين تأتي الغيوم وتتوقف الرياح ويحل المساء.',
    ),
  },
];

export default templates;

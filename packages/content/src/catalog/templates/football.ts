import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'kick-the-ball', engineId: 'football', group: 'strategy', preset: {},
    name: text('Kick the ball', 'Tire au but', 'نَرْكُلُ الْكُرَة'),
    description: text(
      'Children pull the ball back, see where it will go and how hard, and shoot. First at a big goal, then around cones and past a keeper, and at the top level off the boards.',
      'Les enfants tirent le ballon en arrière, voient où il ira et avec quelle force, puis le lâchent. D’abord vers un grand but, puis entre des cônes et loin du gardien, enfin en passant par les bandes.',
      'يسحب الأطفال الكرة إلى الخلف فيرون اتجاهها وقوتها، ثم يتركونها. أولًا نحو مرمى كبير، ثم بين الأقماع وبعيدًا عن الحارس، وأخيرًا بمساعدة الحواجز.',
    ),
  },
  {
    id: 'goalkeeper-for-two', engineId: 'football', group: 'strategy', preset: { keeper: 'child' },
    name: text('Shoot and catch for two', 'Tireur et gardien, à deux', 'نُسَدِّدُ وَنَلْتَقِطُ مَعًا'),
    description: text(
      'Two children play at one screen. One shoots, the other moves the keeper with a finger or with the keys A and D. A goal counts for one, a caught ball for the other.',
      'Deux enfants jouent sur le même écran. L’un tire, l’autre déplace le gardien avec le doigt ou les touches A et D. Un but compte pour l’un, un ballon arrêté pour l’autre.',
      'يلعب طفلان على شاشة واحدة. أحدهما يسدد، والآخر يحرّك الحارس بإصبعه أو بالمفتاحين A وD. الهدف نقطة للأول، والكرة التي يمسكها الحارس نقطة للثاني.',
    ),
  },
];

export default templates;

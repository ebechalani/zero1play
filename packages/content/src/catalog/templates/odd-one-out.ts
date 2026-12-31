import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'odd-one-out', engineId: 'odd-one-out', group: 'logic', preset: { by: 'kind' },
    name: text('Odd one out', 'Trouve l’intrus', 'مَا الْمُخْتَلِف؟'),
    description: text(
      'Some pictures belong together and one does not. The game finds groups itself: animals, things of one colour, everything that flies. Or you choose the strangers. With things that make a sound, children can also listen for the odd one.',
      'Plusieurs images vont ensemble, une seule est l’intrus. Le jeu forme lui-même les groupes : animaux, objets d’une même couleur, tout ce qui vole. Vous pouvez aussi choisir les intrus. Avec des choses qui font du bruit, l’intrus se trouve à l’oreille.',
      'صور تنتمي إلى مجموعة واحدة وصورة لا تنتمي إليها. تجد اللعبة المجموعات بنفسها: حيوانات، أشياء بلون واحد، كل ما يطير. ويمكنك أيضًا اختيار الصور الغريبة. ومع الأشياء التي لها صوت يكتشف الأطفال المختلف بالاستماع.',
    ),
  },
  {
    id: 'odd-figure-out', engineId: 'odd-one-out', group: 'logic', preset: { by: 'rule' },
    name: text('The odd figure', 'La figure intruse', 'الشَّكْلُ الْمُخْتَلِف'),
    description: text(
      'One little figure breaks the rule of the others. First it has another shape, colour, size or direction, then other details distract, and finally children look for even numbers, symmetry, mirror images or dots that make ten.',
      'Une petite figure ne suit pas la règle des autres. D’abord par sa forme, sa couleur, sa taille ou sa direction, puis avec des détails qui détournent l’attention, enfin avec des nombres pairs, la symétrie, des images en miroir ou des points qui font dix.',
      'شكل صغير يخالف قاعدة البقية: أولًا في الشكل أو اللون أو الحجم أو الاتجاه، ثم مع تفاصيل تشتت الانتباه، وأخيرًا مع الأعداد الزوجية والتناظر والصور المعكوسة ونقاط مجموعها عشرة.',
    ),
  },
];

export default templates;

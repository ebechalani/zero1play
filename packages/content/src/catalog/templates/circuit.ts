import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

/** Whoever builds freely has all the time in the world, on one board. */
const ONE_BOARD = { 1: { rounds: 1 }, 2: { rounds: 1 }, 3: { rounds: 1 } };

const templates: TemplateDraft[] = [
  {
    id: 'light-the-lamp', engineId: 'circuit', group: 'science', preset: { mode: 'light' },
    name: text('Light the lamp', 'Allume la lampe', 'لِنُضِئِ الْمِصْبَاح'),
    description: text(
      'Children complete electric circuits: a missing wire, a switch, lamps in series and in parallel. Every arrangement that works counts.',
      'Les enfants complètent des circuits électriques : un fil manquant, un interrupteur, des lampes en série et en dérivation. Tout montage qui fonctionne est accepté.',
      'يكمل الأطفال دوائر كهربائية: سلك ناقص، ومفتاح، ومصابيح على التوالي وعلى التوازي. كل تركيب يعمل هو حل صحيح.',
    ),
  },
  {
    id: 'yes-no-gates', engineId: 'circuit', group: 'digital', preset: { mode: 'gates' },
    name: text('Doors for yes and no', 'Les portes du oui et du non', 'أَبْوَابُ نَعَمْ وَلَا'),
    description: text(
      'Children explore the logic gates AND, OR and NOT, later XOR and NAND: which switches open the door to the lamp?',
      'Les enfants explorent les portes logiques ET, OU et NON, puis OU exclusif et NON-ET : quels interrupteurs ouvrent la porte vers la lampe ?',
      'يستكشف الأطفال البوابات المنطقية «و» و«أو» و«النفي»، ثم «أو الحصرية» و«نفي و»: أي المفاتيح تفتح الباب نحو المصباح؟',
    ),
  },
  {
    id: 'build-a-circuit', engineId: 'circuit', group: 'science', preset: { mode: 'free', levels: ONE_BOARD },
    name: text('Build a circuit', 'Construis un circuit', 'لِنُرَكِّبْ دَائِرَةً كَهْرَبَائِيَّة'),
    description: text(
      'An empty board and plenty of parts: children build circuits of their own and see at once where the current flows.',
      'Un plateau vide et beaucoup de pièces : les enfants construisent leurs propres circuits et voient aussitôt où passe le courant.',
      'لوحة فارغة وقطع كثيرة: يركّب الأطفال دوائرهم الخاصة ويرون فورًا أين يسري التيار.',
    ),
  },
];

export default templates;

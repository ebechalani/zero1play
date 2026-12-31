import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'build-the-train', engineId: 'train', group: 'logic', preset: { wagons: 'loads' },
    name: text('Build the train', 'Le train à reconstruire', 'لِنُرَكِّبِ الْقِطَار'),
    description: text(
      'Children look at a train with a tank wagon, a circus tent or a giraffe, send it off and build it again from memory. Later they build it backwards or say which wagon was behind another one.',
      'Les enfants observent un train avec une citerne, un chapiteau ou une girafe, le font partir et le reconstruisent de mémoire. Plus tard, ils le reconstruisent à l’envers ou disent quel wagon se trouvait derrière un autre.',
      'ينظر الأطفال إلى قطار فيه صهريج أو خيمة سيرك أو زرافة، ثم يغادر القطار فيعيدون تركيبه من الذاكرة. وبعد ذلك يركبونه بالعكس أو يقولون أي عربة كانت خلف الأخرى.',
    ),
  },
  {
    id: 'the-loaded-train', engineId: 'train', group: 'logic', preset: { wagons: 'pictures' },
    name: text('The loaded train', 'Le train chargé', 'الْقِطَارُ الْمُحَمَّل'),
    description: text(
      'Your pictures ride on open wagons: animals, fruit, vehicles. Children hear their names, remember who rode where and build the train again.',
      'Vos images voyagent sur des wagons ouverts : animaux, fruits, véhicules. Les enfants entendent leur nom, retiennent la place de chacune et reconstruisent le train.',
      'تسافر صورك على عربات مفتوحة: حيوانات أو فواكه أو مركبات. يسمع الأطفال أسماءها ويتذكرون أماكنها ويعيدون تركيب القطار.',
    ),
  },
];

export default templates;

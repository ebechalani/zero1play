import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'land-softly', engineId: 'pilot', group: 'science', preset: { mode: 'land' },
    name: text('Land softly', 'Se poser en douceur', 'هُبُوطٌ بِلُطْف'),
    description: text(
      'Children brake a falling spaceship with its engine and land it on the Moon, on Mars and on the Earth.',
      'Les enfants freinent un vaisseau qui tombe et le posent sur la Lune, sur Mars et sur la Terre.',
      'يبطئ الأطفال بالمحرك مركبة فضائية تسقط، ويهبطون بها على القمر والمريخ والأرض.',
    ),
  },
  {
    id: 'past-the-planets', engineId: 'pilot', group: 'science', preset: { mode: 'planets' },
    name: text('Past the planets', 'Entre les planètes', 'بَيْنَ الْكَوَاكِب'),
    description: text(
      'Children steer a spaceship past planets that pull it, all the way to the space station.',
      'Les enfants guident un vaisseau entre des planètes qui l’attirent, jusqu’à la station spatiale.',
      'يقود الأطفال مركبة فضائية بين كواكب تجذبها حتى تصل إلى المحطة الفضائية.',
    ),
  },
  {
    id: 'dive-with-the-submarine', engineId: 'pilot', group: 'science', preset: { mode: 'submarine' },
    name: text('Dive with the submarine', 'Plonger en sous-marin', 'الْغَوْصُ بِالْغَوَّاصَة'),
    description: text(
      'Children let water into the tanks to sink and press it out with air to rise. Later they work the propeller and the rudder as well.',
      'Les enfants remplissent les réservoirs d’eau pour descendre et les vident avec de l’air pour monter. Plus tard, ils manœuvrent aussi l’hélice et le gouvernail.',
      'يملأ الأطفال الخزانات بالماء لتنزل الغواصة ويفرغونها بالهواء لتصعد، ثم يتحكمون بالمروحة والدفة أيضًا.',
    ),
  },
];

export default templates;

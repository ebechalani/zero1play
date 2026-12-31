import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-tangram', world: 'logic-lab', template: 'tangram', ages: [4, 12], skills: ['spatial'],
    title: text('Tangram', 'Le tangram', 'التَّانْغْرَام'),
    resources: [],
  },
];

export default games;

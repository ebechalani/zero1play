import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-lights', world: 'logic-lab', template: 'lights', ages: [7, 12], skills: ['reasoning'],
    title: text('Lights out', 'Éteins les lumières', 'لِنُطْفِئِ الْأَضْوَاء'),
    resources: [],
  },
];

export default games;

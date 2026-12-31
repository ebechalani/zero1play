import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'three-arrows', world: 'number-kingdom', template: 'hit-the-target', ages: [6, 10], skills: ['addition-to-10', 'mental-maths'],
    title: text('Three arrows', 'Trois flèches', 'ثَلَاثَةُ أَسْهُم'),
    resources: [],
  },
  {
    id: 'the-melting-stones', world: 'number-kingdom', template: 'reach-the-goal', ages: [7, 11], skills: ['mental-maths'],
    title: text('The melting stones', 'Les pierres qui fondent', 'الْأَحْجَارُ الَّتِي تَنْصَهِر'),
    resources: [],
  },
  {
    id: 'always-twenty-four', world: 'number-kingdom', template: 'make-twenty-four', ages: [9, 12], skills: ['mental-maths', 'times-tables'],
    title: text('Always twenty-four', 'Toujours vingt-quatre', 'دَائِمًا أَرْبَعَةٌ وَعِشْرُون'),
    resources: [],
  },
];

export default games;

import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'two-make-a-new-one', world: 'science-valley', template: 'mix-the-paint', ages: [4, 8], skills: ['mixing-colours'],
    title: text('Two make a new one', 'Deux couleurs en font une autre', 'لَوْنَانِ يَصْنَعَانِ لَوْنًا جَدِيدًا'),
    resources: [],
    // Always two colours, as the title says. White joins them, and then black.
    preset: { levels: { 2: { drops: 2, white: true }, 3: { drops: 2, white: true, black: true } } },
  },
  {
    id: 'coloured-spotlights', world: 'science-valley', template: 'mix-the-light', ages: [7, 12], skills: ['mixing-colours'],
    title: text('Coloured spotlights', 'Les projecteurs de couleur', 'أَضْوَاءُ الْمَسْرَحِ الْمُلَوَّنَة'),
    resources: [],
  },
  {
    id: 'the-painters-kitchen', world: 'creative-studio', template: 'mix-the-paint', ages: [6, 11], level: 2, skills: ['mixing-colours'],
    title: text('The painter’s kitchen', 'La cuisine du peintre', 'مَطْبَخُ الرَّسَّام'),
    resources: [],
    // Here it is about the number of drops from the beginning, and there is always white.
    preset: { levels: { 1: { rounds: 4, drops: 3, white: true } } },
  },
];

export default games;

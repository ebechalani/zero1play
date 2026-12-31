import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'slices-of-cake', world: 'number-kingdom', template: 'make-the-fraction', ages: [7, 10], skills: ['fractions'],
    title: text('A slice of cake', 'Une part de gâteau', 'قِطْعَةٌ مِنَ الْكَعْكَة'),
    resources: [],
  },
  {
    id: 'which-part-is-it', world: 'number-kingdom', template: 'name-the-fraction', ages: [7, 11], skills: ['fractions'],
    title: text('Which part is it?', 'C’est quelle part ?', 'أَيُّ جُزْءٍ هٰذَا؟'),
    resources: [],
  },
  {
    id: 'two-names-one-amount', world: 'number-kingdom', template: 'the-same-amount', ages: [8, 12], skills: ['fractions', 'compare-quantities'],
    title: text('Two names, one amount', 'Deux noms, une quantité', 'اِسْمَانِ وَكَمِّيَّةٌ وَاحِدَة'),
    resources: [],
  },
  {
    id: 'ten-slices-make-one', world: 'number-kingdom', template: 'ten-slices', ages: [9, 12], skills: ['decimals', 'fractions'],
    title: text('Ten slices make one', 'Dix tranches font un', 'عَشْرُ شَرَائِحَ تَصْنَعُ وَاحِدًا'),
    resources: [],
  },
  {
    id: 'tenths-together', world: 'number-kingdom', template: 'add-and-take-tenths', ages: [10, 12], skills: ['decimals', 'mental-maths'],
    title: text('Slice by slice', 'Tranche par tranche', 'شَرِيحَةً شَرِيحَة'),
    resources: [],
  },
];

export default games;

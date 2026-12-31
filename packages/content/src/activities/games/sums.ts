import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'plus-rocket', world: 'number-kingdom', template: 'rocket-sums', ages: [6, 9], skills: ['addition-to-10', 'mental-maths'],
    title: text('The plus rocket', 'La fusée des additions', 'صَارُوخُ الْجَمْع'),
    resources: [],
  },
  {
    id: 'minus-rocket', world: 'number-kingdom', template: 'rocket-sums', ages: [6, 10], skills: ['subtraction-to-10', 'mental-maths'],
    title: text('The minus rocket', 'La fusée des soustractions', 'صَارُوخُ الطَّرْح'),
    resources: [], preset: { signs: ['minus'] },
  },
  {
    id: 'times-rocket', world: 'number-kingdom', template: 'times-tables', ages: [8, 12], skills: ['times-tables', 'mental-maths'],
    title: text('The times-table rocket', 'La fusée des tables', 'صَارُوخُ الضَّرْب'),
    resources: [],
  },
  {
    id: 'sharing-rocket', world: 'number-kingdom', template: 'rocket-sums', ages: [9, 12], skills: ['sharing', 'times-tables', 'mental-maths'],
    title: text('The sharing rocket', 'La fusée du partage', 'صَارُوخُ الْقِسْمَة'),
    resources: [], preset: { signs: ['divided'] },
  },
  {
    id: 'ten-is-full', world: 'number-kingdom', template: 'friends-of-ten', ages: [6, 9], skills: ['addition-to-10', 'tens', 'mental-maths'],
    title: text('Ten is full!', 'Dix, c’est plein !', 'اكْتَمَلَتِ الْعَشَرَة!'),
    resources: [],
  },
  {
    id: 'in-and-out-of-the-hat', world: 'number-kingdom', template: 'the-magic-hat', ages: [5, 8], skills: ['addition-to-10', 'subtraction-to-10'],
    title: text('In and out of the hat', 'Hop, dans le chapeau !', 'دُخُولٌ وَخُرُوجٌ مِنَ الْقُبَّعَة'),
    resources: ['duck', 'strawberry', 'butterfly', 'ball', 'fish', 'chick', 'egg', 'frog'],
  },
];

export default games;

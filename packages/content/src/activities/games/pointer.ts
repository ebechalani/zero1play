import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'hello-little-friends', world: 'computer-island', template: 'touch-the-animals', ages: [3, 5], skills: ['mouse-click'],
    title: text('Hello, little friends', 'Bonjour, petits amis', 'مَرْحَبًا يَا أَصْدِقَاءَنَا الصِّغَار'),
    resources: ['duck', 'butterfly', 'frog', 'cat', 'ladybug', 'rabbit', 'chick', 'bee', 'dog', 'parrot', 'snail', 'sheep', 'owl', 'cow'],
    background: 'bg-farm',
  },
  {
    id: 'under-the-leaves', world: 'computer-island', template: 'wipe-it-clean', ages: [3, 6], skills: ['mouse-move'],
    title: text('Under the leaves', 'Sous les feuilles', 'تَحْتَ أَوْرَاقِ الشَّجَر'),
    resources: ['fox', 'bear', 'mushroom', 'rabbit', 'owl', 'ladybug', 'snail', 'frog', 'flower', 'ball'],
    background: 'bg-forest',
  },
  {
    id: 'under-the-snow', world: 'computer-island', template: 'one-click-each', ages: [3, 6], skills: ['mouse-click'],
    title: text('Under the snow', 'Sous la neige', 'تَحْتَ الثَّلْج'),
    resources: ['penguin', 'hat', 'gloves', 'house', 'car', 'fox', 'teddy-bear', 'key', 'boat', 'drum'],
    background: 'bg-winter',
  },
  {
    id: 'knock-knock', world: 'computer-island', template: 'two-quick-clicks', ages: [4, 8], skills: ['double-click'],
    title: text('Knock, knock!', 'Toc, toc !', 'طَقْ طَقْ!'),
    resources: ['cat', 'dog', 'robot', 'cake', 'elephant', 'monkey', 'lion', 'guitar', 'rocket', 'giraffe'],
    background: 'bg-city',
  },
  {
    id: 'left-paw-right-paw', world: 'computer-island', template: 'left-or-right-button', ages: [5, 9], skills: ['mouse-click'],
    title: text('Left paw, right paw', 'Patte gauche, patte droite', 'يَدٌ يُسْرَى وَيَدٌ يُمْنَى'),
    resources: ['cow', 'sheep', 'hen', 'horse', 'apple', 'banana', 'strawberry', 'grapes', 'car', 'bus', 'train', 'airplane'],
    background: 'bg-factory',
  },
  {
    id: 'tiny-treasures', world: 'computer-island', template: 'look-closer', ages: [5, 10], skills: ['mouse-move'],
    title: text('Tiny treasures', 'De tout petits trésors', 'كُنُوزٌ صَغِيرَةٌ جِدًّا'),
    resources: ['key', 'coin', 'ladybug', 'compass', 'bee', 'hat', 'umbrella', 'teddy-bear', 'balloon', 'snail', 'cherry', 'star'],
    background: 'bg-classroom',
  },
  {
    id: 'throw-me-the-ball', world: 'game-garden', template: 'both-hands', ages: [4, 9], skills: ['aim-and-steer'],
    title: text('Throw me the ball!', 'Lance-moi la balle !', 'هَيَّا نَرْمِي الْكُرَة!'),
    resources: [],
  },
];

export default games;

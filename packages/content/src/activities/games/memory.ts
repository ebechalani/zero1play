import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'memory-against-zero', world: 'game-garden', template: 'memory-for-two', ages: [4, 12], skills: ['visual-memory', 'take-turns'],
    // The friend on the screen may also be One, so the title has no name.
    title: text('Who remembers more?', 'Qui a la meilleure mémoire ?', 'مَنْ يَتَذَكَّرُ أَكْثَر؟'),
    resources: ['lion', 'butterfly', 'rocket', 'strawberry', 'octopus', 'robot', 'rainbow', 'owl', 'watermelon', 'train', 'sun', 'elephant'],
    preset: { against: 'zero' },
  },
  {
    id: 'memory-with-a-friend', world: 'game-garden', template: 'memory-for-two', ages: [4, 12], skills: ['take-turns', 'visual-memory'],
    title: text('Find pairs with a friend', 'Les paires à deux', 'نَجِدُ الْأَزْوَاجَ مَعًا'),
    resources: ['cat', 'dog', 'rabbit', 'fish', 'duck', 'bee', 'ladybug', 'frog', 'chick', 'penguin', 'turtle', 'monkey'],
  },
  {
    id: 'do-they-sound-alike', world: 'creative-studio', template: 'sound-pairs', ages: [5, 10], skills: ['sounds-around-us', 'music-instruments', 'melodies'],
    title: text('Do they sound alike?', 'Est-ce le même son ?', 'هَلْ هُوَ الصَّوْتُ نَفْسُه؟'),
    resources: ['frog', 'train', 'bee', 'clock', 'chick', 'phone', 'owl', 'ambulance', 'rain', 'bicycle', 'robot', 'desk-bell'],
  },
  {
    id: 'big-letter-small-letter', world: 'letter-forest', template: 'big-and-small-letters', ages: [5, 8], skills: ['capitals', 'letter-recognition'],
    title: text('Big letter, small letter', 'Majuscule, minuscule', 'أَشْكَالُ الْحُرُوف'),
    resources: [],
  },
  {
    id: 'five-and-five', world: 'number-kingdom', template: 'number-and-quantity', ages: [4, 7], skills: ['number-recognition', 'count-to-10'],
    title: text('Five and five things', 'Cinq et cinq choses', 'خَمْسَةٌ وَخَمْسَةُ أَشْيَاء'),
    resources: ['apple', 'ladybug', 'star', 'fish', 'strawberry', 'balloon', 'duck', 'flower', 'carrot', 'cookie', 'butterfly', 'banana'],
  },
  {
    id: 'sums-in-pairs', world: 'number-kingdom', template: 'sum-pairs', ages: [6, 9], skills: ['addition-to-10', 'mental-maths'],
    title: text('Sums in pairs', 'Additions en paires', 'أَزْوَاجُ الْجَمْع'),
    resources: [],
  },
  {
    id: 'minus-pairs', world: 'number-kingdom', template: 'sum-pairs', ages: [7, 10], skills: ['subtraction-to-10', 'mental-maths'],
    title: text('Minus pairs', 'Soustractions en paires', 'أَزْوَاجُ الطَّرْح'),
    resources: [],
    preset: { operation: 'minus' },
  },
  {
    id: 'times-pairs', world: 'number-kingdom', template: 'sum-pairs', ages: [8, 12], skills: ['times-tables', 'mental-maths'],
    title: text('Times pairs', 'Multiplications en paires', 'أَزْوَاجُ الضَّرْب'),
    resources: [],
    preset: { operation: 'times' },
  },
  {
    id: 'all-four-pairs', world: 'number-kingdom', template: 'sum-pairs', ages: [9, 12], skills: ['mental-maths', 'times-tables', 'take-turns'],
    title: text('All four, all in pairs', 'Quatre opérations, des paires', 'أَزْوَاجُ الْعَمَلِيَّاتِ الْأَرْبَع'),
    resources: [],
    preset: { operation: 'mixed', against: 'zero', levels: { 1: { pairs: 4, rounds: 2 }, 2: { pairs: 6, rounds: 1 }, 3: { pairs: 9, rounds: 1 } } },
  },
];

export default games;

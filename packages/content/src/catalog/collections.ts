// Ready-made sets of pictures: a teacher picks one and has everything for a first activity.
// Every set has at least eight pictures, enough for a memory game on the hardest level.
import { text } from '../text.ts';
import type { CollectionSeed } from './types.ts';

const collections: CollectionSeed[] = [
  {
    id: 'set-farm-animals', color: '#5CC45A',
    name: text('Farm animals', 'Animaux de la ferme', 'حَيَوَانَاتُ الْمَزْرَعَة'),
    resourceIds: ['cow', 'horse', 'sheep', 'goat', 'donkey', 'hen', 'chick', 'duck', 'rabbit'],
  },
  {
    id: 'set-wild-animals', color: '#FBBF24',
    name: text('Wild animals', 'Animaux sauvages', 'حَيَوَانَاتٌ بَرِّيَّة'),
    resourceIds: ['lion', 'elephant', 'giraffe', 'zebra', 'monkey', 'tiger', 'bear', 'crocodile', 'fox', 'snake', 'camel', 'penguin'],
  },
  {
    id: 'set-fruit-basket', color: '#FF6B6B',
    name: text('Fruit basket', 'Corbeille de fruits', 'سَلَّةُ الْفَوَاكِه'),
    resourceIds: ['apple', 'banana', 'orange', 'strawberry', 'grapes', 'watermelon', 'pear', 'lemon', 'cherry', 'pineapple'],
  },
  {
    id: 'set-things-that-go', color: '#2563EB',
    name: text('Things that go', 'Tout ce qui roule, vole et navigue', 'مَا يَسِيرُ وَيَطِيرُ وَيُبْحِر'),
    resourceIds: ['car', 'bus', 'bicycle', 'train', 'truck', 'fire-truck', 'ambulance', 'tractor', 'boat', 'submarine', 'airplane', 'helicopter', 'rocket'],
  },
  {
    id: 'set-first-words', color: '#FF8FBC',
    name: text('My first words', 'Mes premiers mots', 'كَلِمَاتِي الْأُولَى'),
    resourceIds: ['sun', 'moon', 'house', 'tree', 'flower', 'cat', 'dog', 'fish', 'ball', 'book', 'apple', 'bread'],
  },
  {
    id: 'set-shapes', color: '#8B5CF6',
    name: text('Shapes', 'Formes', 'الْأَشْكَال'),
    resourceIds: ['shape-circle', 'shape-square', 'shape-triangle', 'shape-rectangle', 'shape-star', 'shape-heart', 'shape-diamond', 'shape-hexagon', 'shape-oval'],
  },
  {
    id: 'set-colours', color: '#FF9640',
    name: text('Colours', 'Couleurs', 'الْأَلْوَان'),
    resourceIds: ['paint-red', 'paint-orange', 'paint-yellow', 'paint-green', 'paint-blue', 'paint-purple', 'palette', 'paintbrush', 'crayons', 'rainbow'],
  },
  {
    id: 'set-classroom', color: '#E0455A',
    name: text('In the classroom', 'Dans la classe', 'فِي الصَّفّ'),
    resourceIds: ['book', 'pencil', 'backpack', 'scissors', 'ruler', 'crayons', 'globe', 'desk-bell', 'chair', 'clock'],
  },
  {
    id: 'set-weather', color: '#93B8FF',
    name: text('Weather', 'Météo', 'الطَّقْس'),
    resourceIds: ['sun', 'cloud', 'rain', 'snowflake', 'rainbow', 'thermometer', 'umbrella', 'kite'],
  },
  {
    id: 'set-computer-parts', color: '#14B8A6',
    name: text('Around the computer', "Autour de l'ordinateur", 'الْحَاسُوبُ وَأَجْزَاؤُه'),
    resourceIds: ['computer', 'laptop', 'tablet', 'mouse', 'keyboard', 'printer', 'headphones', 'camera', 'speaker', 'usb-key'],
  },
  {
    id: 'set-robot-parts', color: '#8593C4',
    name: text('Robot parts', 'Pièces du robot', 'أَجْزَاءُ الرُّوبُوت'),
    resourceIds: ['robot', 'gear', 'battery', 'motor', 'wheel', 'sensor', 'light-bulb', 'robot-arm', 'antenna', 'switch'],
  },
  {
    id: 'set-winter', color: '#B7C4E6', season: { from: '12-01', to: '02-28' },
    name: text('Winter', 'Hiver', 'الشِّتَاء'),
    resourceIds: ['snowflake', 'cloud', 'rain', 'umbrella', 'hat', 'gloves', 'socks', 'penguin', 'mountain', 'cup'],
  },
];

export default collections;

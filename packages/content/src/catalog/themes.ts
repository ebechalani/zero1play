// Looks for any activity. When its own pictures are only decoration, the theme lends its
// objects: they are counted, put in rows and used on the robot's map.
//
// Two rules for `objectIds`. A picture shows one thing, never a pair or a pile, or counting
// "how many?" has two answers. And the first six have a part on the robot's map: the goal,
// four obstacles, and the thing to pick up on the way.
import { text } from '../text.ts';
import type { ThemeSeed } from './types.ts';

const themes: ThemeSeed[] = [
  {
    id: 'space', name: text('Space', 'Espace', 'الْفَضَاء'),
    palette: { primary: '#47249E', secondary: '#14B8A6', accent: '#FBBF24' },
    backgroundId: 'bg-space', characterId: 'zero', pattern: 'stars', music: 'code-planet',
    objectIds: ['rocket', 'planet', 'moon', 'telescope', 'antenna', 'star', 'robot', 'battery'],
  },
  {
    id: 'underwater', name: text('Under the sea', 'Sous la mer', 'أَعْمَاقُ الْبَحْر'),
    palette: { primary: '#2563EB', secondary: '#7DE8DA', accent: '#FF9640' },
    backgroundId: 'bg-underwater', characterId: 'zero', pattern: 'waves', music: 'computer-island',
    objectIds: ['whale', 'octopus', 'crab', 'turtle', 'dolphin', 'fish'],
  },
  {
    id: 'jungle', name: text('Jungle', 'Jungle', 'الْأَدْغَال'),
    palette: { primary: '#2E9E5B', secondary: '#B7E77B', accent: '#FF9640' },
    backgroundId: 'bg-jungle', characterId: 'one', pattern: 'leaves', music: 'science-valley',
    objectIds: ['monkey', 'tree', 'crocodile', 'mushroom', 'snake', 'banana', 'parrot', 'tiger', 'frog', 'butterfly'],
  },
  {
    id: 'farm', name: text('Farm', 'Ferme', 'الْمَزْرَعَة'),
    palette: { primary: '#5CC45A', secondary: '#F2C078', accent: '#E0455A' },
    backgroundId: 'bg-farm', characterId: 'one', pattern: 'dots', music: 'creative-studio',
    objectIds: ['tractor', 'tree', 'cow', 'sheep', 'duck', 'egg', 'hen', 'horse', 'carrot', 'apple', 'corn'],
  },
  {
    id: 'dinosaurs', name: text('Dinosaurs', 'Dinosaures', 'الدِّينَاصُورَات'),
    palette: { primary: '#2E9E5B', secondary: '#F2C078', accent: '#E66A1F' },
    backgroundId: 'bg-dinosaur', characterId: 'zero', pattern: 'dots', music: 'digital-heroes',
    objectIds: ['egg', 'volcano', 'tree', 'mountain', 'mushroom', 'fossil', 'leaf', 'turtle', 'crocodile'],
  },
  {
    id: 'robots', name: text('Robots', 'Robots', 'الرُّوبُوتَات'),
    palette: { primary: '#8593C4', secondary: '#FF9640', accent: '#14B8A6' },
    backgroundId: 'bg-factory', characterId: 'one', pattern: 'bolts', music: 'robotics-factory',
    objectIds: ['battery', 'gear', 'magnet', 'motor', 'antenna', 'light-bulb', 'robot', 'screwdriver', 'drone', 'robot-arm'],
  },
  {
    id: 'castle', name: text('Castle', 'Château', 'الْقَلْعَة'),
    palette: { primary: '#8B5CF6', secondary: '#FBBF24', accent: '#FF8FBC' },
    backgroundId: 'bg-kingdom', characterId: 'one', pattern: 'bricks', music: 'number-kingdom',
    objectIds: ['castle', 'tree', 'shield', 'horse', 'padlock', 'key', 'coin', 'trumpet', 'book'],
  },
  {
    id: 'school', name: text('School', 'École', 'الْمَدْرَسَة'),
    palette: { primary: '#FF6B6B', secondary: '#F2C078', accent: '#5CC45A' },
    backgroundId: 'bg-classroom', characterId: 'one', pattern: 'rings', music: 'my-classroom',
    objectIds: ['backpack', 'chair', 'globe', 'desk-bell', 'clock', 'pencil', 'book', 'ruler', 'scissors', 'apple'],
  },
  {
    id: 'winter-holidays', name: text('Winter holidays', "Vacances d'hiver", 'عُطْلَةُ الشِّتَاء'),
    palette: { primary: '#93B8FF', secondary: '#F1F5FF', accent: '#E0455A' },
    backgroundId: 'bg-winter', characterId: 'zero', pattern: 'snow', music: 'number-kingdom',
    objectIds: ['house', 'mountain', 'tree', 'penguin', 'teddy-bear', 'snowflake', 'cookie', 'hat', 'cup', 'cake', 'star'],
  },
  {
    id: 'christmas', name: text('Christmas', 'Noël', 'عِيدُ الْمِيلَاد'),
    palette: { primary: '#E0455A', secondary: '#2E9E5B', accent: '#FBBF24' },
    backgroundId: 'bg-winter', characterId: 'one', pattern: 'stars', music: 'number-kingdom',
    objectIds: ['christmas-tree', 'snowman', 'house', 'sleigh', 'mountain', 'gift', 'ornament', 'jingle-bell', 'candy-cane', 'gingerbread', 'santa-hat', 'reindeer', 'stocking', 'star'],
  },
  {
    // The basket and the nest are not here: each of them shows three eggs.
    id: 'easter', name: text('Easter', 'Pâques', 'عِيدُ الْفِصْح'),
    palette: { primary: '#FF8FBC', secondary: '#8B5CF6', accent: '#FBBF24' },
    backgroundId: 'bg-easter', characterId: 'one', pattern: 'dots', music: 'creative-studio',
    objectIds: ['chocolate-bunny', 'tree', 'tulip', 'house', 'lamb', 'easter-egg', 'chick', 'easter-bell', 'butterfly', 'chocolate-egg', 'rabbit', 'flower'],
  },
  {
    id: 'spring', name: text('Spring', 'Printemps', 'الرَّبِيع'),
    palette: { primary: '#5CC45A', secondary: '#FFC9DF', accent: '#FBBF24' },
    backgroundId: 'bg-valley', characterId: 'zero', pattern: 'leaves', music: 'letter-forest',
    objectIds: ['butterfly', 'tree', 'frog', 'snail', 'sprout', 'flower', 'ladybug', 'bee', 'chick', 'kite'],
  },
  // Before "Transport", because a teacher who only picks the background with the street means the city.
  {
    id: 'city', name: text('City', 'Ville', 'الْمَدِينَة'),
    palette: { primary: '#93B8FF', secondary: '#FF6B6B', accent: '#FBBF24' },
    backgroundId: 'bg-city', characterId: 'zero', pattern: 'bricks', music: 'life-city',
    objectIds: ['house', 'tree', 'traffic-light', 'bicycle', 'stop-sign', 'envelope', 'balloon', 'dog', 'bread', 'umbrella'],
  },
  {
    id: 'transport', name: text('Transport', 'Transports', 'وَسَائِلُ النَّقْل'),
    palette: { primary: '#2563EB', secondary: '#FBBF24', accent: '#FF6B6B' },
    backgroundId: 'bg-city', characterId: 'one', pattern: 'rings', music: 'discovery-world',
    objectIds: ['train', 'truck', 'traffic-light', 'bus', 'stop-sign', 'wheel', 'car', 'airplane', 'boat', 'bicycle', 'helicopter'],
  },
  {
    id: 'desert', name: text('Desert', 'Désert', 'الصَّحْرَاء'),
    palette: { primary: '#FF9640', secondary: '#FFE9C2', accent: '#14B8A6' },
    backgroundId: 'bg-desert', characterId: 'one', pattern: 'waves', music: 'discovery-world',
    objectIds: ['tent', 'pyramid', 'camel', 'mountain', 'snake', 'water-bottle', 'compass', 'hat', 'fossil', 'star'],
  },
];

export default themes;

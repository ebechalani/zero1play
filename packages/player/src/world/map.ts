// The world map is one big picture of 2400 by 1300. All measures here are in it.
import type { MapPropName } from '@zero1/art';

export const MAP_WIDTH = 2400;
export const MAP_HEIGHT = 1300;

/** Left, top and width of a picture. */
export type Box = [left: number, top: number, width: number];

/** Where the built-in islands lie. */
export const ISLANDS: Readonly<Record<string, Box>> = {
  'science-valley': [250, 14, 410],
  'discovery-world': [850, 26, 410],
  'code-planet': [1392, 18, 400],
  'logic-lab': [1950, 60, 410],
  'letter-forest': [24, 424, 420],
  'number-kingdom': [620, 446, 410],
  'computer-island': [1188, 420, 450],
  'digital-heroes': [1950, 470, 420],
  'creative-studio': [270, 878, 410],
  'life-city': [850, 880, 420],
  'robotics-factory': [1424, 884, 410],
  'my-classroom': [1970, 900, 410],
};

/** Islands that administrators add lie further out, three below each other. */
export function placeOf(worldId: string, extraIndex: number): Box {
  return ISLANDS[worldId] ?? [MAP_WIDTH + 40 + Math.floor(extraIndex / 3) * 480, [40, 460, 890][extraIndex % 3], 400];
}

export const mapWidth = (extraIslands: number) => MAP_WIDTH + Math.ceil(extraIslands / 3) * 480;

/** Bridges from shore to shore: x and y of both ends of the walkway. */
export const BRIDGES: readonly (readonly [number, number, number, number])[] = [
  [396, 690, 660, 712],
  [990, 712, 1222, 716],
  [640, 1146, 888, 1150],
  [1230, 1150, 1464, 1150],
  [1794, 1152, 2010, 1166],
];

/** Routes of boats and airships between islands that no bridge connects. */
export const ROUTES: readonly string[] = [
  'M230 830C190 930 210 1010 300 1080',
  'M236 452C230 400 250 370 296 330',
  'M640 300C710 262 790 262 872 300',
  'M1214 210C1290 170 1350 180 1410 220',
  'M1786 250C1850 214 1900 220 1968 280',
  'M2160 446C2176 470 2180 484 2172 516',
  'M1640 800C1730 870 1870 850 1966 776',
  'M2150 866C2172 886 2176 900 2170 930',
];

/** Where stories call for help. */
export const STORY_PLACES: readonly Box[] = [
  [1722, 416, 176],
  [690, 236, 160],
  [1130, 860, 160],
];

export type Movement = 'float' | 'bob' | 'glide' | 'drift' | 'none';
export interface Sight {
  name: MapPropName;
  box: Box;
  movement: Movement;
  /** Tapping makes it jump. The sound that goes with it. */
  sound: 'bump' | 'whoosh' | 'collect' | 'pick';
}

/** Everything between the islands. */
export const SIGHTS: readonly Sight[] = [
  { name: 'sun', box: [2240, 6, 150], movement: 'none', sound: 'collect' },
  { name: 'airship', box: [1196, 8, 168], movement: 'glide', sound: 'whoosh' },
  { name: 'balloon', box: [70, 70, 112], movement: 'float', sound: 'whoosh' },
  { name: 'seagull', box: [690, 50, 84], movement: 'glide', sound: 'pick' },
  { name: 'seagull', box: [1862, 340, 76], movement: 'glide', sound: 'pick' },
  { name: 'cloud-c', box: [30, 330, 150], movement: 'drift', sound: 'pick' },
  { name: 'cloud-c', box: [1820, 40, 130], movement: 'drift', sound: 'pick' },
  { name: 'cloud-b', box: [1760, 872, 120], movement: 'drift', sound: 'pick' },
  { name: 'sailboat', box: [720, 206, 116], movement: 'bob', sound: 'whoosh' },
  { name: 'boat', box: [1700, 756, 104], movement: 'bob', sound: 'whoosh' },
  { name: 'buoy', box: [1030, 420, 50], movement: 'bob', sound: 'bump' },
  { name: 'whale', box: [1250, 852, 150], movement: 'bob', sound: 'whoosh' },
  { name: 'fish-jump', box: [508, 800, 84], movement: 'bob', sound: 'bump' },
  { name: 'treasure', box: [60, 900, 118], movement: 'bob', sound: 'collect' },
  { name: 'compass', box: [60, 1120, 132], movement: 'none', sound: 'pick' },
  { name: 'wave', box: [1290, 318, 56], movement: 'bob', sound: 'pick' },
  { name: 'wave', box: [540, 566, 50], movement: 'bob', sound: 'pick' },
  { name: 'wave', box: [1330, 1230, 54], movement: 'bob', sound: 'pick' },
  { name: 'wave', box: [1880, 1220, 50], movement: 'bob', sound: 'pick' },
  { name: 'wave', box: [700, 1230, 54], movement: 'bob', sound: 'pick' },
];

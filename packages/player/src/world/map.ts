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
  'code-planet': [1342, 18, 392],
  'logic-lab': [2010, 62, 390],
  'letter-forest': [10, 430, 400],
  'number-kingdom': [490, 446, 390],
  'computer-island': [960, 420, 430],
  'game-garden': [1480, 450, 400],
  'digital-heroes': [1970, 470, 410],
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
  [364, 683, 528, 699],
  [842, 699, 993, 703],
  [1837, 703, 1996, 712],
  [640, 1146, 888, 1150],
  [1230, 1150, 1464, 1150],
  [1794, 1152, 2010, 1166],
];

/** Routes of boats and airships between islands that no bridge connects. */
export const ROUTES: readonly string[] = [
  'M212 824C180 926 206 1010 300 1080',
  'M218 446C214 404 240 370 296 330',
  'M640 300C710 262 790 262 872 300',
  'M1214 210C1280 170 1330 180 1384 220',
  'M2184 446C2196 470 2198 484 2188 516',
  'M1392 806C1420 852 1490 852 1532 796',
  'M2150 866C2172 886 2176 900 2170 930',
];

/** Where stories call for help. */
export const STORY_PLACES: readonly Box[] = [
  [1789, 38, 170],
  [690, 236, 160],
  [1130, 860, 160],
];

/** Where the newest games of the classroom wait, around its island. */
export const CLASS_PLACES: readonly Box[] = [
  [1832, 938, 150],
  [2244, 944, 140],
  [1838, 1168, 124],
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
  { name: 'seagull', box: [1398, 446, 76], movement: 'glide', sound: 'pick' },
  { name: 'cloud-c', box: [30, 330, 150], movement: 'drift', sound: 'pick' },
  { name: 'cloud-c', box: [1806, 420, 130], movement: 'drift', sound: 'pick' },
  { name: 'cloud-b', box: [1740, 868, 120], movement: 'drift', sound: 'pick' },
  { name: 'sailboat', box: [720, 206, 116], movement: 'bob', sound: 'whoosh' },
  { name: 'boat', box: [1866, 790, 100], movement: 'bob', sound: 'whoosh' },
  { name: 'buoy', box: [900, 470, 50], movement: 'bob', sound: 'bump' },
  { name: 'whale', box: [1250, 852, 150], movement: 'bob', sound: 'whoosh' },
  { name: 'fish-jump', box: [430, 800, 84], movement: 'bob', sound: 'bump' },
  { name: 'treasure', box: [60, 900, 118], movement: 'bob', sound: 'collect' },
  { name: 'compass', box: [60, 1120, 132], movement: 'none', sound: 'pick' },
  { name: 'wave', box: [1290, 318, 56], movement: 'bob', sound: 'pick' },
  { name: 'wave', box: [424, 560, 50], movement: 'bob', sound: 'pick' },
  { name: 'wave', box: [1330, 1230, 54], movement: 'bob', sound: 'pick' },
  { name: 'wave', box: [1880, 1220, 50], movement: 'bob', sound: 'pick' },
  { name: 'wave', box: [700, 1230, 54], movement: 'bob', sound: 'pick' },
];

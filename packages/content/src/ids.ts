// Every picture of the starter collection. Drawings, words, catalogue and activities are
// made by different people; this list is what they agree on. The names of the groups are
// also the names of the files in art/objects and src/resources.
const range = <const Prefix extends string>(prefix: Prefix, names: readonly (string | number)[]) =>
  names.map((name) => `${prefix}${name}` as `${Prefix}${string}`);

export const ARABIC_LETTERS = [
  'alif', 'ba', 'ta', 'tha', 'jim', 'hah', 'kha', 'dal', 'dhal', 'ra', 'zay', 'sin', 'shin', 'sad', 'dad', 'tah', 'zah', 'ayn',
  'ghayn', 'fa', 'qaf', 'kaf', 'lam', 'mim', 'nun', 'ha', 'waw', 'ya',
] as const;

export const CORE_IDS = {
  fruits: ['apple', 'banana', 'orange', 'strawberry', 'grapes', 'watermelon', 'pear', 'lemon', 'cherry', 'pineapple'],
  vegetables: ['carrot', 'tomato', 'corn', 'broccoli', 'eggplant', 'pepper'],
  food: ['bread', 'cheese', 'egg', 'milk', 'cake', 'ice-cream', 'honey', 'cookie'],
  'animals-farm': ['cow', 'horse', 'sheep', 'hen', 'chick', 'duck', 'goat', 'rabbit', 'donkey', 'dog', 'cat'],
  'animals-small': ['bee', 'butterfly', 'ladybug', 'snail', 'frog', 'owl', 'parrot'],
  'animals-wild': ['lion', 'elephant', 'giraffe', 'monkey', 'zebra', 'tiger', 'bear', 'crocodile', 'camel', 'fox', 'snake', 'penguin'],
  'animals-sea': ['fish', 'whale', 'octopus', 'turtle', 'crab', 'dolphin'],
  nature: ['sun', 'moon', 'star', 'cloud', 'rain', 'snowflake', 'rainbow', 'tree', 'flower', 'mushroom', 'leaf', 'mountain', 'volcano', 'seed', 'sprout'],
  science: ['microscope', 'flask', 'magnifier', 'telescope', 'thermometer', 'earth', 'planet', 'fossil'],
  body: ['eye', 'ear', 'nose', 'mouth', 'hand', 'foot'],
  vehicles: ['car', 'bus', 'bicycle', 'train', 'airplane', 'boat', 'submarine', 'rocket', 'helicopter', 'truck', 'ambulance', 'fire-truck', 'tractor'],
  school: ['book', 'pencil', 'backpack', 'scissors', 'ruler', 'crayons', 'globe', 'desk-bell'],
  'toys-music': ['ball', 'teddy-bear', 'kite', 'balloon', 'drum', 'guitar', 'trumpet', 'piano'],
  home: ['house', 'bed', 'chair', 'lamp', 'clock', 'cup', 'key', 'umbrella', 'spoon'],
  clothes: ['hat', 'shirt', 'shoe', 'socks', 'gloves'],
  care: ['toothbrush', 'toothpaste', 'soap', 'towel', 'bandage', 'helmet', 'traffic-light', 'stop-sign', 'coin', 'wallet', 'water-bottle'],
  feelings: ['face-happy', 'face-sad', 'face-angry', 'face-surprised', 'face-scared', 'face-calm'],
  computers: ['computer', 'laptop', 'tablet', 'mouse', 'keyboard', 'printer', 'headphones', 'camera', 'phone', 'speaker', 'usb-key'],
  robots: ['robot', 'gear', 'battery', 'motor', 'wheel', 'sensor', 'light-bulb', 'robot-arm', 'antenna', 'switch', 'magnet', 'screwdriver', 'drone'],
  safety: ['shield', 'padlock', 'password', 'envelope', 'wifi', 'warning-sign', 'id-card'],
  places: ['map', 'compass', 'pyramid', 'eiffel-tower', 'cedar', 'lighthouse', 'castle', 'tent', 'passport', 'suitcase'],
  creative: ['paintbrush', 'palette', 'paint-red', 'paint-blue', 'paint-yellow', 'paint-green', 'paint-orange', 'paint-purple'],
  shapes: ['shape-circle', 'shape-square', 'shape-triangle', 'shape-rectangle', 'shape-star', 'shape-heart', 'shape-diamond', 'shape-hexagon', 'shape-oval'],
  numbers: range('number-', Array.from({ length: 21 }, (_, number) => number)),
  letters: [...range('letter-en-', [...'abcdefghijklmnopqrstuvwxyz']), ...range('letter-ar-', ARABIC_LETTERS)],
  flags: [
    'flag-lebanon', 'flag-france', 'flag-uk', 'flag-usa', 'flag-canada', 'flag-italy', 'flag-germany', 'flag-spain', 'flag-japan', 'flag-brazil',
    'flag-egypt', 'flag-uae', 'flag-jordan', 'flag-switzerland',
  ],
  backgrounds: [
    'bg-beach', 'bg-kingdom', 'bg-forest', 'bg-lab', 'bg-space', 'bg-valley', 'bg-studio', 'bg-desert', 'bg-city', 'bg-factory', 'bg-cyber', 'bg-classroom',
    'bg-jungle', 'bg-underwater', 'bg-farm', 'bg-winter', 'bg-easter', 'bg-dinosaur', 'bg-games',
  ],
  characters: ['zero', 'one'],
} as const;

/** Pictures that only come with a downloaded pack. */
export const PACK_IDS = {
  'pack-farm': ['barn', 'haystack', 'windmill', 'scarecrow', 'milk-can', 'basket', 'water-well', 'wheat'],
  'pack-christmas': [
    'christmas-tree', 'gift', 'snowman', 'santa-hat', 'jingle-bell', 'gingerbread', 'candy-cane', 'ornament', 'reindeer', 'candle', 'sleigh', 'stocking',
  ],
  'pack-easter': ['easter-egg', 'easter-basket', 'chocolate-bunny', 'chocolate-egg', 'easter-bell', 'maamoul', 'lamb', 'tulip', 'nest'],
  'pack-lebanon': [
    'pigeon-rocks', 'baalbek-temple', 'manakish', 'tabbouleh', 'kibbeh', 'baklava', 'coffee-pot', 'tarboush', 'phoenician-ship', 'oud', 'lebanese-house',
  ],
  'pack-space': ['astronaut', 'alien', 'ufo', 'satellite', 'comet', 'moon-rover', 'space-station'],
} as const;

export type CoreGroup = keyof typeof CORE_IDS;
export type PackGroup = keyof typeof PACK_IDS;

/** The facts a picture can carry, and the only values allowed for them. */
export const ATTRIBUTE_VALUES = {
  color: ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'brown', 'black', 'white', 'grey'],
  life: ['domestic', 'wild'],
  habitat: ['farm', 'home', 'forest', 'savanna', 'jungle', 'sea', 'desert', 'polar', 'garden'],
  movement: ['walk', 'swim', 'fly', 'crawl', 'hop'],
  covering: ['fur', 'feathers', 'scales', 'shell', 'skin'],
  legs: ['0', '2', '4', '6', '8'],
  'food-group': ['fruit', 'vegetable', 'dairy', 'grain', 'sweet'],
  taste: ['sweet', 'sour', 'salty'],
  travels: ['land', 'water', 'air', 'space'],
  wheels: ['0', '2', '3', '4', 'many'],
  room: ['bedroom', 'kitchen', 'bathroom', 'classroom', 'outdoors'],
  power: ['electric', 'manual'],
  io: ['input', 'output'],
  sharing: ['private', 'ok'],
  sides: ['0', '3', '4', '6'],
  living: ['living', 'non-living'],
  season: ['winter', 'summer'],
  sound: ['loud', 'quiet'],
  made: ['natural', 'human-made'],
  sense: ['see', 'hear', 'smell', 'taste', 'touch'],
} as const;
export type Attributes = { [Key in keyof typeof ATTRIBUTE_VALUES]?: (typeof ATTRIBUTE_VALUES)[Key][number] };

// Mosaics of round and pointed tiles. A tile is written as its shape (Square, circle O, Triangle,
// Corner, Half circle), its quarter turns and its colour: "t2r" is a red triangle that points down.
import type { NameKey } from './names.ts';

export interface Mosaic {
  name: NameKey;
  rows: string[];
}

export const MOSAICS: Record<string, Mosaic> = {
  /* 4 to 6 places */
  'houses-2': { name: 'houses', rows: ['t0r t0r', 's0y s0y'] },
  'balls-2': { name: 'ball', rows: ['h0b h0b', 'h2y h2y'] },
  'ice-2': { name: 'iceCream', rows: ['h0k h0k', 't2w t2w'] },
  'heart-2': { name: 'heart', rows: ['h0r h0r', 'c2r c1r'] },
  'trees-2': { name: 'trees', rows: ['t0g t0g', 't0g t0g', 's0w s0w'] },
  'kite-2': { name: 'kite', rows: ['c3r c0y', 'c2b c1g'] },
  'boat-3': { name: 'boat', rows: ['... t0r ...', 'c2w s0w c1w'] },
  'car-3': { name: 'car', rows: ['c3b s0b c0b', 'o0i s0b o0i'] },

  /* 9 places */
  'fishes-3': { name: 'fishes', rows: ['t1o s0o h1o', 't1o s0o h1o', 't1o s0o h1o'] },
  'castle-3': { name: 'castle', rows: ['t0p ... t0p', 's0k s0k s0k', 's0k h0w s0k'] },
  'rocket-3': { name: 'rocket', rows: ['... t0r ...', '... o0y ...', 'c3r s0t c0r'] },
  'house-3': { name: 'house', rows: ['c3r s0r c0r', 's0y o0b s0y', 's0y h0w s0y'] },
  'sun-3': { name: 'sun', rows: ['... t0y ...', 't3y o0o t1y', '... t2y ...'] },
  'flower-3': { name: 'flower', rows: ['... h0k ...', 'h3k o0y h1k', '... h2k ...'] },
  'boat-3x3': { name: 'boat', rows: ['... c0r ...', '... s0r c0r', 'c2w s0w c1w'] },

  /* 12 to 16 places */
  'train-4': { name: 'train', rows: ['s0r ... t2y ...', 's0r s0r s0r h1r', 'o0i o0i o0i o0i'] },
  'castle-4': { name: 'castle', rows: ['t0r ... ... t0r', 's0y t0r t0r s0y', 's0y o0b o0b s0y', 's0y h0w h0w s0y'] },
  'rocket-4': { name: 'rocket', rows: ['... c3r c0r ...', '... s0t s0t ...', '... o0y o0y ...', 'c3r s0t s0t c0r'] },
  'heart-4': { name: 'heart', rows: ['c3k c0k c3k c0k', 's0k s0k s0k s0k', 'c2k s0k s0k c1k', '... c2k c1k ...'] },
  'robot-4': { name: 'robot', rows: ['c3b s0b s0b c0b', 's0b o0y o0y s0b', 's0b h2r h2r s0b', 'c2b s0b s0b c1b'] },
  'fish-4': { name: 'fish', rows: ['... c3o c0o ...', 'c0r s0o s0o c0o', 'c1r s0o s0o c1o', '... c2o c1o ...'] },
};

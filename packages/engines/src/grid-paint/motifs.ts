// Which pictures there are, by size and by the number of their colours. Everybody loads this short
// list with the rules of the game; the pictures themselves come with the first game that is played.
import type { Size } from './logic.ts';

/** The first list holds pictures of one colour, the next one those of two. The easiest come first. */
type ByColours = string[][];

export const TO_COPY: Record<Size, ByColours> = {
  small: [
    ['heart-3', 'one-4', 'zero-4'],
    ['candle-3', 'flower-3', 'house-3', 'car-4', 'fish-4', 'boat-4', 'mushroom-4', 'tree-4', 'apple-4'],
  ],
  medium: [
    ['key-5', 'heart-5'],
    ['umbrella-5', 'fir-5', 'boat-5', 'crown-5', 'tulip-5', 'ladybird-5'],
    ['car-5', 'flower-5', 'house-5', 'fish-5', 'duck-5', 'butterfly-5', 'mushroom-5', 'ice-5', 'apple-5', 'cat-5', 'robot-5', 'smile-5'],
  ],
  large: [
    [],
    ['key-8', 'digits-8', 'present-m8', 'heart-m8'],
    ['crown-m8', 'tree-m8', 'dino-8', 'flower-m8', 'strawberry-m8', 'smile-m8', 'cat-m8'],
    ['whale-8', 'ship-8', 'duck-8', 'rocket-m8', 'butterfly-m8', 'robot-m8', 'house-m8', 'fish-8', 'train-8', 'car-8', 'frog-m8', 'owl-m8'],
  ],
};

export const TO_MIRROR: Record<Size, ByColours> = {
  small: [['zero-m4', 'heart-m4'], ['smile-m4', 'tree-m4', 'mushroom-m4', 'crown-m4']],
  medium: [['heart-m6', 'trophy-m6'], ['crown-m6'], ['butterfly-m6', 'robot-m6', 'flower-m6', 'house-m6', 'smile-m6', 'rocket-m6']],
  large: [
    [],
    ['present-m8', 'heart-m8'],
    ['crown-m8', 'tree-m8', 'flower-m8', 'strawberry-m8', 'smile-m8', 'cat-m8'],
    ['rocket-m8', 'butterfly-m8', 'robot-m8', 'house-m8', 'frog-m8', 'owl-m8'],
  ],
};

/** For a mirror that lies like a lake. */
export const TO_REFLECT: ByColours = [[], [], ['mountains-w8', 'boat-w8', 'duck-w8'], ['castle-w8', 'house-w8']];

export const TO_LAY: Record<Size, string[]> = {
  small: ['houses-2', 'balls-2', 'ice-2', 'heart-2', 'trees-2', 'kite-2', 'boat-3', 'car-3'],
  medium: ['fishes-3', 'castle-3', 'rocket-3', 'house-3', 'sun-3', 'flower-3', 'boat-3x3'],
  large: ['train-4', 'castle-4', 'rocket-4', 'heart-4', 'robot-4', 'fish-4'],
};

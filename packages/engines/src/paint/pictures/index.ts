import type { PictureId } from '../album.ts';
import { butterfly, cat, duck, fish, owl, peacock, snail, turtle } from './animals.ts';
import type { Part, Picture } from './pen.ts';
import { cedar, mandala, reef, tile, village } from './places.ts';
import { boat, cake, flower, friends, house, iceCream, rocket } from './things.ts';

export type { Part, Picture };

export const PICTURES: Record<PictureId, Picture> = {
  cat, fish, duck, snail, 'ice-cream': iceCream, flower, turtle,
  house, boat, butterfly, rocket, cake, friends, owl,
  village, cedar, mandala, tile, peacock, reef,
};

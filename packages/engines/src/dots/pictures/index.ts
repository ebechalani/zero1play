// All the pictures. Only the stage and the worksheet import them: `list.ts` is enough to plan a game.
import type { PictureId } from '../list.ts';
import type { DotPicture } from './define.ts';
import { EASY } from './easy.ts';
import { HARD } from './hard.ts';
import { MIDDLE } from './middle.ts';

export type { DotPicture, SceneName } from './define.ts';
export const PICTURES: Record<PictureId, DotPicture> = { ...EASY, ...MIDDLE, ...HARD };

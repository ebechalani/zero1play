// Every picture of every story, drawn when it is needed for the first time.
import { Art } from '@zero1/art/kit.ts';
import type { HistoryId, StoryId } from '../tales.ts';
import { braille, messages } from './braille.ts';
import { cake, candle, day, dressing, snowman } from './home.ts';
import { space, travel } from './journeys.ts';
import { apple, butterfly, flower, hen } from './nature.ts';
import { HEIGHT, WIDTH, type DrawScene } from './parts.ts';
import { house, letter, pencils } from './work.ts';

const SCENES: Record<StoryId | HistoryId, DrawScene> = { apple, braille, butterfly, cake, candle, day, dressing, flower, hen, house, letter, messages, pencils, snowman, space, travel };
const drawn = new Map<string, string>();

/** The picture as SVG, 4 to 3. */
export function sceneOf(id: StoryId | HistoryId, picture: number): string {
  const name = `order-${id}-${picture}`;
  let svg = drawn.get(name);
  if (!svg) {
    const art = new Art(name, WIDTH, HEIGHT);
    SCENES[id](art, picture);
    drawn.set(name, (svg = art.toSvg()));
  }
  return svg;
}

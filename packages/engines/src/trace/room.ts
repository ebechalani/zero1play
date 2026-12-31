// How big a sign is on this stage, and how much board lies around it.
import type { Difficulty } from '@zero1/core';
import type { Size } from '@zero1/engine-sdk';
import type { Sign, SignName } from './sign.ts';
import { widthOf } from './size.ts';
import type { Box } from './track.ts';

/** Free room beside a way, for whoever walks on it. */
export const SHOULDER = { x: 23, y: 21 };
/** On a wide stage a way becomes longer. A spiral would become an egg. */
const LONGEST = 250;
const ROUNDEST = 125;

export interface Frame {
  /** What the board shows, in units of the sign. */
  view: Box;
  /** Pixels that one unit has. */
  unit: number;
  /** The board in pixels. */
  size: Size;
}

/** The room of a way: a hundred units across, and as long as the stage allows. On a phone it leads from top to bottom. */
export function wayRoom({ width, height }: Size, name: string): Size & { isUpright: boolean } {
  const isUpright = height > width * 1.15;
  const [across, along] = isUpright ? [100 + 2 * SHOULDER.x, 2 * SHOULDER.y] : [100 + 2 * SHOULDER.y, 2 * SHOULDER.x];
  const free = (isUpright ? height / width : width / height) * across - along;
  const long = Math.max(80, Math.min(name === 'spiral' ? ROUNDEST : LONGEST, free));
  return { isUpright, width: isUpright ? 100 : long, height: isUpright ? long : 100 };
}

/** What has to be seen: the sign, and from the second level on the lines of the writing book. */
function contentOf(sign: Sign, { alphabet }: SignName, level: Difficulty): Box {
  const { left, top, width, height } = sign.box;
  if (alphabet === 'lines') return { left: left - SHOULDER.x, top: top - SHOULDER.y, width: width + 2 * SHOULDER.x, height: height + 2 * SHOULDER.y };
  const edge = widthOf(sign, level) / 2 + 9;
  const hasLines = level > 1 && sign.lines.length > 0;
  const upper = Math.min(top, hasLines ? 0 : Infinity) - edge;
  const lower = Math.max(top + height, hasLines ? Math.max(...sign.lines) - (alphabet === 'small' || alphabet === 'arabic' ? 8 : 0) : -Infinity) + edge;
  return { left: left - edge, top: upper, width: width + 2 * edge, height: lower - upper };
}

export function frameOf(sign: Sign, name: SignName, level: Difficulty, stage: Size): Frame {
  const content = contentOf(sign, name, level);
  const unit = Math.min(stage.width / content.width, stage.height / content.height);
  // A letter lies on a board of a pleasant shape, and a way on a mat that takes all the room.
  const isWay = name.alphabet === 'lines';
  const size = {
    width: isWay ? stage.width : Math.min(stage.width, Math.max(content.width * unit, stage.height * 1.4)),
    height: isWay ? stage.height : Math.min(stage.height, Math.max(content.height * unit, stage.width * 1.25)),
  };
  const [width, height] = [size.width / unit, size.height / unit];
  return { unit, size, view: { left: content.left + (content.width - width) / 2, top: content.top + (content.height - height) / 2, width, height } };
}

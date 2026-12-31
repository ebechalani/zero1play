// The ready-made games of the kinds that have a file of their own. Each one names its world.
import type { ActivitySeed } from '../seed.ts';
import lineUp from './line-up.ts';
import typing from './typing.ts';
import music from './music.ts';
import pointer from './pointer.ts';
import trace from './trace.ts';
import maze from './maze.ts';
import dots from './dots.ts';
import jigsaw from './jigsaw.ts';
import tangram from './tangram.ts';
import differences from './differences.ts';
import paint from './paint.ts';
import gridPaint from './grid-paint.ts';
import crane from './crane.ts';
import where from './where.ts';

export const GAMES: ActivitySeed[] = [
  ...lineUp,
  ...typing,
  ...music,
  ...pointer,
  ...trace,
  ...maze,
  ...dots,
  ...jigsaw,
  ...tangram,
  ...differences,
  ...paint,
  ...gridPaint,
  ...crane,
  ...where,
];

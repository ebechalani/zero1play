// What a teacher can start from. The place in this list is the order: the easiest to use come first.
// Names are short and work as the beginning of a title, because a new activity is called
// "Memory cards: Farm animals". Children read titles, so the names carry all vowel marks in
// Arabic. The descriptions are for teachers. Every kind of game has a file of its own.
import first from './templates/first.ts';
import type { TemplateDraft, TemplateSeed } from './types.ts';
import lineUp from './templates/line-up.ts';
import typing from './templates/typing.ts';
import music from './templates/music.ts';
import pointer from './templates/pointer.ts';
import trace from './templates/trace.ts';
import maze from './templates/maze.ts';
import dots from './templates/dots.ts';
import jigsaw from './templates/jigsaw.ts';
import tangram from './templates/tangram.ts';
import differences from './templates/differences.ts';
import paint from './templates/paint.ts';
import gridPaint from './templates/grid-paint.ts';
import crane from './templates/crane.ts';
import where from './templates/where.ts';

const templates: TemplateDraft[] = [
  ...first,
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

export default templates.map((template, order): TemplateSeed => ({ ...template, order }));

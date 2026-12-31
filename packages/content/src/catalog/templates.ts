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
import dots from './templates/dots.ts';
import where from './templates/where.ts';
import order from './templates/order.ts';
import treasure from './templates/treasure.ts';
import circuit from './templates/circuit.ts';
import pilot from './templates/pilot.ts';
import discover from './templates/discover.ts';
import quiz from './templates/quiz.ts';
import sums from './templates/sums.ts';
import memory from './templates/memory.ts';

const templates: TemplateDraft[] = [
  ...first,
  ...lineUp,
  ...typing,
  ...music,
  ...pointer,
  ...trace,
  ...dots,
  ...where,
  ...order,
  ...treasure,
  ...circuit,
  ...pilot,
  ...discover,
  ...quiz,
  ...sums,
  ...memory,
];

export default templates.map((template, order): TemplateSeed => ({ ...template, order }));

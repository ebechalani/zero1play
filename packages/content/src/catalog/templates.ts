// What a teacher can start from. The place in this list is the order: the easiest to use come first.
// Names are short and work as the beginning of a title, because a new activity is called
// "Memory cards: Farm animals". Children read titles, so the names carry all vowel marks in
// Arabic. The descriptions are for teachers. Every kind of game has a file of its own.
import first from './templates/first.ts';
import type { TemplateDraft, TemplateSeed } from './types.ts';

const templates: TemplateDraft[] = [
  ...first,
];

export default templates.map((template, order): TemplateSeed => ({ ...template, order }));

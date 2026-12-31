// The colours of the paint box. This part is loaded with the logic, also where there is no screen.

export const COLOR_IDS = ['red', 'orange', 'yellow', 'green', 'sky', 'blue', 'purple', 'pink', 'sand', 'brown', 'black', 'white'] as const;
export type ColorId = (typeof COLOR_IDS)[number];

/** Which colours come into a small box first. */
const FIRST: ColorId[] = ['red', 'yellow', 'blue', 'green', 'orange', 'pink', 'purple', 'brown', 'sky', 'black', 'white', 'sand'];

/** A box with this many colours, in the order of the rainbow. */
export function colorsFor(count: number): ColorId[] {
  const chosen = new Set(FIRST.slice(0, count));
  return COLOR_IDS.filter((id) => chosen.has(id));
}

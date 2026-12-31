// How the things on a card lie, so that they are easy to count: in rows like the eyes of a die.
const ROWS: readonly (readonly number[])[] = [
  [], [1], [2], [1, 2], [2, 2], [2, 1, 2], [3, 3], [2, 3, 2], [3, 2, 3], [3, 3, 3], [3, 4, 3],
  [4, 3, 4], [4, 4, 4], [4, 5, 4], [5, 4, 5], [5, 5, 5], [4, 4, 4, 4], [4, 5, 4, 4], [4, 5, 5, 4], [5, 5, 5, 4], [5, 5, 5, 5],
];

export interface Place {
  /** The middle of a thing, as a share of the card, from 0 to 1. */
  x: number;
  y: number;
}
export interface Group {
  places: Place[];
  /** Width of a thing, as a share of the shorter side. */
  size: number;
}

/** Where `count` things lie on a card with this shape. A wide card has wide rows, a slim one has slim ones. */
export function groupOf(count: number, aspect = 1): Group {
  const rows = ROWS[count] ?? [];
  const cols = Math.max(1, ...rows);
  const isUpright = aspect < 0.95 && cols > rows.length;
  const [across, down] = isUpright ? [rows.length, cols] : [cols, rows.length];
  const [width, height] = aspect > 1 ? [aspect, 1] : [1, 1 / aspect];
  const size = Math.min(width / across, height / Math.max(1, down), 0.62);
  // Things lie close together, so that they are seen as one group, and never at the rim.
  const step = { x: Math.min(width / across, size * 1.18), y: Math.min(height / Math.max(1, down), size * 1.18) };
  // Pictures have a free rim of their own, so they can take a little more than their place.
  const places = rows.flatMap((inRow, row) =>
    Array.from({ length: inRow }, (_, i): Place => {
      const along = i - (inRow - 1) / 2;
      const beside = row - (rows.length - 1) / 2;
      const [x, y] = isUpright ? [beside, along] : [along, beside];
      return { x: 0.5 + (x * step.x) / width, y: 0.5 + (y * step.y) / height };
    }),
  );
  return { places, size: size * 1.04 };
}

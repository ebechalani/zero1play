export interface Dealt {
  /** What lies on the shelf. Null where a piece was taken away and nothing came after it. */
  shelf: (string | null)[];
  /** What waits for a place on the shelf, the next one first. */
  line: string[];
}

/**
 * Lays the first pieces on the shelf and lets the others wait in a line. The next one takes the
 * place of a piece that has gone, so nothing else ever moves. `gone` is in the order of leaving.
 */
export function deal(pieces: readonly string[], places: number, gone: readonly string[]): Dealt {
  const shelf: Dealt['shelf'] = pieces.slice(0, places);
  const line = pieces.slice(places);
  for (const id of gone) {
    const place = shelf.indexOf(id);
    if (place >= 0) shelf[place] = line.shift() ?? null;
    // It was sorted while the shelf had more room, before somebody turned the tablet.
    else if (line.includes(id)) line.splice(line.indexOf(id), 1);
  }
  return { shelf, line };
}

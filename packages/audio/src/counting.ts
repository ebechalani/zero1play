/** Do, re, mi … in semitones. */
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
/** A pause this long means that somebody counts something new. */
const FORGET_MS = 8000;

/** How many semitones above the first one the sound for this number is. 0 is the first object. */
export function countingShift(index: number): number {
  // Two octaves up, then the upper one again, so that long counts never get shrill.
  const place = index < 15 ? index : 8 + ((index - 15) % 7);
  return 12 * Math.floor(place / 7) + MAJOR[place % 7];
}

/** The `rate` for `sfx('count')` that climbs the scale: 0 for the first object, 1 for the second. */
export const countRate = (index: number) => 2 ** (countingShift(index) / 12);

/** Remembers how far somebody has counted, for callers that just say `count`. */
export function createCounter() {
  let index = 0;
  let last = -Infinity;
  return {
    next(): number {
      const now = performance.now();
      if (now - last > FORGET_MS) index = 0;
      last = now;
      return countingShift(index++);
    },
    restart(): void {
      index = 0;
    },
  };
}

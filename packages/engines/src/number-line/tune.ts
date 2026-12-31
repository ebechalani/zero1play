/** The notes of a line, from low to high: do, re, mi, sol, la, over two octaves and a half. */
export const TUNE = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88];

/** The note of a place on a line: 0 is its beginning, 1 its end. */
export const noteAt = (share: number) => TUNE[Math.round(Math.min(1, Math.max(0, share)) * (TUNE.length - 1))];

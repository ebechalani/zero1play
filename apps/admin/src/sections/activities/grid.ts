/**
 * Where an arrow key leads in a grid of tiles, also from one section into the next. Null when
 * the key is none of these. It goes by what is on the screen, so it needs to know no columns.
 */
export function stepInGrid(tiles: readonly HTMLElement[], index: number, key: string): number | null {
  const isMirrored = getComputedStyle(tiles[index]).direction === 'rtl';
  const beside = { ArrowRight: isMirrored ? -1 : 1, ArrowLeft: isMirrored ? 1 : -1 }[key];
  if (beside) return tiles[index + beside] ? index + beside : index;
  if (key === 'Home') return 0;
  if (key === 'End') return tiles.length - 1;
  if (key !== 'ArrowDown' && key !== 'ArrowUp') return null;
  const step = key === 'ArrowDown' ? 1 : -1;
  const boxes = tiles.map((tile) => tile.getBoundingClientRect());
  const { top, left, width } = boxes[index];
  let row: number | undefined;
  let best = index;
  let distance = Infinity;
  for (let i = index + step; boxes[i]; i += step) {
    if (Math.abs(boxes[i].top - top) < 2) continue;
    row ??= boxes[i].top;
    if (Math.abs(boxes[i].top - row) >= 2) break;
    const away = Math.abs(boxes[i].left + boxes[i].width / 2 - left - width / 2);
    if (away < distance) [best, distance] = [i, away];
  }
  return best;
}

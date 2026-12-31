// The bucket: colour runs from one place until it meets another colour.

/** A picture as the canvas gives it: four numbers from 0 to 255 for every pixel. */
export interface Pixels {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** So much may a pixel differ and still belong to the same area. Lines have soft edges and paint has a shine. */
const TOLERANCE = 90;

/** Fills the area around a place and tells how large it is. Null when there is nothing to do. */
export function floodFill({ data, width, height }: Pixels, x: number, y: number, [r, g, b]: readonly [number, number, number]): Box | null {
  x = Math.floor(x);
  y = Math.floor(y);
  if (x < 0 || y < 0 || x >= width || y >= height) return null;
  const seed = (y * width + x) * 4;
  const [sr, sg, sb, sa] = data.subarray(seed, seed + 4);
  const isEmpty = sa < 128;
  if (!isEmpty && Math.max(Math.abs(sr - r), Math.abs(sg - g), Math.abs(sb - b)) < 3) return null;

  const belongs = (pixel: number) => {
    const at = pixel * 4;
    if (isEmpty) return data[at + 3] < 128;
    return data[at + 3] >= 128 && Math.abs(data[at] - sr) + Math.abs(data[at + 1] - sg) + Math.abs(data[at + 2] - sb) <= TOLERANCE;
  };
  const inside = new Uint8Array(width * height);
  const box = { left: x, right: x, top: y, bottom: y };
  const open = [y * width + x];
  while (open.length > 0) {
    const start = open.pop()!;
    if (inside[start]) continue;
    const row = Math.floor(start / width);
    let left = start;
    let right = start;
    while (left > row * width && !inside[left - 1] && belongs(left - 1)) left--;
    while (right < (row + 1) * width - 1 && !inside[right + 1] && belongs(right + 1)) right++;
    inside.fill(1, left, right + 1);
    box.left = Math.min(box.left, left - row * width);
    box.right = Math.max(box.right, right - row * width);
    box.top = Math.min(box.top, row);
    box.bottom = Math.max(box.bottom, row);
    for (const next of [left - width, left + width]) {
      if (next < 0 || next >= inside.length) continue;
      const end = next + right - left;
      for (let pixel = next, wasOpen = false; pixel <= end; pixel++) {
        const isOpen = !inside[pixel] && belongs(pixel);
        if (isOpen && !wasOpen) open.push(pixel);
        wasOpen = isOpen;
      }
    }
  }

  // One pixel further, below the soft edge of the lines around it: no white seam stays.
  const { left, right, top, bottom } = box;
  const [x0, x1, y0, y1] = [Math.max(0, left - 2), Math.min(width - 1, right + 2), Math.max(0, top - 2), Math.min(height - 1, bottom + 2)];
  const near = (pixel: number, col: number, row: number) =>
    (col > 0 && inside[pixel - 1]) || (col < width - 1 && inside[pixel + 1]) || (row > 0 && inside[pixel - width]) || (row < height - 1 && inside[pixel + width]);
  for (let row = y0; row <= y1; row++) {
    for (let col = x0; col <= x1; col++) {
      const pixel = row * width + col;
      if (!inside[pixel] && !near(pixel, col, row)) continue;
      const at = pixel * 4;
      // What is half see-through keeps its own colour on top.
      const cover = inside[pixel] && !isEmpty ? 0 : data[at + 3] / 255;
      if (cover === 1) continue;
      data[at] = r + (data[at] - r) * cover;
      data[at + 1] = g + (data[at + 1] - g) * cover;
      data[at + 2] = b + (data[at + 2] - b) * cover;
      data[at + 3] = 255;
    }
  }
  return { x: x0, y: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
}

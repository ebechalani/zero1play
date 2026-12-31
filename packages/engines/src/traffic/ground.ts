// The toy on which everything stands: green, a kerb, the asphalt with its marks, and the road that leads away.
import { ellipse, draw, roundRect, star, type Art, type RampName } from '@zero1/art';
import { SIDE } from './jam.ts';
import { KERB, PARK, type Table } from './layout.ts';

/** One place of the park in this drawing. */
const U = 100;
const ASPHALT = { light: '#98A5DE', base: '#7480C2', deep: '#5E69AC', shade: '#47518F' };
const PAINT = '#EEF2FF';

function tree(a: Art, x: number, y: number, r: number, color: RampName, fruit?: string) {
  a.dot(x + r * 0.3, y + r * 0.42, r, r * 0.96, '#0F5A4B', 0.32);
  for (const [dx, dy, size] of [[-0.42, 0.3, 0.62], [0.46, 0.3, 0.6], [0.04, -0.42, 0.64]]) a.ball(x + dx * r, y + dy * r, size * r, size * r, color, { gloss: false });
  a.ball(x, y, r * 0.62, r * 0.6, color);
  if (fruit) for (const [dx, dy] of [[-0.5, 0.1], [0.42, -0.18], [0.1, 0.52], [-0.1, -0.66], [0.72, 0.36]]) a.ball(x + dx * r, y + dy * r, r * 0.13, r * 0.13, fruit === 'coral' ? 'coral' : 'yellow', { gloss: false });
}

function flower(a: Art, x: number, y: number, r: number, color: string) {
  a.dot(x + 2, y + 4, r, r * 0.9, '#0F5A4B', 0.25);
  a.flat(star(x, y, r, r * 0.55, 5, -90, 0.5), color);
  a.dot(x, y, r * 0.32, r * 0.32, '#FFF6C9');
}

function pond(a: Art, x: number, y: number, rx: number, ry: number) {
  a.solid(ellipse(x, y, rx + 9, ry + 9), 'sand', { shade: 0.05 });
  a.solid(ellipse(x, y, rx, ry), 'sky', { shade: 0.08, light: [1, 1.15] });
  a.line(`M${x - rx * 0.5} ${y - ry * 0.3}q${rx * 0.25} ${-ry * 0.16} ${rx * 0.5} 0`, '#FFFFFF', 4, 0.75);
  a.line(`M${x} ${y + ry * 0.36}q${rx * 0.2} ${-ry * 0.13} ${rx * 0.4} 0`, '#FFFFFF', 4, 0.55);
  a.solid(ellipse(x + rx * 0.45, y - ry * 0.25, rx * 0.17, rx * 0.15), 'leaf', { shade: 0.12 });
  a.dot(x + rx * 0.45, y - ry * 0.28, rx * 0.06, rx * 0.06, '#FF8FBC');
}

/** What stands on the green between two heights, right of the park. */
function garden(a: Art, left: number, right: number, top: number, bottom: number, isUpper: boolean) {
  const [width, height] = [right - left, bottom - top];
  if (width < 90 || height < 60) return;
  const at = (x: number, y: number): [number, number] => [left + width * x, top + height * y];
  const r = Math.min(56, width * 0.3, height * 0.32);
  if (isUpper) {
    tree(a, ...at(0.34, 0.34), r, 'leaf', 'coral');
    if (width > 190) tree(a, ...at(0.76, 0.6), r * 0.82, 'forest');
    flower(a, ...at(0.2, 0.84), 11, '#FFC9DF');
    if (width > 150) flower(a, ...at(0.62, 0.16), 10, '#FFE08A');
  } else {
    if (width > 170 && height > 200) pond(a, ...at(0.52, 0.34), Math.min(105, width * 0.34), Math.min(56, height * 0.18));
    else tree(a, ...at(0.5, 0.3), r, 'forest');
    if (height > 250) tree(a, ...at(0.3, 0.78), r, 'leaf', 'yellow');
    if (width > 190) flower(a, ...at(0.7, 0.7), 12, '#FFB3A9');
    flower(a, ...at(0.84, 0.88), 11, '#FFFFFF');
  }
}

function marks(a: Art, x: number, y: number, gate: number) {
  // The lane of the taxi is a little lighter, and arrows point at the gate.
  a.flat(roundRect(x + 8, y + gate * U + 3, SIDE * U + KERB * U + 40, U - 6, 16), a.linear([[0, '#B4BFF2', 0.55], [0.9, '#B4BFF2', 0.5], [1, '#B4BFF2', 0]], 0));
  for (let col = 2; col < SIDE; col++) {
    const [cx, cy] = [x + (col + 0.5) * U, y + (gate + 0.5) * U];
    a.line(`M${cx - 9} ${cy - 17}L${cx + 9} ${cy}L${cx - 9} ${cy + 17}`, '#FFD84D', 9, 0.85);
  }
  // Small crosses where four places meet.
  for (let row = 1; row < SIDE; row++)
    for (let col = 1; col < SIDE; col++) {
      const [cx, cy] = [x + col * U, y + row * U];
      a.line(`M${cx - 9} ${cy}H${cx + 9}M${cx} ${cy - 9}V${cy + 9}`, PAINT, 4.5, 0.62);
    }
}

export function groundPicture({ plate, park, unit, isWide }: Table, gate: number): string {
  const [width, height] = [(plate.width / unit) * U, (plate.height / unit) * U];
  const [x, y] = [park.x * U, park.y * U];
  const [kerbX, kerbY, size, k] = [x - KERB * U, y - KERB * U, PARK * U, KERB * U];
  const [road, end] = [y + gate * U, kerbX + size];
  return draw(
    `traffic-ground-${Math.round(width)}-${Math.round(height)}-${gate}`,
    (a) => {
      a.flat(`M0 0H${width}V${height}H0Z`, a.linear([[0, '#A9E27C'], [0.55, '#7CCF63'], [1, '#54B65C']], 60));
      for (let i = 0; i * 120 < width + height; i += 2) a.flat(`M${i * 120} 0h120L${i * 120 + 120 - height * 0.4} ${height}h-120Z`, '#FFFFFF', 0.07);

      // The road away, with a kerb on both sides.
      a.flat(`M${end - 8} ${road - 14}H${width}V${road + U + 20}H${end - 8}Z`, '#A9B7E2');
      a.flat(`M${end - 8} ${road - 14}H${width}V${road + U + 12}H${end - 8}Z`, '#F1F5FF');
      a.flat(`M${end - 30} ${road}H${width}V${road + U}H${end - 30}Z`, ASPHALT.base);
      a.flat(`M${end} ${road}H${width}V${road + 9}H${end}Z`, ASPHALT.shade, 0.35);
      for (let dash = end + 34; dash < width; dash += 74) a.line(`M${dash} ${road + U / 2}h34`, PAINT, 7, 0.9);
      garden(a, end + 6, width - 10, 8, road - 14, true);
      garden(a, end + 6, width - 10, road + U + 24, height - 8, false);
      if (isWide && kerbX > 90) {
        // The buttons are in the middle of this side, so only its corners are free.
        const r = Math.min(40, kerbX * 0.24);
        tree(a, kerbX * 0.27, height - r * 1.5, r, 'forest');
        flower(a, kerbX * 0.72, height - r, 11, '#FFC9DF');
        flower(a, kerbX * 0.2, r * 0.9, 11, '#FFE08A');
        flower(a, kerbX * 0.8, r * 0.7, 9, '#FFFFFF');
      }

      // The park itself: kerb, asphalt and marks.
      a.raw(`<path d="${roundRect(kerbX, kerbY + 14, size, size, 44)}" fill="#1B7256" opacity="0.35"/>`);
      a.raw(`<path d="${roundRect(kerbX, kerbY + 7, size, size, 44)}" fill="#8E9CD0"/>`);
      a.solid(roundRect(kerbX, kerbY, size, size, 44), 'snow', { shade: 0.008 });
      // The kerb throws its shadow on the asphalt, from above and from the left.
      const asphalt = roundRect(x - 4, y - 4, SIDE * U + 8, SIDE * U + 8, 24);
      a.clip(asphalt, () => {
        a.flat(asphalt, ASPHALT.shade);
        a.raw(`<g transform="translate(8 9)"><path d="${asphalt}" fill="${a.linear([[0, ASPHALT.light], [0.35, ASPHALT.base], [1, ASPHALT.deep]], 55)}"/></g>`);
      });
      // The opening of the gate.
      a.flat(`M${x + SIDE * U - 10} ${road}h${k + 26}v${U}h${-k - 26}Z`, ASPHALT.base);
      marks(a, x, y, gate);
      for (const postY of [road - 7, road + U + 7]) {
        a.dot(end - k / 2 + 3, postY + 6, 15, 14, '#1E2A5A', 0.3);
        a.ball(end - k / 2, postY, 14, 14, 'coral');
      }
    },
    width,
    height,
  );
}

// The toy on which everything stands: its ground, a kerb, the asphalt with its marks, and the road that leads away.
import { draw, roundRect, type Art } from '@zero1/art';
import { SIDE } from './jam.ts';
import { KERB, PARK, type Table } from './layout.ts';
import type { Around } from './logic.ts';
import { PLACES } from './surroundings.ts';

/** One place of the park in this drawing. */
const U = 100;
const ASPHALT = { light: '#98A5DE', base: '#7480C2', deep: '#5E69AC', shade: '#47518F' };
const PAINT = '#EEF2FF';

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

export function groundPicture({ plate, park, unit, isWide }: Table, gate: number, around: Around): string {
  const { ground, shadow, ...place } = PLACES[around];
  const [width, height] = [(plate.width / unit) * U, (plate.height / unit) * U];
  const [x, y] = [park.x * U, park.y * U];
  const [kerbX, kerbY, size, k] = [x - KERB * U, y - KERB * U, PARK * U, KERB * U];
  const [road, end] = [y + gate * U, kerbX + size];
  return draw(
    `traffic-ground-${around}-${Math.round(width)}-${Math.round(height)}-${gate}`,
    (a) => {
      a.flat(`M0 0H${width}V${height}H0Z`, a.linear([[0, ground[0]], [0.55, ground[1]], [1, ground[2]]], 60));
      for (let i = 0; i * 120 < width + height; i += 2) a.flat(`M${i * 120} 0h120L${i * 120 + 120 - height * 0.4} ${height}h-120Z`, '#FFFFFF', 0.09);

      // The road away, with a kerb on both sides.
      a.flat(`M${end - 8} ${road - 14}H${width}V${road + U + 20}H${end - 8}Z`, '#A9B7E2');
      a.flat(`M${end - 8} ${road - 14}H${width}V${road + U + 12}H${end - 8}Z`, '#F1F5FF');
      a.flat(`M${end - 30} ${road}H${width}V${road + U}H${end - 30}Z`, ASPHALT.base);
      a.flat(`M${end} ${road}H${width}V${road + 9}H${end}Z`, ASPHALT.shade, 0.35);
      for (let dash = end + 34; dash < width; dash += 74) a.line(`M${dash} ${road + U / 2}h34`, PAINT, 7, 0.9);
      const free = width - end - 16;
      if (free > 90) {
        const [above, below] = [{ left: end + 6, right: width - 10, top: 8, bottom: road - 14 }, { left: end + 6, right: width - 10, top: road + U + 24, bottom: height - 8 }];
        place.above(a, above);
        place.below(a, below);
        place.small(a, above.left + free * 0.16, above.bottom - 26, 11, 0);
        place.small(a, below.right - free * 0.12, below.bottom - 24, 11, 2);
        if (free > 190) {
          place.small(a, above.left + free * 0.62, above.top + 26, 10, 1);
          place.small(a, below.left + free * 0.72, below.top + (below.bottom - below.top) * 0.62, 11, 3);
        }
      }
      if (isWide && kerbX > 90) {
        // The buttons are in the middle of this side, so only its corners are free.
        const r = Math.min(40, kerbX * 0.24);
        place.corner(a, kerbX * 0.27, height - r * 1.5, r);
        place.small(a, kerbX * 0.72, height - r, 11, 0);
        place.small(a, kerbX * 0.2, r * 0.9, 11, 1);
        place.small(a, kerbX * 0.8, r * 0.7, 9, 2);
      }

      // The park itself: kerb, asphalt and marks.
      a.raw(`<path d="${roundRect(kerbX, kerbY + 14, size, size, 44)}" fill="${shadow}" opacity="0.35"/>`);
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

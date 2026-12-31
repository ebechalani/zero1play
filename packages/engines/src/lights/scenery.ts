// The night around the house, the house itself and its garden, drawn in the pixels of the stage. All of
// it stands still. What moves or changes lies above it: moon, stars, windows and lamps.
import { Art, ellipse, mix, RAMPS, roundRect, type Ramp } from '@zero1/art';
import type { Plan, Round } from './layout.ts';

/** Walls and roofs, a little darker than in the sun. */
const night = ({ light, base, deep, shade }: Ramp): Ramp => ({ light: mix(light, '#5A5FC8', 0.2), base: mix(base, '#3A3F9E', 0.2), deep: mix(deep, '#2A2F86', 0.28), shade: mix(shade, '#1E2A5A', 0.3) });
const HOUSES: readonly { wall: Ramp; roof: Ramp }[] = [
  { wall: RAMPS.coral, roof: RAMPS.purple },
  { wall: RAMPS.turquoise, roof: RAMPS.coral },
  { wall: RAMPS.purple, roof: RAMPS.pink },
  { wall: RAMPS.wood, roof: RAMPS.red },
  { wall: RAMPS.sky, roof: RAMPS.orange },
].map(({ wall, roof }) => ({ wall: night(wall), roof: night(roof) }));
const LAWN: Ramp = { light: '#4FA98C', base: '#2C8574', deep: '#1D6164', shade: '#164a56' };

function tree(a: Art, { x, y, r }: Round, ground: number) {
  a.shadow(x + r * 0.2, ground + r * 0.14, r * 0.95, r * 0.2, 0.4, '#0C2A3C');
  a.pill(x - r * 0.13, y, r * 0.26, ground - y + r * 0.1, night(RAMPS.bark), { gloss: false });
  a.ball(x, y, r, r * 1.04, { light: '#74CC9A', base: '#2F9A78', deep: '#1C6E68', shade: '#145056' });
}

function roof(a: Art, { roof: { x, y, w, h } }: Plan, paint: Ramp) {
  const [slope, round] = [Math.min(w * 0.17, h * 1.25), Math.min(h * 0.42, 40)];
  const foot = Math.min(h * 0.16, 12);
  const shape = `M${x + foot} ${y + h}C${x - foot * 0.6} ${y + h} ${x - foot * 0.5} ${y + h - foot * 1.6} ${x + foot * 0.6} ${y + h - foot * 2.6}L${x + slope - round * 0.5} ${y + round * 0.6}Q${x + slope} ${y} ${x + slope + round} ${y}H${x + w - slope - round}Q${x + w - slope} ${y} ${x + w - slope + round * 0.5} ${y + round * 0.6}L${x + w - foot * 0.6} ${y + h - foot * 2.6}C${x + w + foot * 0.5} ${y + h - foot * 1.6} ${x + w + foot * 0.6} ${y + h} ${x + w - foot} ${y + h}Z`;
  a.solid(shape, paint, {
    shade: 0.09,
    inside: (b) => {
      // Rows of round tiles.
      const rows = Math.max(2, Math.round(h / 26));
      const high = h / rows;
      const wide = Math.max(18, high * 1.25);
      for (let row = 0; row < rows; row++) {
        const edge = y + h - (rows - 1 - row) * high - high * 0.12;
        let line = '';
        for (let at = x - (row % 2) * wide * 0.5 - wide; at < x + w + wide; at += wide) line += `M${at} ${edge - high * 0.42}q${wide / 2} ${high * 0.62} ${wide} 0`;
        b.line(line, paint.deep, Math.max(1.6, high * 0.09), 0.55);
      }
      b.line(`M${x + slope + round} ${y + 3}H${x + w - slope - round}`, '#FFFFFF', 3, 0.35);
    },
  });
}

export function drawScenery(plan: Plan, colours: number): string {
  const { width, height, wall, roof: top, door, ground, sign, trees } = plan;
  const { wall: paint, roof: cover } = HOUSES[colours % HOUSES.length]!;
  const a = new Art('lights-scenery', width, height);
  const over = Math.max(width, height);

  a.raw(`<rect width="${width}" height="${height}" fill="${a.linear([[0, '#16205F'], [0.45, '#2C3A93'], [0.8, '#5A5CB8'], [1, '#8C78C8']])}"/>`);
  // Hills far away, and the lawn.
  a.raw(`<ellipse cx="${width * 0.2}" cy="${ground + over * 0.16}" rx="${width * 0.5}" ry="${over * 0.16 + height * 0.16}" fill="#34489C"/><ellipse cx="${width * 0.88}" cy="${ground + over * 0.2}" rx="${width * 0.5}" ry="${over * 0.2 + height * 0.1}" fill="#2B4B8E"/>`);
  a.solid(`M-20 ${ground + 10}Q${width * 0.5} ${ground - 14} ${width + 20} ${ground + 8}V${height + 60}H-20Z`, LAWN, { shade: 0 });
  a.line(`M-20 ${ground + 12}Q${width * 0.5} ${ground - 12} ${width + 20} ${ground + 10}`, '#7FD0AE', 3, 0.5);
  for (const one of trees) tree(a, one, ground);
  a.shadow(width / 2, ground + 5, wall.w * 0.62, Math.max(8, (height - ground) * 0.4), 0.55, '#0C2A3C');

  // The small house beside the big one has a door of its own.
  if (door?.isBeside) {
    a.solid(roundRect(door.x - 10, door.y + door.h * 0.16, door.w * 0.86 + 10, door.h * 0.84 + 3, 10), paint, { shade: 0.05 });
    a.solid(`M${door.x - 14} ${door.y + door.h * 0.24}V${door.y - door.h * 0.02}Q${door.x + door.w * 0.62} ${door.y - 4} ${door.x + door.w * 0.96} ${door.y + door.h * 0.18}Q${door.x + door.w} ${door.y + door.h * 0.25} ${door.x + door.w * 0.92} ${door.y + door.h * 0.26}Z`, cover, { shade: 0.08 });
  }
  // A chimney.
  const pipe = Math.min(top.w * 0.07, 44);
  a.pill(top.x + top.w * 0.74, top.y - Math.min(plan.moon.y, pipe * 0.5), pipe, top.h * 0.8, paint, { r: pipe * 0.18, gloss: false });
  a.pill(top.x + top.w * 0.74 - pipe * 0.14, top.y - Math.min(plan.moon.y, pipe * 0.5) - pipe * 0.1, pipe * 1.28, pipe * 0.34, RAMPS.snow, { r: pipe * 0.17 });

  const high = ground - wall.y + 3;
  a.solid(roundRect(wall.x, wall.y, wall.w, high, Math.min(16, wall.w * 0.04)), paint, {
    shade: 0.02,
    inside: (b) => {
      const step = Math.max(14, plan.cell.h / 5);
      let boards = '';
      for (let y = wall.y + step; y < ground; y += step) boards += `M${wall.x} ${y}h${wall.w}`;
      b.line(boards, paint.deep, 1.6, 0.3);
      // The eaves throw a shadow.
      b.raw(`<rect x="${wall.x}" y="${wall.y}" width="${wall.w}" height="${wall.h * 0.1}" fill="${b.linear([[0, '#1E1A5E', 0.5], [1, '#1E1A5E', 0]])}"/>`);
      b.raw(`<rect x="${wall.x}" y="${wall.y}" width="${wall.w}" height="${high}" fill="${b.linear([[0, '#1E1A5E', 0], [0.7, '#1E1A5E', 0], [1, '#1E1A5E', 0.22]], 0)}"/>`);
    },
  });
  a.pill(wall.x - 4, ground - 5, wall.w + 8, 11, RAMPS.metal, { gloss: false });
  roof(a, plan, cover);

  // The white ring of the attic window, or a post for the sign.
  if (sign.hasPost) a.pill(sign.x - sign.r * 0.13, sign.y, sign.r * 0.26, ground - sign.y + 6, RAMPS.wood, { gloss: false });
  a.dot(sign.x + sign.r * 0.05, sign.y + sign.r * 0.1, sign.r * 1.17, sign.r * 1.17, '#1E1A5E', 0.3);
  a.solid(ellipse(sign.x, sign.y, sign.r * 1.14, sign.r * 1.14), RAMPS.snow, { shade: 0.05 });
  return a.inner();
}

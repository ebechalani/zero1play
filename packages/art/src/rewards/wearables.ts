/**
 * What a child can wear on the portrait, as things of their own: the same shapes as in
 * `avatars/wear.ts`, with the details that only show when they are big. And the five
 * wallpapers for the room, as rolls that hang open.
 */
import { draw, INK, RAMPS, star, type Art, type Ramp } from '../kit.ts';
import { bands, cast, follow, form, limb, oval, repeat, stamp, trace, within, type Joint } from '../avatars/shapes.ts';
import { AQUA, crown, explorer, GOLD, helmet, rainbow, wizard } from '../avatars/wear.ts';
import { bird, bubble, cloud, fish, leaf, lolly, moon, mushroom, pine, planet, scatter, shell, sparkle, starlet, sun, sweet, tree, waves } from '../room/patterns.ts';

const DARK: Ramp = { light: '#7785CE', base: '#38468C', deep: '#25306B', shade: '#171F48' };
const STEEL: Ramp = { light: '#FFFFFF', base: '#D5DEF5', deep: '#9CABDA', shade: '#56639A' };

/** A little star of light. */
const glint = (a: Art, x: number, y: number, r: number, color = '#FFE08A') => a.flat(star(x, y, r, r * 0.34, 4, -90, 0.35), color);

export default {
  'hat-explorer': () =>
    draw('reward-hat-explorer', (a) => {
      a.group('translate(256 236) rotate(-4) scale(1.2)', () => {
        const cord = 'M-122 26C-112 86 -56 116 -7 128M122 26C112 86 56 116 7 128M-4 148C-8 162 -20 168 -26 178M4 148C8 164 18 172 28 180';
        a.line(cord, '#69392B', 9);
        a.line(cord, '#B37A55', 4, 0.8);
        a.pill(-13, 114, 26, 38, 'orange', { r: 11 });
        for (const x of [-27, 29]) a.ball(x, 182, 9, 9, 'yellow');
        explorer.draw(a);
        // Two little rings let the air in.
        for (const x of [-46, -26]) a.ring(x, -56, 7, 8, 4, GOLD);
        a.raw('<g stroke-dasharray="9 8">');
        a.line('M-178 6C-140 24 -80 29 0 30C80 29 140 24 178 6', '#FFF8E6', 3, 0.8);
        a.raw('</g>');
      });
    }),

  'hat-crown': () =>
    draw('reward-hat-crown', (a) => {
      a.group('translate(256 340) scale(1.86)', () => {
        crown.back(a);
        crown.draw(a);
        // Pearls along the edge.
        repeat(a, [-80, -64, -48, -32, -16, 0, 16, 32, 48, 64, 80].map((x): [number, number] => [x, Math.round((22 - (x / 90) ** 2 * 20) * 10) / 10]), () => a.ball(0, 0, 6, 6, { light: '#FFFFFF', base: '#F4F1FF', deep: '#C3BDE8', shade: '#8E86C4' }));
        a.shine(-3, -3, 4, 2.4, -30, 0.9);
      });
    }),

  'hat-wizard': () =>
    draw('reward-hat-wizard', (a) => {
      a.group('translate(254 378) scale(1.28)', () => {
        wizard.draw(a);
        a.flat('M44 -106A17 17 0 1 0 58 -80A14 14 0 0 1 44 -106Z', '#FFF3C4');
        a.flat(star(-12, -40, 6, 2.6, 4, -90, 0.2) + star(70, -36, 6, 2.6, 4, -90, 0.2) + star(26, -152, 6, 2.6, 4, -90, 0.2), '#FFFFFF', 0.9);
        a.raw('<g stroke-dasharray="8 8">');
        a.line('M-166 -2C-130 16 -80 24 0 25C80 24 130 16 166 -2', '#FFE08A', 3, 0.75);
        a.raw('</g>');
      });
      // Magic that comes out of the tip.
      glint(a, 430, 104, 24);
      glint(a, 466, 178, 14, '#FF9FC4');
      glint(a, 336, 74, 14, '#8FD8FF');
      a.ball(470, 124, 8, 8, 'turquoise', { gloss: false });
    }),

  'hat-astronaut': () =>
    draw('reward-hat-astronaut', (a) => {
      a.group('translate(250 246) scale(1.01)', () => {
        // The hose brings air from the back.
        const hose: Joint[] = [[190, 60, 15], [222, 122, 15], [198, 184, 15], [104, 190, 15]];
        form(a, limb(hose), STEEL, 6);
        for (let t = 0.3; t < 2.7; t += 0.24) {
          const { x, y, dx, dy, half } = follow(hose, t);
          a.line(trace([[x + dy * half, y - dx * half], [x + dx * 4, y + dy * 4], [x - dy * half, y + dx * half]]), STEEL.shade, 4, 0.5);
        }
        helmet.draw(a, () => {
          a.flat('M-200 -160H200V160H-200Z', a.linear([[0, '#3F58C9'], [0.55, '#2A3C93'], [1, '#1C2760']], 70));
          a.flat(star(-26, -74, 9, 3.6, 4, -90, 0.2) + star(66, -86, 6, 2.6, 4, -90, 0.2) + star(-84, 26, 6, 2.6, 4, -90, 0.2) + star(98, 30, 9, 3.6, 4, -90, 0.2) + star(20, 84, 6, 2.6, 4, -90, 0.2), '#FFE9A8');
          for (const [x, y, r] of [[-58, -30, 3], [30, -40, 2.5], [-40, 76, 2.5], [112, -26, 2.5], [78, 82, 3]] as const) a.dot(x, y, r, r, '#FFFFFF', 0.8);
          // Home, reflected in the glass.
          a.ball(28, 20, 40, 40, { light: '#A6DCFF', base: '#3B8CF0', deep: '#2360CF', shade: '#1B3FA6' }, {
            inside: () => {
              a.flat('M2 -6C14 -16 34 -14 36 -2C38 10 22 8 20 20C18 32 4 26 2 12Z', RAMPS.leaf.base);
              a.flat('M46 24C58 16 74 22 70 36C64 50 48 48 44 38Z', RAMPS.leaf.base);
            },
          });
        });
        a.ring(0, 194, 17, 15, 8, GOLD);
      });
    }),

  'headphones-star': () =>
    draw('reward-headphones-star', (a) => {
      const cable = 'M120 420C122 474 186 492 244 470C296 450 330 446 352 462';
      a.line(cable, RAMPS.coral.deep, 13);
      a.line(cable, RAMPS.coral.base, 8);
      a.group('translate(352 462) rotate(24)', () => {
        a.pill(-6, -13, 50, 26, 'coral', { r: 10 });
        a.pill(40, -6, 40, 12, GOLD, { r: 6 });
        a.line('M54 -6V6M64 -6V6', GOLD.shade, 2.5, 0.7);
      });
      // The right side, seen from within: a soft cushion and the little loudspeaker.
      form(a, oval(414, 306, 58, 100, -6), AQUA, 12);
      const band = limb([[104, 262, 16], [116, 150, 20], [246, 66, 24], [376, 134, 20], [404, 236, 16]]);
      form(a, limb([[172, 134, 12], [246, 102, 19], [322, 128, 12]]), DARK, 6);
      form(a, band, AQUA, 9);
      a.line(trace([[122, 158], [170, 92], [238, 58]]), '#FFFFFF', 7, 0.6);
      a.dot(384, 306, 54, 94, DARK.base, 1, -6);
      const grille = oval(382, 306, 34, 66, -6);
      form(a, grille, { light: '#5667B8', base: '#33407F', deep: '#25306B', shade: INK }, 6, () => {
        for (let row = -3; row <= 3; row++) for (let i = -1; i <= 1; i++) a.dot(382 + i * 17 + (row % 2) * 8 - row * 2, 306 + row * 17, 4, 5, '#8FA0E8', 0.75);
      });
      a.ring(384, 306, 56, 96, 27, DARK);
      // The left side, seen from outside.
      form(a, oval(164, 322, 56, 98, 6), DARK, 12);
      const cup = oval(122, 324, 78, 106, 6);
      form(a, cup, AQUA, 15, () => {
        cast(a, oval(118, 322, 58, 82, 6), AQUA.deep, { dx: -3, dy: -5, opacity: 0.5 });
      });
      form(a, oval(118, 322, 56, 80, 6), { light: '#5FE0D0', base: '#14AFA0', deep: '#0B7F80', shade: AQUA.shade }, 8);
      const big = star(118, 324, 50, 26, 5, -86, 0.32);
      stamp(a, big, `fill="${AQUA.shade}" opacity=".35"`, 5, 8);
      form(a, big, 'yellow', 6);
      a.shine(76, 256, 9, 24, 28, 0.75);
    }),

  'glasses-round': () =>
    draw('reward-glasses-round', (a) => {
      const blue = RAMPS.blue;
      a.group('rotate(-4 256 256)', () => {
        // The arms reach back, away from us.
        for (const side of [-1, 1]) {
          const at = ([x, y, half]: Joint): Joint => [256 + side * x, y, half];
          form(a, limb(([[202, 296, 12], [196, 214, 11], [166, 128, 10], [136, 92, 10]] as Joint[]).map(at)), { ...blue, light: blue.base, base: blue.deep, deep: blue.shade }, 6);
          form(a, limb(([[166, 128, 12], [146, 100, 13], [118, 84, 13]] as Joint[]).map(at)), 'coral', 6);
        }
        a.tube('M236 300Q256 274 276 300', 22, 'blue');
        repeat(a, [[152, 316], [360, 316]], () => {
          a.dot(0, 0, 84, 84, a.linear([[0, '#E9F7FF', 0.95], [0.5, '#BFE6FF', 0.75], [1, '#8CCBFF', 0.85]], 60));
          within(a, oval(0, 0, 84, 84), () => {
            a.flat('M-96 34L10 -96H46L-96 78Z', '#FFFFFF', 0.6);
            a.flat('M-70 96L72 -78H88L-46 96Z', '#FFFFFF', 0.4);
          });
          a.ring(0, 0, 96, 96, 22, 'blue');
        });
        for (const x of [56, 456]) a.ball(x, 302, 9, 9, GOLD, { gloss: false });
      });
    }),

  'scarf-rainbow': () =>
    draw('reward-scarf-rainbow', (a) => {
      const colors = ['red', 'orange', 'yellow', 'leaf', 'sky', 'blue', 'purple'] as const;
      // Around the neck: behind we see the inside of the scarf, in front the outside.
      const back: Joint[] = [[86, 150, 60], [150, 92, 60], [256, 78, 60], [362, 92, 60], [426, 150, 60]];
      rainbow(a, 'M80 148C84 84 168 44 256 44C344 44 428 84 432 148C400 112 330 96 256 96C182 96 112 112 80 148Z', back, [...colors].reverse(), 9, { far: true });
      /** An end of the scarf, cut straight, with threads. */
      const end = (spine: Joint[], list: readonly (typeof colors)[number][]) => {
        const { x, y, dx, dy, half } = follow(spine, spine.length - 1);
        const last = list[list.length - 1];
        a.group(`translate(${Math.round(x)} ${Math.round(y)}) rotate(${Math.round((Math.atan2(dy, dx) * 180) / Math.PI - 90)})`, () => {
          const count = 7;
          const step = (half * 2 - 4) / count;
          const places = Array.from({ length: count }, (_, i): [number, number] => [Math.round((i + 0.5) * step - half + 2), i % 2 ? 2 : 0]);
          repeat(a, places, () => form(a, limb([[0, -6, 5], [1, 16, 6], [-1, 36, 6]]), last, 4));
        });
        rainbow(a, bands(spine, [[0, spine.length - 1]], 0, 1), spine, list, 13);
      };
      end([[292, 262, 36], [334, 330, 46], [366, 404, 50]], ['orange', 'yellow', 'leaf', 'sky', 'blue']);
      end([[226, 268, 42], [194, 350, 53], [172, 438, 56]], ['purple', 'blue', 'leaf', 'yellow', 'orange', 'red']);
      const front: Joint[] = [[70, 128, 90], [132, 210, 90], [256, 238, 90], [380, 210, 90], [442, 128, 90]];
      rainbow(a, 'M80 146C108 174 182 188 256 188C330 188 404 174 432 146C444 178 442 212 420 240C386 282 326 302 256 302C186 302 126 282 92 240C70 212 68 178 80 146Z', front, colors, 15, {
        marks: (shade) => a.line('M88 188C120 242 184 272 246 276M100 172C146 212 200 228 246 230M424 188C400 228 362 252 316 264', shade, 7, 0.45),
      });
      form(a, 'M206 218C216 188 296 186 308 218C318 246 312 286 292 300C270 312 236 310 220 296C202 278 200 242 206 218Z', 'pink', 13, () => a.line('M236 204C222 232 224 270 240 298M270 198C262 228 264 270 280 298', RAMPS.pink.shade, 7, 0.4));
      a.shine(228, 218, 9, 16, 28, 0.6);
    }),

  'wallpaper-sky': () =>
    roll('sky', ['#5CB6FF', '#A6DCFF', '#DDF3FF'], ['#8FD0FF', '#2F62C9'], (a) => {
      const white = { base: '#FFFFFF', shade: '#CDE6FA' };
      scatter(a, [{ x: 136, y: 186, s: 0.88 }, { x: 322, y: 300, s: 0.88, flip: true }, { x: 136, y: 404, s: 0.88 }, { x: 330, y: 104, s: 0.66 }], () => cloud(a, white));
      scatter(a, [{ x: 318, y: 164, s: 0.78 }, { x: 116, y: 264, s: 0.78, turn: 12 }, { x: 322, y: 372, s: 0.78 }], () => sun(a, { base: '#FFC93C', shade: '#F59A2A' }));
      scatter(a, [{ x: 226, y: 246 }, { x: 226, y: 336, s: 0.8 }, { x: 226, y: 134, s: 0.8 }], () => bird(a, '#3E8FD8'));
    }),

  'wallpaper-stars': () =>
    roll('stars', ['#28348A', '#3E46A8', '#6A5FD0'], ['#5B66C8', '#120F4A'], (a) => {
      scatter(a, [{ x: 112, y: 152 }, { x: 226, y: 246, turn: 14 }, { x: 346, y: 356, turn: -10 }, { x: 104, y: 346, turn: 12, s: 0.8 }, { x: 246, y: 88, s: 0.7 }], () => starlet(a, '#FFD65C', 36));
      scatter(a, [{ x: 318, y: 176 }], () => moon(a, { base: '#FFEBAE', shade: '#F2CE7E' }));
      scatter(a, [{ x: 202, y: 378, s: 0.95 }], () => planet(a, { base: '#FF8D8A', shade: '#E2587A' }, '#5FE0D0'));
      scatter(a, [{ x: 194, y: 158, s: 1.1 }, { x: 112, y: 254 }, { x: 334, y: 268, s: 1.1 }, { x: 276, y: 318, s: 0.7 }, { x: 266, y: 146, s: 0.6 }, { x: 290, y: 382, s: 0.8 }, { x: 372, y: 116, s: 0.7 }], () => sparkle(a, '#FFFFFF'));
      scatter(a, [{ x: 160, y: 206 }, { x: 166, y: 314 }, { x: 272, y: 218 }, { x: 376, y: 226 }, { x: 72, y: 202 }, { x: 150, y: 96 }], () => a.dot(0, 0, 4, 4, '#B9C2FF'));
    }),

  'wallpaper-forest': () =>
    roll('forest', ['#E4F6C4', '#CDEBA6', '#B6DF8E'], ['#9CD07A', '#1F7F58'], (a) => {
      const trunk = '#A5673F';
      const s = 0.73;
      scatter(a, [{ x: 95, y: 174, s }, { x: 311, y: 297, s, flip: true }, { x: 182, y: 420, s }], () => tree(a, { base: '#5CC45A', shade: '#36A052' }, trunk));
      scatter(a, [{ x: 268, y: 174, s }, { x: 138, y: 297, s, flip: true }, { x: 355, y: 420, s }], () => tree(a, { base: '#FFB347', shade: '#F28A2E' }, trunk));
      scatter(a, [{ x: 182, y: 174, s }, { x: 355, y: 174, s }, { x: 52, y: 297, s }, { x: 398, y: 297, s }, { x: 268, y: 420, s }], () => pine(a, { base: '#1FA583', shade: '#0F8270' }, trunk));
      scatter(a, [{ x: 225, y: 297, s: 1.15 }, { x: 95, y: 398, s: 1.15 }], () => mushroom(a, { base: '#FF7B74', shade: '#E04A5E' }, '#FFF3DC', '#FFFFFF'));
      scatter(a, [{ x: 225, y: 206, s: 0.8 }, { x: 95, y: 310, s: 0.8, turn: 40 }], () => leaf(a, { base: '#7ACB5E', shade: '#3F9E50' }));
    }),

  'wallpaper-sea': () =>
    roll('sea', ['#C9F2FB', '#7FD8F4', '#36A9E6'], ['#5CC3F0', '#1450A8'], (a) => {
      const bands: [number, string][] = [[150, '#A5E6F8'], [228, '#74D2F3'], [306, '#4DBBEC'], [384, '#2F9CDF']];
      bands.forEach(([y, color], i) => {
        const edge = waves(460, y, 124, 24, i % 2 ? 62 : 0);
        a.flat(`${edge}V480H-80Z`, color);
        a.line(edge, '#FFFFFF', 6, 0.75);
      });
      scatter(a, [{ x: 142, y: 196, s: 0.92 }, { x: 330, y: 352, s: 0.92 }], () => fish(a, { base: '#FF8A4C', shade: '#E4572F' }, INK));
      scatter(a, [{ x: 310, y: 272, s: 0.8, flip: true }], () => fish(a, { base: '#FFD04A', shade: '#F39A24' }, INK));
      scatter(a, [{ x: 128, y: 276, s: 0.95, turn: -12 }, { x: 318, y: 190, s: 0.8, turn: 14 }], () => shell(a, { base: '#FF9FC2', shade: '#E4679A' }));
      scatter(a, [{ x: 78, y: 176 }, { x: 88, y: 152, s: 0.6 }, { x: 264, y: 330 }, { x: 252, y: 308, s: 0.6 }, { x: 242, y: 252, s: 0.7 }, { x: 118, y: 360 }, { x: 132, y: 338, s: 0.6 }, { x: 376, y: 246, s: 0.8 }], () => bubble(a, '#FFFFFF'));
    }),

  'wallpaper-candy': () =>
    roll('candy', ['#FFF6F2', '#FFF0F2', '#FFE6EE'], ['#FFA9C8', '#C0408F'], (a) => {
      for (let x = 52; x < 400; x += 100) a.flat(`M${x} 0H${x + 50}V500H${x}Z`, '#FFC0D6');
      for (let x = 102; x < 460; x += 50) a.line(`M${x} 0V500`, '#FF9DBF', 3, 0.7);
      scatter(a, [{ x: 102, y: 172, s: 0.92 }, { x: 350, y: 296, s: 0.92 }], () => lolly(a, { base: '#FF7B86', shade: '#FFFFFF' }, '#FFFFFF'));
      scatter(a, [{ x: 226, y: 262, s: 0.92 }], () => lolly(a, { base: '#9A78F5', shade: '#EDE4FF' }, '#FFFFFF'));
      scatter(a, [{ x: 102, y: 366, s: 0.92 }, { x: 350, y: 112, s: 0.8 }], () => lolly(a, { base: '#2EC6B4', shade: '#DFFBF4' }, '#FFFFFF'));
      scatter(a, [{ x: 226, y: 152, turn: -24 }, { x: 102, y: 292, turn: 20 }], () => sweet(a, { base: '#FFC93C', shade: '#F59A2A' }));
      scatter(a, [{ x: 350, y: 212, turn: -20 }, { x: 226, y: 404, turn: 18 }], () => sweet(a, { base: '#4DB2F5', shade: '#1F7FD8' }));
    }),
} satisfies Record<string, () => string>;

/**
 * A roll of wallpaper that hangs open. We see it from the front and a little from the right,
 * so the paper leaves the roll at the left edge of its round end.
 * `colors` run down the paper. `edge` is the print where one sees the layers from the side.
 */
function roll(key: string, colors: [string, string, string], [edge, shadow]: [string, string], print: (a: Art) => void): string {
  return draw(`reward-wallpaper-${key}`, (a) => {
    a.raw('<g transform="translate(-6 -15) scale(1.07)">');
    const paper = 'M78 44H424A26 60 0 0 0 398 104V430H52V104A26 60 0 0 1 78 44Z';
    // The round end, with all the layers of paper and a cardboard core.
    form(a, oval(424, 104, 26, 60), 'cream', 5, () => {
      for (const k of [0.84, 0.68, 0.52]) a.raw(`<ellipse cx="424" cy="104" rx="${26 * k}" ry="${60 * k}" fill="none" stroke="${edge}" stroke-width="3.5"/>`);
      a.dot(424, 104, 10, 23, RAMPS.wood.deep);
      a.dot(425, 105, 7, 18, RAMPS.wood.shade);
    });
    a.clip(paper, () => {
      a.flat('M40 30H440V450H40Z', a.linear([[0.1, colors[0]], [0.55, colors[1]], [1, colors[2]]]));
      print(a);
      // The roll is round: bright where it faces the light and darker towards the back. The sheet hangs down in front of it.
      a.flat('M40 30H440V200H40Z', a.linear([[0.08, shadow, 0.38], [0.15, shadow, 0.08], [0.24, '#FFFFFF', 0.5], [0.34, '#FFFFFF', 0.1], [0.42, shadow, 0], [0.56, shadow, 0.13], [1, shadow, 0]]));
      a.flat('M300 30H440V450H300Z', a.linear([[0, shadow, 0], [1, shadow, 0.2]], 0));
      a.flat('M40 372H440V432H40Z', a.linear([[0, shadow, 0], [1, shadow, 0.34]]));
    });
    // Below, the paper curls up and shows its back.
    form(a, oval(402, 434, 13, 29), { light: '#FFFFFF', base: '#F2E6D8', deep: '#D9C3AE', shade: '#A98A78' }, 3, () => a.raw(`<ellipse cx="402" cy="434" rx="7" ry="17" fill="none" stroke="${edge}" stroke-width="3"/>`));
    const curl = 'M52 405H402A13 29 0 0 0 402 463H52A13 29 0 0 1 52 405Z';
    a.clip(curl, () => {
      a.flat('M30 400H420V470H30Z', a.linear([[0, '#EADBCB'], [0.3, '#FFFFFF'], [0.55, '#FFF8EE'], [1, '#D3BBA8']]));
    });
    a.raw('</g>');
  });
}

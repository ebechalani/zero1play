/**
 * Things that live between the islands: boats, a whale, clouds, a bridge.
 * Everything that swims brings its own bit of foam, so it can be put anywhere on the sea.
 */
import { blob, draw, ellipse, mix, roundRect, star, type Art, type Paint, type Ramp } from '../kit.ts';
import { dice } from './base.ts';
import { glow, zeroWindow } from './details.ts';
import { drumPath, frame, rampFor, thickness, TILT, type Pt } from './diorama.ts';

const DECK: Ramp = { light: '#FFE9C2', base: '#F0BE7C', deep: '#C98A4B', shade: '#8E5A34' };
const HULL: Ramp = { light: '#E8B684', base: '#BF7E4D', deep: '#935838', shade: '#633A2E' };

/** Foam around something that swims. */
function wake(a: Art, cx: number, cy: number, rx: number, ry = rx * 0.24, seed = 1) {
  const random = dice(seed);
  a.dot(cx, cy + ry * 0.2, rx * 1.14, ry * 1.6, a.radial([[0, '#C9FFF6', 0.85], [0.7, '#C9FFF6', 0.45], [1, '#C9FFF6', 0]]));
  a.flat(blob(Array.from({ length: 28 }, (_, i): Pt => {
    const t = (i / 28) * Math.PI * 2;
    const wide = Math.abs(Math.sin(t));
    const k = i % 2 ? 1 - wide * 0.09 : 1 + wide * (0.05 + random() * 0.1);
    return [cx + Math.cos(t) * rx * (1 + (k - 1) * 0.3), cy + Math.sin(t) * ry * k];
  }), 1.1), '#FFFFFF', 0.95);
}

function boat(a: Art) {
  wake(a, 164, 176, 142, 30, 3);
  a.tube('M104 60L52 178', 8, 'wood', { gloss: false });
  a.solid(ellipse(48, 186, 13, 22), 'coral', { shade: 0.12 });
  const rim = 'M22 92C56 60 128 50 192 58C246 66 286 84 306 100C276 126 214 140 148 138C88 136 40 122 22 92Z';
  a.solid('M22 92C24 138 62 182 142 186C226 190 292 152 306 100C276 126 214 140 148 138C88 136 40 122 22 92Z', HULL, {
    shade: 0.1,
    inside: () => {
      a.line('M20 112C46 146 96 160 150 162C218 164 276 146 304 120', '#FF6B6B', 13);
      a.line('M24 136C60 172 110 182 160 182C216 180 262 168 292 140', HULL.shade, 3, 0.4);
    },
  });
  a.flat(rim, '#7F4A33');
  a.clip(rim, () => {
    a.group('translate(0 13)', () => a.flat(rim, a.linear([[0, '#A8693F'], [1, '#D9A06E']], 90)));
    a.solid('M92 62H124L118 134H84Z', DECK, { shade: 0.06 });
    a.solid('M186 58H216L220 134H186Z', DECK, { shade: 0.06 });
  });
  a.tube(rim, 11, DECK, { gloss: false });
  a.tube('M206 66L262 172', 8, 'wood', { gloss: false });
  a.solid('M253 164C264 156 274 166 280 182C286 198 282 208 274 208C262 206 250 184 253 164Z', 'coral', { shade: 0.12 });
  a.ball(206, 66, 6, 6, 'yellow', { gloss: false });
  a.shine(70, 72, 22, 3.4, -13, 0.85);
}

function sailboat(a: Art) {
  wake(a, 164, 300, 134, 26, 5);
  a.solid('M154 36C158 28 166 28 170 36V256H154Z', 'wood', { shade: 0.1 });
  a.solid('M176 44C240 92 276 156 280 224C246 236 210 236 176 230Z', 'snow', {
    shade: 0.08,
    inside: () => {
      a.solid('M170 142C210 152 246 152 290 142V184C250 196 210 196 170 186Z', 'yellow', { shade: 0.08 });
      a.line('M176 96C200 100 222 100 244 96', '#A9B7E2', 2.6, 0.7);
    },
  });
  a.solid('M148 70C124 122 88 178 50 222C84 234 118 234 148 228Z', 'coral', { shade: 0.09 });
  a.shine(120, 162, 4.5, 26, 32, 0.55);
  a.shine(192, 82, 5, 14, -20, 0.95);
  a.solid('M172 26C188 18 200 32 218 26C214 36 216 40 218 48C200 52 190 42 172 48Z', 'turquoise', { shade: 0.08 });
  a.ball(162, 28, 6.5, 6.5, 'yellow', { gloss: false });
  a.solid('M24 236C80 250 246 250 304 230C302 276 268 306 214 310H108C62 306 28 280 24 236Z', 'blue', {
    shade: 0.09,
    inside: () => {
      a.line('M20 246C80 262 246 262 308 240', '#FFFFFF', 13);
      a.line('M34 292C90 306 230 306 288 288', '#1B46B8', 5, 0.4);
    },
  });
  for (const x of [98, 146, 194]) zeroWindow(a, x, 282, 7.5, { rim: 3 });
}

function whale(a: Art) {
  a.dot(186, 236, 178, 40, a.radial([[0, '#C9FFF6', 0.85], [0.7, '#C9FFF6', 0.45], [1, '#C9FFF6', 0]]));
  /* The tail, then the big round body. */
  a.solid('M252 212C294 206 312 168 308 118C314 112 326 112 332 118C338 176 324 236 268 244Z', 'blue', { shade: 0.08 });
  a.solid('M320 128C296 134 268 122 258 94C282 84 308 92 320 110C332 92 354 84 378 90C372 118 346 134 320 128Z', 'blue', { shade: 0.12 });
  a.shine(280, 100, 11, 3.6, 16, 0.45);
  const body = 'M22 176C20 112 78 74 146 76C218 78 270 128 296 200C300 226 286 246 262 248H70C36 246 22 214 22 176Z';
  a.solid(body, 'blue', {
    shade: 0.07,
    inside: () => {
      a.solid('M10 188C50 208 104 212 150 206C190 200 226 214 250 260H10Z', 'snow', { shade: 0.03 });
      for (const [x, y] of [[62, 210], [86, 213], [110, 214], [134, 212], [158, 211]] as const) a.line(`M${x} ${y}Q${x + 5} ${y + 20} ${x + 14} 262`, '#A9B7E2', 3, 0.7);
      for (const [x, y, r] of [[208, 126, 9], [232, 146, 6], [186, 106, 5]] as const) a.dot(x, y, r, r * 0.8, '#93B8FF', 0.55);
    },
  });
  a.solid('M182 196C210 196 238 212 246 238C218 246 188 232 182 196Z', { light: '#93B8FF', base: '#3D74F0', deep: '#1B46B8', shade: '#1E2F86' }, { shade: 0.12 });
  a.eyes(100, 160, 72, 10);
  for (const x of [48, 152]) a.dot(x, 180, 11, 7.5, '#FF9CC5', 0.8);
  a.smile(100, 172, 30);
  a.shine(74, 106, 26, 10, -28, 0.7);
  a.shine(112, 92, 7, 4, -14, 0.6);
  /* A fountain that opens into two drops. */
  a.tube('M136 74C136 50 128 34 104 34', 11, { light: '#FFFFFF', base: '#BDF5F2', deep: '#6BD3DE', shade: '#1BA6BF' });
  a.tube('M144 74C144 46 154 28 180 30', 11, { light: '#FFFFFF', base: '#BDF5F2', deep: '#6BD3DE', shade: '#1BA6BF' });
  a.ball(92, 50, 9, 11, { light: '#FFFFFF', base: '#BDF5F2', deep: '#6BD3DE', shade: '#1BA6BF' });
  a.ball(192, 48, 9, 11, { light: '#FFFFFF', base: '#BDF5F2', deep: '#6BD3DE', shade: '#1BA6BF' });
  a.ball(140, 18, 8, 9, { light: '#FFFFFF', base: '#BDF5F2', deep: '#6BD3DE', shade: '#1BA6BF' });
  /* Foam where the whale meets the sea. */
  a.flat(blob([[2, 240], [26, 228], [48, 238], [76, 228], [104, 238], [134, 230], [162, 240], [192, 230], [222, 239], [250, 229], [278, 236], [304, 226], [330, 238], [316, 254], [280, 262], [220, 266], [150, 268], [80, 266], [24, 258]], 1), '#FFFFFF', 0.97);
}

/** A hot-air balloon with panels. */
function balloon(a: Art) {
  a.line('M94 250L108 298M166 250L152 298M130 256V298', '#8E5A34', 3.4);
  const skin = 'M24 126C24 62 72 20 130 20C188 20 236 62 236 126C236 186 186 218 172 262Q130 276 88 262C74 218 24 186 24 126Z';
  a.solid(skin, 'coral', {
    shade: 0.07,
    inside: () => {
      a.solid('M130 14C86 30 66 80 68 130C70 184 98 224 106 276H154C162 224 190 184 192 130C194 80 174 30 130 14Z', 'yellow', { shade: 0.03 });
      a.solid('M130 14C110 34 100 84 100 132C100 188 116 226 120 276H140C144 226 160 188 160 132C160 84 150 34 130 14Z', 'snow', { shade: 0.04 });
      a.line('M18 150C70 176 190 176 242 150', '#8B5CF6', 15);
      for (let i = 0; i < 7; i++) a.dot(38 + i * 30.6, 160 + Math.sin(((i + 0.5) / 7) * Math.PI) * 9, 4.6, 4.6, '#FFFFFF', 0.95);
    },
  });
  a.solid(ellipse(130, 23, 17, 6.5), 'purple', { shade: 0.16 });
  a.shine(62, 84, 11, 26, 30, 0.75);
  a.shine(50, 126, 5, 9, 12, 0.6);
  a.solid(roundRect(84, 256, 92, 14, 7), 'purple', { shade: 0.12 });
  a.solid('M100 302H160L153 338Q130 350 107 338Z', 'wood', { shade: 0.1, inside: () => a.line('M98 314H162M100 326H160M116 300V346M130 300V350M144 300V346', '#C98A4B', 3, 0.7) });
  a.pill(94, 294, 72, 13, 'bark', { gloss: false });
}

function airship(a: Art) {
  a.solid('M66 92C34 78 22 48 24 24C52 28 84 44 100 70Z', 'coral', { shade: 0.1 });
  a.solid('M66 142C36 154 24 184 26 204C54 200 86 188 102 160Z', 'coral', { shade: 0.14 });
  a.tube('M150 188V214M256 188V214', 6, 'metal', { gloss: false });
  const skin = 'M44 118C62 70 134 40 220 40C308 40 376 78 384 118C376 158 308 196 220 196C134 196 62 166 44 118Z';
  a.solid(skin, 'turquoise', {
    shade: 0.08,
    inside: () => {
      a.solid('M40 118C110 88 330 88 390 118C330 148 110 148 40 118Z', 'snow', { shade: 0.05 });
      a.line('M44 118C110 60 330 60 384 118M44 118C110 176 330 176 384 118', '#0E8F86', 3, 0.35);
      a.solid('M346 40Q370 118 346 200H410V40Z', 'yellow', { shade: 0.05 });
    },
  });
  a.solid(star(214, 118, 21, 10, 5, -90, 0.36), 'yellow', { shade: 0.1 });
  a.solid('M30 112C52 102 84 104 104 118C84 132 52 134 30 124Z', 'coral', { shade: 0.12 });
  a.shine(156, 66, 42, 9, -10, 0.7);
  a.shine(104, 84, 9, 5, -24, 0.6);
  a.solid('M130 208H276Q288 208 284 220C278 238 262 246 240 246H166C142 246 128 236 122 220Q119 208 130 208Z', 'wood', { shade: 0.1 });
  for (const x of [158, 190, 222]) zeroWindow(a, x, 224, 8, { rim: 3.2 });
  a.solid(roundRect(244, 215, 26, 17, 8), 'cream', { shade: 0.08 });
  a.flat(roundRect(247.5, 218.5, 19, 10, 5), '#FFDD72');
  a.ball(112, 226, 8, 8, 'metal');
  a.dot(103, 212, 4.6, 13, '#8593C4', 0.9, -10);
  a.dot(103, 241, 4.6, 13, '#8593C4', 0.9, 10);
}

function seagull(a: Art) {
  const wing: Ramp = { light: '#FFFFFF', base: '#E6EDFC', deep: '#AEBEE8', shade: '#7F8FC8' };
  a.solid('M150 92C160 56 190 24 236 14C240 36 226 72 186 104Z', wing, { shade: 0.1, inside: () => a.flat('M206 0H250V44L214 40Z', '#5A6BB0') });
  a.solid('M60 112C40 108 24 112 14 124C30 134 52 134 70 126Z', wing, { shade: 0.14 });
  a.solid('M50 118C70 88 124 80 166 90C178 74 202 70 216 82C232 96 226 118 206 124C176 146 90 152 50 118Z', 'snow', { shade: 0.11 });
  a.solid('M222 94C236 94 250 100 256 108C244 114 230 114 220 108Z', 'orange', { shade: 0.14 });
  a.solid('M152 104C126 70 82 30 28 30C30 58 68 96 116 114C132 118 146 114 152 104Z', wing, { shade: 0.1, inside: () => a.flat('M10 20H64L46 62L14 60Z', '#5A6BB0') });
  a.line('M58 60C80 84 104 98 128 104', '#AEBEE8', 3.4, 0.7);
  a.dot(203, 92, 5.4, 6.8, '#1E2A5A');
  a.dot(201.4, 89.4, 2, 2.4, '#FFFFFF');
  a.dot(196, 106, 7, 4.6, '#FF6B6B', 0.38);
}

/** A row of Ones with rope rails: planks hang in a gentle arch from post to post. */
function bridge(a: Art) {
  const planks = 14;
  const at = (t: number): Pt => [44 + t * 432, 118 - Math.sin(t * Math.PI) * 26];
  const rope = (up: number, width: number, front: boolean) => {
    const points = Array.from({ length: 9 }, (_, i) => at(i / 8)).map(([x, y], i): Pt => [x, y + up + Math.sin((i / 8) * Math.PI) * 8]);
    a.tube(points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(''), width, front ? DECK : { light: '#E8C79A', base: '#D3A066', deep: '#A97443', shade: '#8E5A34' }, { gloss: false });
  };
  const post = (x: number, y: number, h: number) => {
    a.pill(x - 11, y - h, 22, h + 6, 'bark', { r: 9, gloss: false });
    a.ball(x, y - h, 13, 13, 'yellow');
  };
  for (const t of [0.25, 0.5, 0.75]) { const [x, y] = at(t); a.pill(x - 3, y - 62, 6, 34, 'bark', { gloss: false }); }
  rope(-60, 8, false);
  post(46, 88, 60);
  post(474, 88, 60);
  for (let i = 0; i < planks; i++) {
    const [x, y] = at((i + 0.5) / planks);
    const tilt = Math.cos(((i + 0.5) / planks) * Math.PI) * -7;
    a.group(`translate(${x} ${y}) rotate(${tilt.toFixed(1)})`, () => {
      const plank = roundRect(-14, -36, 28, 72, 13);
      a.group('translate(0 9)', () => a.flat(plank, HULL.shade));
      a.solid(plank, i % 2 ? DECK : { light: '#FFF3D9', base: '#FAD49A', deep: '#D9A05C', shade: '#8E5A34' }, { shade: 0.1 });
      a.dot(0, -25, 2.4, 2.4, '#8E5A34', 0.7);
      a.dot(0, 25, 2.4, 2.4, '#8E5A34', 0.7);
    });
  }
  for (const t of [0.25, 0.5, 0.75]) { const [x, y] = at(t); a.pill(x - 3.5, y + 8, 7, 34, 'bark', { gloss: false }); }
  rope(9, 10, true);
  post(26, 162, 62);
  post(494, 162, 62);
}

function buoy(a: Art) {
  wake(a, 100, 232, 82, 22, 2);
  a.solid(drumPath(100, 214, 66, 14, 62), 'ink', { shade: 0.14, light: [-1, -0.2] });
  a.solid(ellipse(100, 200, 62, 62 * TILT), 'snow', { shade: 0.05 });
  a.dot(104, 204, 52, 17, '#1E2A5A', 0.2);
  a.solid('M54 200C66 160 74 124 78 92Q100 100 122 92C126 124 134 160 146 200Q100 222 54 200Z', 'coral', {
    shade: 0.13,
    light: [-1, -0.15],
    inside: () => a.solid('M40 138Q100 160 160 138V172Q100 194 40 172Z', 'snow', { shade: 0.12, light: [-1, 0] }),
  });
  a.shine(80, 122, 4, 17, 10, 0.75);
  a.solid(drumPath(100, 92, 26, 9), 'metal', { shade: 0.16 });
  a.flat(ellipse(100, 83, 26, 26 * TILT), '#E3EAFB');
  a.line('M82 82V54M118 82V54', '#8593C4', 5);
  glow(a, 100, 60, 52, '#FFE08A', 0.95);
  a.ball(100, 62, 18, 21, 'yellow');
  a.solid('M76 48C78 30 90 22 100 22C110 22 122 30 124 48Q100 56 76 48Z', 'coral', { shade: 0.12 });
  a.ball(100, 19, 5.5, 5.5, 'yellow', { gloss: false });
}

/** A cloud is a heap of Zeros with one shared body. */
function heap(a: Art, puffs: [number, number, number][], bottom: number) {
  const paint: Ramp = { light: '#FFFFFF', base: '#F6FAFF', deep: '#CBDAFA', shade: '#A9B7E2' };
  const [first, last] = [puffs[0], puffs[puffs.length - 1]];
  const [left, right] = [first[0], last[0]];
  /* The flat underside turns the same way round as the circles, so that all of them melt into one shape. */
  const top = puffs.reduce((one, two) => (two[1] < one[1] ? two : one));
  const under = `M${left} ${first[1]}V${bottom}H${right}V${last[1]}L${top[0]} ${top[1]}Z`;
  a.solid(puffs.map(([x, y, r]) => ellipse(x, y, r, r)).join('') + under, paint, { shade: 0.06, light: [-0.6, -1.2] });
  for (const [x, y, r] of puffs) if (r > 26) a.line(`M${x - r * 0.66} ${y - r * 0.24}A${r * 0.74} ${r * 0.74} 0 0 1 ${x + r * 0.06} ${y - r * 0.73}`, '#FFFFFF', r * 0.1, 0.9);
}

function wave(a: Art) {
  a.group('translate(0 6)', () => {
    const crest = 'M8 96C52 92 74 68 92 46C116 16 164 6 188 34C208 60 194 90 168 88C184 78 178 56 158 58C136 62 140 92 170 98C198 102 224 98 244 92C212 118 46 122 8 96Z';
    a.solid(crest, { light: '#D9FFFA', base: '#5FDCDF', deep: '#1FA5C6', shade: '#0B6F92' }, { shade: 0.08 });
    a.line('M60 92C88 82 104 54 126 38', '#FFFFFF', 5, 0.55);
    a.line('M88 100C104 92 112 78 122 64', '#FFFFFF', 4, 0.45);
    const foam = [[94, 44, 7], [106, 33, 11], [122, 22, 15], [143, 16, 17], [165, 19, 17], [183, 32, 16], [193, 50, 14], [193, 67, 11], [186, 81, 8]] as const;
    a.solid(foam.map(([x, y, r]) => ellipse(x, y, r, r)).join(''), 'snow', { shade: 0.06, light: [-0.8, -1] });
    for (const [x, y, r] of [[212, 22, 5], [224, 44, 3.6], [200, 8, 3.4]] as const) a.dot(x, y, r, r, '#FFFFFF', 0.9);
  });
}

function compass(a: Art) {
  a.ball(150, 154, 128, 128, 'yellow', { gloss: false, shade: 0.05 });
  a.ring(150, 154, 132, 132, 26, 'yellow');
  a.ball(150, 154, 106, 106, 'cream', { gloss: false, shade: 0.045, light: [1, 1.15] });
  for (let i = 0; i < 12; i++) if (i % 3) a.group(`rotate(${i * 30} 150 154)`, () => a.pill(147, 58, 6, 14, 'metal', { gloss: false }));
  const point = (angle: number, length: number, half: number, paint: Paint) => {
    const p = rampFor(paint);
    a.group(`rotate(${angle} 150 154)`, () => {
      a.flat(`M150 ${154 - length}L${150 + half} ${154 - half}L150 154Z`, p.deep);
      a.flat(`M150 ${154 - length}L${150 - half} ${154 - half}L150 154Z`, mix(p.base, p.light, 0.25));
    });
  };
  for (const angle of [45, 135, 225, 315]) point(angle, 62, 15, 'yellow');
  for (const angle of [90, 180, 270]) point(angle, 90, 21, 'blue');
  point(0, 96, 23, 'coral');
  a.ball(150, 154, 15, 15, 'yellow');
  a.solid(roundRect(137, 10, 26, 22, 9), 'yellow', { shade: 0.12 });
  a.ring(150, 16, 18, 13, 7, 'yellow');
  a.flat('M66 112C80 78 112 58 146 56C118 72 92 98 82 136C76 132 68 124 66 112Z', '#FFFFFF', 0.5);
}

function treasure(a: Art) {
  wake(a, 160, 236, 140, 34, 4);
  const sand = blob([[34, 232], [66, 212], [116, 200], [170, 197], [226, 203], [270, 216], [288, 234], [252, 254], [196, 264], [130, 264], [70, 254]], 0.95);
  a.solid(sand, 'sand', { shade: 0.07, light: [-0.6, -1.1] });
  a.dot(170, 232, 104, 20, a.radial([[0, '#8E5A34', 0.45], [0.7, '#8E5A34', 0.3], [1, '#8E5A34', 0]]));
  a.dot(160, 112, 146, 108, a.radial([[0, '#FFF1B0', 0.95], [0.5, '#FFE08A', 0.45], [1, '#FFE08A', 0]]));
  const fr = frame(50, 218, 10);
  a.group(fr.transform, () => {
    /* The open lid stands behind the gold. */
    a.group(`translate(${fr.back(86).join(' ')})`, () => {
      const lid = 'M-4 -80V-92C-4 -150 40 -176 104 -176C168 -176 212 -150 212 -92V-80Z';
      a.solid(lid, HULL, { shade: 0.05 });
      a.flat('M14 -76V-92C16 -136 50 -158 104 -158C158 -158 192 -136 194 -92V-76Z', '#57312B', 0.75);
      a.line('M-1 -82V-94C0 -146 42 -172 104 -172C166 -172 208 -146 209 -94V-82', '#FBBF24', 11);
    });
    const box = roundRect(0, -84, 208, 84, 12);
    thickness(a, box, fr.back(86), HULL);
    a.flat('M10 -84L28 -108H212L198 -84Z', '#57312B');
    const coins: [number, number, number][] = [[62, -112, 21], [104, -124, 23], [150, -114, 22], [40, -98, 21], [184, -100, 20], [82, -104, 23], [126, -106, 24], [166, -96, 21], [60, -90, 21], [104, -88, 23], [146, -86, 21], [28, -84, 17], [184, -82, 17]];
    coins.forEach(([x, y, r], i) => {
      a.ball(x, y, r, r * 0.92, 'yellow', { gloss: false, shade: 0.13 });
      a.line(ellipse(x, y, r * 0.72, r * 0.66), '#F08C1A', 2.4, 0.7);
      if (i % 2) a.pill(x - r * 0.12, y - r * 0.36, r * 0.24, r * 0.72, 'orange', { gloss: false });
      else a.line(ellipse(x, y, r * 0.24, r * 0.32), '#E66A1F', r * 0.2);
      a.shine(x - r * 0.42, y - r * 0.46, r * 0.2, r * 0.1, -36, 0.9);
    });
    a.solid('M42 -132L56 -148H82L96 -132L69 -106Z', 'turquoise', { shade: 0.1 });
    a.flat('M56 -148L64 -132H42ZM82 -148L74 -132H96Z', '#C9FFF6', 0.65);
    a.ball(176, -120, 12, 12, 'coral');
    /* The front closes the box. */
    a.solid(box, HULL, { shade: 0.05, inside: () => a.line('M0 -56H208M0 -28H208', HULL.deep, 3.4, 0.7) });
    for (const x of [18, 172]) a.solid(roundRect(x, -86, 20, 88, 5), 'yellow', { shade: 0.1 });
    a.solid(roundRect(-3, -90, 214, 16, 7), 'yellow', { shade: 0.1 });
    a.solid(roundRect(84, -86, 42, 46, 13), 'yellow', { shade: 0.1 });
    a.dot(105, -68, 6.4, 6.4, '#57312B');
    a.flat(roundRect(102, -67, 6, 15, 3), '#57312B');
  });
  for (const [x, y, r] of [[40, 60, 11], [286, 84, 9], [234, 26, 8], [92, 20, 6]] as const) a.flat(star(x, y, r * 1.6, r * 0.5, 4, -90, 0.12), '#FFFFFF', 0.95);
}

function fishJump(a: Art) {
  const water: Ramp = { light: '#FFFFFF', base: '#B4F3F2', deep: '#5FCFE0', shade: '#1BA6BF' };
  /* A jet of water with a round drop at its end. `side` says which way it leans; the light stays upper left. */
  const jet = (x: number, y: number, s: number, side: 1 | -1) => {
    const p = (u: number, v: number) => `${(x + u * s * side).toFixed(1)} ${(y + v * s).toFixed(1)}`;
    a.solid(`M${p(-18, 8)}C${p(-16, -26)} ${p(0, -62)} ${p(28, -74)}C${p(44, -80)} ${p(56, -64)} ${p(46, -52)}C${p(32, -38)} ${p(18, -22)} ${p(18, 8)}Z`, water, { shade: 0.1 });
  };
  wake(a, 125, 246, 104, 25, 7);
  jet(78, 246, 1, -1);
  jet(176, 246, 1, 1);
  a.group('translate(128 112) rotate(-46) scale(1.14)', () => {
    a.solid('M-54 24C-70 20 -88 2 -112 4C-120 22 -110 40 -94 46C-99 62 -95 80 -80 90C-63 80 -56 58 -48 42Z', 'orange', { shade: 0.1 });
    a.line('M-72 32C-84 28 -94 20 -103 13M-66 44C-73 54 -77 66 -80 78', '#E66A1F', 3.6, 0.5);
    a.solid('M-30 -30C-28 -62 4 -80 38 -74C34 -62 38 -52 48 -42Z', 'yellow', { shade: 0.12 });
    a.line('M-8 -44C-6 -54 0 -62 8 -67M14 -48C15 -56 18 -62 24 -68', '#F08A12', 3.2, 0.45);
    a.solid('M-71 23C-58 6 -40 -46 26 -48C66 -49 92 -26 92 0C92 26 68 48 32 48C-2 48 -36 46 -57 41C-66 39 -74 30 -71 23Z', 'orange', {
      shade: 0.08,
      inside: () => {
        a.flat('M-74 48C-36 36 10 12 100 15V72H-74Z', '#FFF3DC', 0.95);
        for (const [x, y] of [[-34, 4], [-14, -18], [-10, 6], [10, -30], [12, -7]] as const) a.line(`M${x} ${y - 9}q10 9 0 18`, '#E66A1F', 4, 0.55);
      },
    });
    a.solid('M32 10C14 4 -10 14 -18 37C2 45 27 37 35 22Z', 'yellow', { shade: 0.14 });
    a.dot(58, -12, 11.5, 14, '#1E2A5A');
    a.dot(55, -18, 4.4, 5, '#FFFFFF');
    a.dot(62, -5, 2, 2.4, '#FFFFFF', 0.7);
    a.dot(47, 11, 9.5, 6.6, '#FF6B6B', 0.5);
    a.line('M70 15Q80 17 85 8', '#1E2A5A', 5);
    a.shine(12, -36, 20, 6, -8, 0.75);
  });
  jet(104, 256, 0.62, -1);
  jet(160, 256, 0.62, 1);
  a.flat(blob([[38, 248], [58, 237], [80, 246], [102, 237], [125, 247], [148, 237], [170, 246], [192, 238], [212, 249], [176, 262], [125, 267], [74, 262]], 1), '#FFFFFF', 1);
  for (const [x, y, r] of [[24, 160, 7.5], [226, 152, 8.5], [10, 206, 4.5], [238, 200, 5], [204, 122, 4.5], [58, 128, 4.5]] as const) a.ball(x, y, r, r * 1.14, water, { gloss: r > 6 });
}

function sun(a: Art) {
  a.dot(160, 160, 158, 158, a.radial([[0, '#FFF6C9', 1], [0.55, '#FFE9A0', 0.6], [1, '#FFE08A', 0]]));
  for (let i = 0; i < 12; i++) {
    const [dx, dy] = [Math.sin((i * Math.PI) / 6), -Math.cos((i * Math.PI) / 6)];
    if (i % 2) a.ball(160 + dx * 122, 160 + dy * 122, 10, 10, 'orange', { gloss: false });
    else a.tube(`M${(160 + dx * 109).toFixed(1)} ${(160 + dy * 109).toFixed(1)}L${(160 + dx * 130).toFixed(1)} ${(160 + dy * 130).toFixed(1)}`, 20, 'orange');
  }
  a.ball(160, 160, 86, 86, 'yellow', { gloss: false, shade: 0.06 });
  a.eyes(160, 156, 68, 9);
  a.cheeks(160, 178, 104, 12, 0.45);
  a.smile(160, 172, 36);
  a.shine(118, 112, 22, 10, -38, 0.75);
  a.shine(98, 138, 6, 4, -52, 0.6);
}

const PROPS = {
  boat: [328, 236, boat],
  sailboat: [328, 350, sailboat],
  whale: [384, 298, whale],
  balloon: [260, 354, balloon],
  airship: [400, 256, airship],
  seagull: [264, 156, seagull],
  bridge: [520, 184, bridge],
  buoy: [200, 276, buoy],
  'cloud-a': [360, 186, (a) => heap(a, [[70, 118, 54], [140, 78, 66], [226, 88, 60], [294, 124, 48]], 172)],
  'cloud-b': [300, 200, (a) => heap(a, [[64, 136, 48], [122, 92, 58], [186, 74, 62], [232, 122, 62]], 184)],
  'cloud-c': [260, 116, (a) => heap(a, [[48, 74, 34], [100, 54, 42], [158, 58, 40], [212, 78, 30]], 108)],
  wave: [252, 130, wave],
  compass: [300, 294, compass],
  treasure: [320, 298, treasure],
  'fish-jump': [250, 296, fishJump],
  sun: [320, 320, sun],
} satisfies Record<string, [number, number, (a: Art) => void]>;

export type MapPropName = keyof typeof PROPS;
export const MAP_PROPS = Object.keys(PROPS) as MapPropName[];

const drawn = new Map<MapPropName, string>();

/** One thing between the islands. The picture is cropped to its content; keep its proportions. */
export function mapPropSvg(name: MapPropName): string {
  let svg = drawn.get(name);
  if (!svg) {
    const [width, height, content] = PROPS[name];
    svg = draw(`map-${name}`, content, width, height);
    drawn.set(name, svg);
  }
  return svg;
}

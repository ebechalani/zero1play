/**
 * The shapes icons are built from: the Zero (`circle`, `ring`), the One (`bar`,
 * `line`, `pen`) and rounded plates (`box`, `poly`). Everything is on a 48 grid.
 *
 * A shape is a list of closed outlines that all run clockwise. Outlines that
 * overlap simply melt together, and `cut` turns a shape into a hole. That is why
 * a finished icon needs no masks, no strokes and no ids: just two paths.
 *
 * Angles are in degrees. 0 points right, 90 points down, -90 points up.
 */

export type Point = readonly [x: number, y: number];
/** `[x, y]` is a straight line to a point, `[x1, y1, x2, y2, x, y]` a curve. */
type Step = number[];
interface Outline {
  from: Point;
  steps: Step[];
}
export type Shape = Outline[];

const rad = (degrees: number) => (degrees * Math.PI) / 180;
const deg = (radians: number) => (radians * 180) / Math.PI;

/** The point at a distance and direction from another one. */
export const polar = (cx: number, cy: number, r: number, angle: number): Point => [cx + Math.cos(rad(angle)) * r, cy + Math.sin(rad(angle)) * r];

/* ---------- Zeros ---------- */

export function circle(cx: number, cy: number, r: number, ry = r): Shape {
  return [{ from: [cx - r, cy], steps: sweep(cx, cy, r, ry, 180, 540) }];
}

/** A hollow Zero. `r` is the outer radius. */
export function ring(cx: number, cy: number, r: number, width: number, ry = r): Shape {
  return [...circle(cx, cy, r, ry), ...cut(circle(cx, cy, r - width, ry - width))];
}

/** Part of a ring with round ends. `r` runs through the middle of the band. */
export function arc(cx: number, cy: number, r: number, from: number, to: number, width: number): Shape {
  const [x, y] = polar(cx, cy, r, from);
  const way = Math.sign(to - from);
  return pen(x, y, from + 90 * way, [[r, to - from]], width);
}

/* ---------- Ones ---------- */

/** A capsule from point to point. With a second width it becomes a drop or a cone. */
export function bar(x1: number, y1: number, x2: number, y2: number, width: number, width2 = width): Shape {
  const [r1, r2] = [width / 2, width2 / 2];
  const length = Math.hypot(x2 - x1, y2 - y1);
  if (length <= Math.abs(r1 - r2)) return r1 > r2 ? circle(x1, y1, r1) : circle(x2, y2, r2);
  const angle = deg(Math.atan2(y2 - y1, x2 - x1));
  const side = deg(Math.acos((r1 - r2) / length));
  return chain([[x1, y1, r1, angle + side, angle + 360 - side], [x2, y2, r2, angle - side, angle + side]]);
}

/** Ones joined end to end. Corners are round outside and softened by `inner` inside. */
export function line(points: Point[], width: number, inner = 1): Shape {
  const half = width / 2;
  const last = points.length - 1;
  const heading = points.slice(0, last).map(([x, y], i) => deg(Math.atan2(points[i + 1][1] - y, points[i + 1][0] - x)));
  const [first, end] = [points[0], points[last]];
  const steps: Step[] = [...sweep(first[0], first[1], half, half, heading[0] + 90, heading[0] + 270)];
  const corner = (i: number, side: number) => {
    const [x, y] = points[i];
    const bend = ((heading[i] - heading[i - 1] + 540) % 360) - 180;
    const [a, b] = [heading[i - 1] + side, heading[i - 1] + bend + side];
    const [from, to] = side < 0 ? [a, b] : [b, a];
    if (bend * side <= 0) {
      // Outer side of the bend.
      steps.push([...polar(x, y, half, from)], ...sweep(x, y, half, half, from, to));
    } else {
      const [cx, cy] = polar(x, y, (half + inner) / Math.cos(rad(bend / 2)), (a + b) / 2);
      steps.push([...polar(cx, cy, inner, from + 180)], ...sweep(cx, cy, inner, inner, from + 180, to + 180));
    }
  };
  for (let i = 1; i < last; i++) corner(i, -90);
  steps.push([...polar(end[0], end[1], half, heading[last - 1] - 90)], ...sweep(end[0], end[1], half, half, heading[last - 1] - 90, heading[last - 1] + 90));
  for (let i = last - 1; i > 0; i--) corner(i, 90);
  return [{ from: polar(first[0], first[1], half, heading[0] + 90), steps }];
}

/**
 * A One that bends. Starts at a point, facing `heading`, and follows the moves:
 * a number goes straight ahead, `[radius, degrees]` turns (positive is clockwise).
 */
export function pen(x: number, y: number, heading: number, moves: (number | [radius: number, degrees: number])[], width: number): Shape {
  const half = width / 2;
  const left: Outline = { from: polar(x, y, half, heading - 90), steps: [] };
  const right: Outline = { from: polar(x, y, half, heading + 90), steps: [] };
  const [startX, startY, startHeading] = [x, y, heading];
  for (const move of moves) {
    if (typeof move === 'number') {
      [x, y] = polar(x, y, move, heading);
      left.steps.push([...polar(x, y, half, heading - 90)]);
      right.steps.push([...polar(x, y, half, heading + 90)]);
    } else {
      const [r, turnBy] = move;
      const way = Math.sign(turnBy);
      const [cx, cy] = polar(x, y, r, heading + 90 * way);
      const start = heading - 90 * way;
      left.steps.push(...sweep(cx, cy, r + half * way, r + half * way, start, start + turnBy));
      right.steps.push(...sweep(cx, cy, r - half * way, r - half * way, start, start + turnBy));
      heading += turnBy;
      [x, y] = polar(cx, cy, r, start + turnBy);
    }
  }
  const back = reversed(right);
  return [
    {
      from: right.from,
      steps: [
        ...sweep(startX, startY, half, half, startHeading + 90, startHeading + 270),
        ...left.steps,
        ...sweep(x, y, half, half, heading - 90, heading + 90),
        ...back.steps,
      ],
    },
  ];
}

/* ---------- plates ---------- */

/** A rounded plate. Corners: one radius, or top left, top right, bottom right, bottom left. */
export function box(x: number, y: number, w: number, h: number, r: number | [number, number, number, number]): Shape {
  const [tl, tr, br, bl] = (typeof r === 'number' ? [r, r, r, r] : r).map((c) => Math.min(c, w / 2, h / 2));
  return [
    {
      from: [x, y + tl],
      steps: [
        ...sweep(x + tl, y + tl, tl, tl, 180, 270),
        [x + w - tr, y],
        ...sweep(x + w - tr, y + tr, tr, tr, 270, 360),
        [x + w, y + h - br],
        ...sweep(x + w - br, y + h - br, br, br, 0, 90),
        [x + bl, y + h],
        ...sweep(x + bl, y + h - bl, bl, bl, 90, 180),
      ],
    },
  ];
}

/** Any polygon with round corners. `r` is one radius for all corners, or one for each. */
export function poly(points: Point[], r: number | number[]): Shape {
  const count = points.length;
  const corners = points.map((point, i) => {
    const before = points[(i - 1 + count) % count];
    const after = points[(i + 1) % count];
    const [inX, inY] = unit(before, point);
    const [outX, outY] = unit(point, after);
    const bend = Math.abs(Math.atan2(inX * outY - inY * outX, inX * outX + inY * outY));
    const room = Math.min(Math.hypot(point[0] - before[0], point[1] - before[1]), Math.hypot(after[0] - point[0], after[1] - point[1])) / 2;
    const wanted = (typeof r === 'number' ? r : r[i]) * Math.tan(bend / 2);
    // Two corners share every side, so none may use more than half of it.
    const reach = Math.min(wanted, room);
    const radius = bend < 1e-6 ? 0 : reach / Math.tan(bend / 2);
    const handle = (4 / 3) * Math.tan(bend / 4) * radius;
    const start: Point = [point[0] - inX * reach, point[1] - inY * reach];
    const end: Point = [point[0] + outX * reach, point[1] + outY * reach];
    return { start, end, curve: [start[0] + inX * handle, start[1] + inY * handle, end[0] - outX * handle, end[1] - outY * handle, ...end] };
  });
  const steps = corners.flatMap((corner, i) => [...(i === 0 ? [] : [[...corner.start]]), corner.curve]);
  return clockwise([{ from: corners[0].start, steps }]);
}

/** Moves every side of a polygon inwards, to draw a frame of even thickness. */
export function inset(points: Point[], by: number): Point[] {
  const count = points.length;
  const sign = Math.sign(points.reduce((sum, [x, y], i) => sum + x * points[(i + 1) % count][1] - points[(i + 1) % count][0] * y, 0));
  return points.map((point, i) => {
    const [ax, ay] = unit(points[(i - 1 + count) % count], point);
    const [bx, by2] = unit(point, points[(i + 1) % count]);
    const share = by * sign / (1 + ax * bx + ay * by2);
    return [point[0] - (ay + by2) * share, point[1] + (ax + bx) * share];
  });
}

/** An outline that runs along parts of circles, `[cx, cy, r, from, to]`, joined by straight lines. */
export function chain(arcs: [cx: number, cy: number, r: number, from: number, to: number][]): Shape {
  const [cx, cy, r, from] = arcs[0];
  const steps = arcs.flatMap(([x, y, radius, start, end], i) => [...(i === 0 ? [] : [[...polar(x, y, radius, start)]]), ...sweep(x, y, radius, radius, start, end)]);
  return [{ from: polar(cx, cy, r, from), steps }];
}

/** An outline written as SVG path data, for the few shapes that need drawing by hand. */
export function path(d: string): Shape {
  const shape: Shape = [];
  let outline: Outline | undefined;
  let [x, y] = [0, 0];
  for (const [, command, rest] of d.matchAll(/([MLHVCQAZ])([^MLHVCQAZ]*)/gi)) {
    const v = (rest.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
    const kind = command.toUpperCase();
    const relative = command !== kind;
    if (kind === 'Z') {
      if (outline) [x, y] = outline.from;
      continue;
    }
    const size = { M: 2, L: 2, H: 1, V: 1, C: 6, Q: 4, A: 7 }[kind] ?? 2;
    for (let i = 0; i + size <= v.length; i += size) {
      const [ox, oy] = relative ? [x, y] : [0, 0];
      const p = v.slice(i, i + size);
      if (kind === 'M' && i === 0) {
        [x, y] = [p[0] + ox, p[1] + oy];
        outline = { from: [x, y], steps: [] };
        shape.push(outline);
        continue;
      }
      const steps = outline?.steps ?? [];
      if (kind === 'H') steps.push([p[0] + ox, y]);
      else if (kind === 'V') steps.push([x, p[0] + oy]);
      else if (kind === 'M' || kind === 'L') steps.push([p[0] + ox, p[1] + oy]);
      else if (kind === 'C') steps.push(p.map((value, j) => value + (j % 2 ? oy : ox)));
      else if (kind === 'Q') {
        const [qx, qy, ex, ey] = p.map((value, j) => value + (j % 2 ? oy : ox));
        steps.push([x + ((qx - x) * 2) / 3, y + ((qy - y) * 2) / 3, ex + ((qx - ex) * 2) / 3, ey + ((qy - ey) * 2) / 3, ex, ey]);
      } else steps.push(...svgArc(x, y, p[0], p[1], p[2], p[3], p[4], p[5] + ox, p[6] + oy));
      [x, y] = steps[steps.length - 1].slice(-2);
    }
  }
  return clockwise(shape);
}

/* ---------- changing shapes ---------- */

/** Turns shapes into holes. A hole must lie inside a single layer of the shape around it. */
export const cut = (...shapes: Shape[]): Shape => shapes.flat().map(reversed);

export const move = (shape: Shape, dx: number, dy: number) => mapped(shape, ([x, y]) => [x + dx, y + dy]);

export const scale = (shape: Shape, k: number, cx = 24, cy = 24) => mapped(shape, ([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]);

export function turn(shape: Shape, angle: number, cx = 24, cy = 24): Shape {
  const [cos, sin] = [Math.cos(rad(angle)), Math.sin(rad(angle))];
  return mapped(shape, ([x, y]) => [cx + (x - cx) * cos - (y - cy) * sin, cy + (x - cx) * sin + (y - cy) * cos]);
}

/** Mirrors left and right. */
export const flip = (shape: Shape, axis = 24): Shape => mapped(shape, ([x, y]) => [axis * 2 - x, y]).map(reversed);

/** The same shape several times around a point. */
export function around(shape: Shape, count: number, cx = 24, cy = 24): Shape {
  return Array.from({ length: count }, (_, i) => turn(shape, (360 / count) * i, cx, cy)).flat();
}

/* ---------- output ---------- */

/** Two decimals are plenty. Joining whole numbers is several times faster than printing a fraction. */
function n(value: number): string {
  const all = Math.abs(Math.round(value * 100));
  const [whole, rest] = [Math.trunc(all / 100), all % 100];
  const text = rest === 0 ? `${whole}` : rest % 10 === 0 ? `${whole}.${rest / 10}` : `${whole}.${rest < 10 ? '0' : ''}${rest}`;
  return value < 0 && all > 0 ? `-${text}` : text;
}

export function toPath(shape: Shape): string {
  let d = '';
  for (const { from, steps } of shape) {
    d += `M${n(from[0])} ${n(from[1])}`;
    for (const step of steps) {
      d += step.length === 2 ? 'L' : 'C';
      for (let i = 0; i < step.length; i++) d += (i > 0 ? ' ' : '') + n(step[i]);
    }
    d += 'Z';
  }
  return d;
}

/* ---------- arithmetic ---------- */

function unit(from: Point, to: Point): Point {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
  return [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
}

/** Curves along an ellipse from one angle to another. */
function sweep(cx: number, cy: number, rx: number, ry: number, from: number, to: number): Step[] {
  if (rx <= 0 || ry <= 0 || from === to) return [];
  const parts = Math.max(1, Math.ceil(Math.abs(to - from) / 90 - 1e-6));
  const by = rad(to - from) / parts;
  const k = (4 / 3) * Math.tan(by / 4);
  return Array.from({ length: parts }, (_, i) => {
    const a = rad(from) + by * i;
    const [ax, ay, bx, by2] = [Math.cos(a), Math.sin(a), Math.cos(a + by), Math.sin(a + by)];
    return [cx + rx * (ax - k * ay), cy + ry * (ay + k * ax), cx + rx * (bx + k * by2), cy + ry * (by2 - k * bx), cx + rx * bx, cy + ry * by2];
  });
}

/** The arc command of SVG as curves. */
function svgArc(x1: number, y1: number, rx: number, ry: number, tilt: number, large: number, clock: number, x2: number, y2: number): Step[] {
  const [cos, sin] = [Math.cos(rad(tilt)), Math.sin(rad(tilt))];
  const [hx, hy] = [(x1 - x2) / 2, (y1 - y2) / 2];
  const [px, py] = [cos * hx + sin * hy, cos * hy - sin * hx];
  const grow = Math.max(1, Math.sqrt((px / rx) ** 2 + (py / ry) ** 2));
  rx *= grow;
  ry *= grow;
  const rest = Math.max(0, (rx * ry) ** 2 - (rx * py) ** 2 - (ry * px) ** 2) / ((rx * py) ** 2 + (ry * px) ** 2);
  const k = (large === clock ? -1 : 1) * Math.sqrt(rest);
  const [qx, qy] = [(k * rx * py) / ry, (-k * ry * px) / rx];
  const from = deg(Math.atan2((py - qy) / ry, (px - qx) / rx));
  let to = deg(Math.atan2((-py - qy) / ry, (-px - qx) / rx));
  if (clock && to < from) to += 360;
  if (!clock && to > from) to -= 360;
  const [mx, my] = [(x1 + x2) / 2, (y1 + y2) / 2];
  return sweep(qx, qy, rx, ry, from, to).map((step) =>
    step.map((_, i) => (i % 2 === 0 ? mx + step[i] * cos - step[i + 1] * sin : my + step[i - 1] * sin + step[i] * cos)),
  );
}

function mapped(shape: Shape, change: (point: Point) => Point): Shape {
  return shape.map(({ from, steps }) => ({
    from: change(from),
    steps: steps.map((step) => {
      const moved: number[] = [];
      for (let i = 0; i < step.length; i += 2) moved.push(...change([step[i], step[i + 1]]));
      return moved;
    }),
  }));
}

function reversed({ from, steps }: Outline): Outline {
  const ends: Point[] = [from, ...steps.map((step): Point => [step[step.length - 2], step[step.length - 1]])];
  return {
    from: ends[ends.length - 1],
    steps: steps
      .map((step, i) => (step.length === 2 ? [...ends[i]] : [step[2], step[3], step[0], step[1], ...ends[i]]))
      .reverse(),
  };
}

function clockwise(shape: Shape): Shape {
  return shape.map((outline) => {
    const points = [...outline.from, ...outline.steps.flat()];
    let area = 0;
    for (let i = 0; i < points.length; i += 2) {
      const j = (i + 2) % points.length;
      area += points[i] * points[j + 1] - points[j] * points[i + 1];
    }
    return area < 0 ? reversed(outline) : outline;
  });
}

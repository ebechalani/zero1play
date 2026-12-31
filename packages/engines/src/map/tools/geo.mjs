// Geometry for `make-outlines.mjs`: reads TopoJSON, cuts and joins lands, and simplifies borders without
// tearing neighbours apart. A border that two lands share is one line ("arc") for both of them.
import { readFileSync } from 'node:fs';

/** Lands with their polygons in degrees. The first ring of a polygon is its coast, the others are holes. */
export function readTopology(file, name) {
  const { arcs, objects, transform: { scale, translate } } = JSON.parse(readFileSync(file, 'utf8'));
  const lines = arcs.map((arc) => {
    let [x, y] = [0, 0];
    return arc.map(([dx, dy]) => [(x += dx) * scale[0] + translate[0], (y += dy) * scale[1] + translate[1]]);
  });
  const ring = (indices) => indices.flatMap((index, i) => {
    const line = index < 0 ? lines[~index].toReversed() : lines[index];
    return i === 0 ? line : line.slice(1);
  });
  return objects[name].geometries.map(({ id, type, properties, arcs: shape = [] }) => ({ id, name: properties.name, polygons: (type === 'Polygon' ? [shape] : shape).map((polygon) => polygon.map(ring)) }));
}

export const boxOf = (ring) => ring.reduce(([a, b, c, d], [x, y]) => [Math.min(a, x), Math.min(b, y), Math.max(c, x), Math.max(d, y)], [Infinity, Infinity, -Infinity, -Infinity]);
export const areaOf = (ring) => Math.abs(ring.reduce((sum, [x, y], i) => sum + x * ring[(i + 1) % ring.length][1] - y * ring[(i + 1) % ring.length][0], 0)) / 2;

/** Cuts a ring in two along a line. The ends of the line move to the nearest corners of the ring. */
export function cut(ring, line) {
  const open = ring.slice(0, -1);
  const nearest = ([x, y]) => open.reduce((best, [a, b], i) => (Math.hypot(a - x, b - y) < Math.hypot(open[best][0] - x, open[best][1] - y) ? i : best), 0);
  const [from, to] = [nearest(line[0]), nearest(line.at(-1))];
  const along = (start, end) => {
    const part = [];
    for (let i = start; ; i = (i + 1) % open.length) {
      part.push(open[i]);
      if (i === end) return part;
    }
  };
  const between = line.slice(1, -1);
  const one = [...along(from, to), ...between.toReversed(), open[from]];
  const other = [...along(to, from), ...between, open[to]];
  return [one, other];
}

const keyOf = ([x, y]) => `${x.toFixed(4)},${y.toFixed(4)}`;

/** `groups`: name and rings of each land. Returns the lines and, for every group, its rings as numbers of lines (~i runs backwards). */
export function topologyOf(groups) {
  const around = new Map();
  const corners = new Set();
  const rings = groups.flatMap(({ rings }, group) => rings.map((ring) => ({ group, points: ring.slice(0, -1) })));
  for (const { points } of rings) {
    points.forEach((point, i) => {
      const beside = [keyOf(points.at(i - 1)), keyOf(points[(i + 1) % points.length])].toSorted().join(' ');
      const key = keyOf(point);
      if (!around.has(key)) around.set(key, beside);
      else if (around.get(key) !== beside) corners.add(key);
    });
  }
  const lines = [];
  const known = new Map();
  const numberOf = (line) => {
    const [ahead, back] = [line.map(keyOf).join(' '), line.map(keyOf).toReversed().join(' ')];
    if (known.has(ahead)) return known.get(ahead);
    if (known.has(back)) return ~known.get(back);
    known.set(ahead, lines.push(line) - 1);
    return lines.length - 1;
  };
  const used = groups.map(() => new Map());
  for (const { group, points } of rings) {
    // A ring without corners begins at its smallest key, so that a hole and the land in it are the same line.
    const keys = points.map(keyOf);
    const first = keys.findIndex((key) => corners.has(key));
    const start = first >= 0 ? first : keys.indexOf(keys.toSorted()[0]);
    const turned = [...points.slice(start), ...points.slice(0, start), points[start]];
    let line = [turned[0]];
    for (const point of turned.slice(1)) {
      line.push(point);
      if (!corners.has(keyOf(point)) && point !== turned.at(-1)) continue;
      const index = numberOf(line);
      const id = index < 0 ? ~index : index;
      // A border between two parts of the same land disappears.
      if (used[group].has(id)) used[group].delete(id);
      else used[group].set(id, index);
      line = [point];
    }
  }
  return { lines, shapes: used.map((parts) => join([...parts.values()], lines)) };
}

/** Puts lines together that follow each other. */
function join(indices, lines) {
  const ends = (index) => (index < 0 ? [lines[~index].at(-1), lines[~index][0]] : [lines[index][0], lines[index].at(-1)]).map(keyOf);
  const left = new Set(indices);
  const rings = [];
  while (left.size > 0) {
    const [first] = left;
    left.delete(first);
    const ring = [first];
    const [start] = ends(first);
    let [, end] = ends(first);
    while (end !== start) {
      let next = [...left].find((index) => ends(index)[0] === end);
      const turned = next === undefined ? [...left].find((index) => ends(index)[1] === end) : undefined;
      if (next === undefined && turned === undefined) break;
      left.delete(next ?? turned);
      next ??= ~turned;
      ring.push(next);
      end = ends(next)[1];
    }
    rings.push(ring);
  }
  return rings;
}

/** Leaves out corners that make the smallest difference (Visvalingam). `least` is an area; `weigh` makes corners more or less important. */
export function simplify(line, least, weigh = () => 1) {
  const points = [...line];
  const isClosed = keyOf(points[0]) === keyOf(points.at(-1));
  const smallest = isClosed ? 5 : 2;
  const size = (i) => {
    const [[ax, ay], [bx, by], [cx, cy]] = [points[i - 1], points[i], points[i + 1]];
    return (Math.abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) / 2) * weigh(points[i]);
  };
  const sizes = points.map((_, i) => (i === 0 || i === points.length - 1 ? Infinity : size(i)));
  while (points.length > smallest) {
    let next = 1;
    for (let i = 2; i < points.length - 1; i++) if (sizes[i] < sizes[next]) next = i;
    if (sizes[next] >= least) break;
    points.splice(next, 1);
    sizes.splice(next, 1);
    for (const i of [next - 1, next]) if (i > 0 && i < points.length - 1) sizes[i] = Math.max(size(i), 0);
  }
  return points;
}

/** The middle of the biggest circle inside a land, and its radius. Names and pins stand there. */
export function heartOf(rings, [x0, y0, x1, y1]) {
  const isInside = (x, y) => rings.reduce((inside, ring) => {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [[ax, ay], [bx, by]] = [ring[i], ring[j]];
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
    }
    return inside;
  }, false);
  const reach = (x, y) => Math.min(...rings.map((ring) => ring.slice(1).reduce((least, [bx, by], i) => {
    const [ax, ay] = ring[i];
    const [dx, dy] = [bx - ax, by - ay];
    const share = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    return Math.min(least, Math.hypot(x - ax - share * dx, y - ay - share * dy));
  }, Infinity)));
  let best = [(x0 + x1) / 2, (y0 + y1) / 2, 0];
  if (x1 <= x0 || y1 <= y0) return best.map(Math.round);
  let step = Math.max(x1 - x0, y1 - y0) / 24;
  let area = [x0, y0, x1, y1];
  for (let pass = 0; pass < 3; pass++) {
    for (let x = area[0]; x <= area[2]; x += step) for (let y = area[1]; y <= area[3]; y += step) if (isInside(x, y)) {
      const radius = reach(x, y);
      if (radius > best[2]) best = [x, y, radius];
    }
    area = [best[0] - step, best[1] - step, best[0] + step, best[1] + step];
    step /= 6;
  }
  return best.map(Math.round);
}

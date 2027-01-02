/**
 * The Zero1 drawing kit.
 *
 * Builds SVG illustrations in the house style: soft vinyl toys, lit from the
 * upper left, with coloured shade and no outlines. See docs/ART_DIRECTION.md.
 * It is plain string building, so it runs in Node (artwork build) and in the browser.
 */

export interface Ramp {
  light: string;
  base: string;
  deep: string;
  shade: string;
}

export const RAMPS = {
  blue: { light: '#93B8FF', base: '#2563EB', deep: '#1B46B8', shade: '#1E2F86' },
  sky: { light: '#E3F6FF', base: '#8FD3FF', deep: '#56AEEF', shade: '#2F7DCB' },
  turquoise: { light: '#7DE8DA', base: '#14B8A6', deep: '#0E8F86', shade: '#0B6470' },
  yellow: { light: '#FFE08A', base: '#FBBF24', deep: '#F08C1A', shade: '#C9620F' },
  orange: { light: '#FFD0A1', base: '#FF9640', deep: '#E66A1F', shade: '#B0441A' },
  coral: { light: '#FFB3A9', base: '#FF6B6B', deep: '#E0455A', shade: '#A92B55' },
  red: { light: '#FF9C8F', base: '#EF4A4A', deep: '#C62C4B', shade: '#8E1F4C' },
  pink: { light: '#FFC9DF', base: '#FF8FBC', deep: '#E45C99', shade: '#A93A7C' },
  purple: { light: '#CDB8FF', base: '#8B5CF6', deep: '#6938D9', shade: '#47249E' },
  leaf: { light: '#B7E77B', base: '#5CC45A', deep: '#2E9E5B', shade: '#1B7256' },
  forest: { light: '#7FD08A', base: '#2FA36B', deep: '#1C7C61', shade: '#125650' },
  lime: { light: '#E9F7A0', base: '#B5DB4C', deep: '#7DB53A', shade: '#4C8A3A' },
  wood: { light: '#FFE9C2', base: '#F2C078', deep: '#C98A4B', shade: '#8E5A34' },
  bark: { light: '#D9A06E', base: '#A8693F', deep: '#7F4A33', shade: '#57312B' },
  cream: { light: '#FFFFFF', base: '#FFF3DC', deep: '#F6D9AE', shade: '#D9AE7C' },
  snow: { light: '#FFFFFF', base: '#F1F5FF', deep: '#D5DEF7', shade: '#A9B7E2' },
  metal: { light: '#F4F7FF', base: '#B7C4E6', deep: '#8593C4', shade: '#56639A' },
  ink: { light: '#5A6BB0', base: '#2C3A74', deep: '#1E2A5A', shade: '#141C42' },
  sand: { light: '#FFF3D6', base: '#FBDDA3', deep: '#EDB96E', shade: '#C98A4B' },
  skinLight: { light: '#FFE6D3', base: '#FFCBA6', deep: '#F0A27C', shade: '#C9765C' },
  skinTan: { light: '#F3C59B', base: '#DD9C6B', deep: '#B97549', shade: '#8A5038' },
  skinDeep: { light: '#B97F5C', base: '#8C5638', deep: '#6B3D2C', shade: '#472722' },
} satisfies Record<string, Ramp>;
export type RampName = keyof typeof RAMPS;
export type Paint = RampName | Ramp;

export const INK = '#1E2A5A';
export const BLUSH = '#FF6B6B';

const n = (value: number) => String(Math.round(value * 100) / 100);
const ramp = (paint: Paint): Ramp => (typeof paint === 'string' ? RAMPS[paint] : paint);

export interface SolidOptions {
  /** Size of the core shade crescent, as a share of the shape. 0 removes it. Default 0.07. */
  shade?: number;
  /** Direction the light comes from, in units of the shape. Default [-1, -1.15] (upper left). */
  light?: [number, number];
  /** Extra detail drawn on top of the volume and clipped to the shape: stripes, spots, a belly. */
  inside?: (art: Art) => void;
  opacity?: number;
}

export interface BallOptions extends SolidOptions {
  rotate?: number;
  /** Specular highlight. Default true. */
  gloss?: boolean;
}

export class Art {
  readonly name: string;
  readonly width: number;
  readonly height: number;
  private defs: string[] = [];
  private body: string[] = [];
  private cache = new Map<string, string>();
  private count = 0;

  constructor(name: string, width = 512, height = 512) {
    this.name = name.replace(/[^a-zA-Z0-9-]/g, '-');
    this.width = width;
    this.height = height;
  }

  /* ---------- low level ---------- */

  /** Adds any SVG markup as is. */
  raw(svg: string): this {
    this.body.push(svg);
    return this;
  }

  /** Registers something in `<defs>` and returns its id. Ids are unique to this drawing. */
  def(markup: (id: string) => string): string {
    const id = `${this.name}-${(this.count++).toString(36)}`;
    this.defs.push(markup(id));
    return id;
  }

  private cached(key: string, markup: (id: string) => string): string {
    let id = this.cache.get(key);
    if (!id) {
      id = this.def(markup);
      this.cache.set(key, id);
    }
    return id;
  }

  /** Soft volume gradient, light from the upper left. Returns a `url(#…)` paint. */
  volume(paint: Paint): string {
    const r = ramp(paint);
    const id = this.cached(
      `vol${r.light}${r.base}${r.deep}`,
      (key) =>
        `<radialGradient id="${key}" cx=".32" cy=".24" r=".95"><stop offset="0" stop-color="${r.light}"/><stop offset=".42" stop-color="${r.base}"/><stop offset=".8" stop-color="${r.base}"/><stop offset="1" stop-color="${r.deep}"/></radialGradient>`,
    );
    return `url(#${id})`;
  }

  /** Straight gradient between any colours. `angle` 0 goes left to right, 90 top to bottom. */
  linear(stops: [number, string, number?][], angle = 90): string {
    const rad = (angle * Math.PI) / 180;
    const dx = Math.cos(rad) / 2;
    const dy = Math.sin(rad) / 2;
    const id = this.cached(
      `lin${angle}${JSON.stringify(stops)}`,
      (key) =>
        `<linearGradient id="${key}" x1="${n(0.5 - dx)}" y1="${n(0.5 - dy)}" x2="${n(0.5 + dx)}" y2="${n(0.5 + dy)}">${stops
          .map(([at, color, opacity]) => `<stop offset="${n(at)}" stop-color="${color}"${opacity === undefined ? '' : ` stop-opacity="${n(opacity)}"`}/>`)
          .join('')}</linearGradient>`,
    );
    return `url(#${id})`;
  }

  /** Round gradient between any colours, for glows and light pools. */
  radial(stops: [number, string, number?][], cx = 0.5, cy = 0.5, r = 0.5): string {
    const id = this.cached(
      `rad${cx},${cy},${r}${JSON.stringify(stops)}`,
      (key) =>
        `<radialGradient id="${key}" cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}">${stops
          .map(([at, color, opacity]) => `<stop offset="${n(at)}" stop-color="${color}"${opacity === undefined ? '' : ` stop-opacity="${n(opacity)}"`}/>`)
          .join('')}</radialGradient>`,
    );
    return `url(#${id})`;
  }

  /** Draws `content` inside a transform, for example `translate(20 10) rotate(8)`. */
  group(transform: string, content: (art: Art) => void, opacity = 1): this {
    this.body.push(`<g${transform ? ` transform="${transform}"` : ''}${opacity === 1 ? '' : ` opacity="${n(opacity)}"`}>`);
    content(this);
    this.body.push('</g>');
    return this;
  }

  /** Draws `content` clipped to a path. */
  clip(d: string, content: (art: Art) => void): this {
    const id = this.def((key) => `<clipPath id="${key}"><path d="${d}"/></clipPath>`);
    this.body.push(`<g clip-path="url(#${id})">`);
    content(this);
    this.body.push('</g>');
    return this;
  }

  /* ---------- volumes ---------- */

  /**
   * Any closed path as a toy-like solid: soft gradient, plus a crescent of
   * coloured shade on the side away from the light.
   */
  solid(d: string, paint: Paint, options: SolidOptions = {}): this {
    const r = ramp(paint);
    const { shade = 0.07, light = [-1, -1.15], inside, opacity = 1 } = options;
    const box = pathBox(d);
    const size = Math.min(box.w, box.h) * shade;
    this.body.push(`<g${opacity === 1 ? '' : ` opacity="${n(opacity)}"`}>`);
    this.clip(d, () => {
      if (shade > 0) {
        this.body.push(`<path d="${d}" fill="${r.deep}"/>`);
        this.body.push(`<path d="${d}" fill="${mix(r.deep, r.base, 0.55)}" transform="translate(${n(light[0] * size * 0.55)} ${n(light[1] * size * 0.55)})"/>`);
        this.body.push(`<path d="${d}" fill="${this.volume(r)}" transform="translate(${n(light[0] * size)} ${n(light[1] * size)})"/>`);
      } else {
        this.body.push(`<path d="${d}" fill="${this.volume(r)}"/>`);
      }
      inside?.(this);
    });
    this.body.push('</g>');
    return this;
  }

  /** The Zero: an ellipse with volume and a highlight. */
  ball(cx: number, cy: number, rx: number, ry: number, paint: Paint, options: BallOptions = {}): this {
    const { rotate = 0, gloss = true, ...solid } = options;
    const draw = () => {
      this.solid(ellipse(cx, cy, rx, ry), paint, solid);
      if (gloss) this.shine(cx - rx * 0.36, cy - ry * 0.48, rx * 0.24, ry * 0.13, -30, 0.7);
    };
    if (rotate) this.group(`rotate(${n(rotate)} ${n(cx)} ${n(cy)})`, draw);
    else draw();
    return this;
  }

  /** The One: a capsule or rounded bar. `r` defaults to fully round ends. */
  pill(x: number, y: number, w: number, h: number, paint: Paint, options: BallOptions & { r?: number } = {}): this {
    const { rotate = 0, gloss = true, r = Math.min(w, h) / 2, ...solid } = options;
    const draw = () => {
      this.solid(roundRect(x, y, w, h, r), paint, solid);
      if (gloss) {
        const thin = Math.min(w, h);
        if (h >= w) this.shine(x + thin * 0.3, y + Math.min(h * 0.3, thin * 0.9), thin * 0.09, Math.min(h * 0.18, thin * 0.55), 0, 0.6);
        else this.shine(x + Math.min(w * 0.28, thin * 0.9), y + thin * 0.3, Math.min(w * 0.16, thin * 0.55), thin * 0.09, 0, 0.6);
      }
    };
    if (rotate) this.group(`rotate(${n(rotate)} ${n(x + w / 2)} ${n(y + h / 2)})`, draw);
    else draw();
    return this;
  }

  /** A hollow Zero, like a tyre or a ring. */
  ring(cx: number, cy: number, rx: number, ry: number, thickness: number, paint: Paint): this {
    const r = ramp(paint);
    const mx = rx - thickness / 2;
    const my = ry - thickness / 2;
    const shift = thickness * 0.09;
    const id = this.def(
      (key) => `<clipPath id="${key}"><path clip-rule="evenodd" d="${ellipse(cx, cy, rx, ry)} ${ellipse(cx, cy, rx - thickness, ry - thickness)}"/></clipPath>`,
    );
    const oval = (color: string, dx: number, dy: number, width: number, opacity = 1) =>
      `<ellipse cx="${n(cx + dx)}" cy="${n(cy + dy)}" rx="${n(mx)}" ry="${n(my)}" fill="none" stroke="${color}" stroke-width="${n(width)}"${opacity === 1 ? '' : ` opacity="${opacity}"`}/>`;
    const glow = this.linear([[0, r.light, 0.95], [0.42, r.light, 0.25], [0.62, r.light, 0]], 52);
    this.body.push(
      `<g clip-path="url(#${id})">`,
      oval(r.deep, 0, 0, thickness + 2),
      oval(mix(r.deep, r.base, 0.55), -shift * 0.6, -shift * 0.75, thickness * 0.97),
      oval(r.base, -shift, -shift * 1.25, thickness * 0.9),
      oval(glow, -shift * 1.2, -shift * 1.6, thickness * 0.62),
      '</g>',
    );
    this.shine(cx - rx * 0.62, cy - ry * 0.66, thickness * 0.42, thickness * 0.14, -42, 0.75);
    return this;
  }

  /** A round tube that follows an open path: stems, cables, tails, handles. */
  tube(d: string, width: number, paint: Paint, options: { gloss?: boolean } = {}): this {
    const r = ramp(paint);
    const stroke = (color: string, w: number, dx = 0, dy = 0, opacity = 1) =>
      `<path d="${d}" fill="none" stroke="${color}" stroke-width="${n(w)}" stroke-linecap="round" stroke-linejoin="round"${dx || dy ? ` transform="translate(${n(dx)} ${n(dy)})"` : ''}${opacity === 1 ? '' : ` opacity="${opacity}"`}/>`;
    this.body.push(stroke(r.deep, width), stroke(r.base, width * 0.8, -width * 0.08, -width * 0.1));
    if (options.gloss !== false) this.body.push(stroke(r.light, width * 0.22, -width * 0.2, -width * 0.24, 0.8));
    return this;
  }

  /* ---------- simple marks ---------- */

  /** A flat shape. Use for markings, screens and tiny details only. */
  flat(d: string, color: string, opacity = 1): this {
    this.body.push(`<path d="${d}" fill="${color}"${opacity === 1 ? '' : ` opacity="${n(opacity)}"`}/>`);
    return this;
  }

  dot(cx: number, cy: number, rx: number, ry: number, color: string, opacity = 1, rotate = 0): this {
    this.body.push(
      `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" fill="${color}"${opacity === 1 ? '' : ` opacity="${n(opacity)}"`}${rotate ? ` transform="rotate(${n(rotate)} ${n(cx)} ${n(cy)})"` : ''}/>`,
    );
    return this;
  }

  /** A rounded stroke. */
  line(d: string, color: string, width: number, opacity = 1): this {
    this.body.push(
      `<path d="${d}" fill="none" stroke="${color}" stroke-width="${n(width)}" stroke-linecap="round" stroke-linejoin="round"${opacity === 1 ? '' : ` opacity="${n(opacity)}"`}/>`,
    );
    return this;
  }

  /** The specular highlight. */
  shine(cx: number, cy: number, rx: number, ry: number, rotate = -30, opacity = 0.7): this {
    return this.dot(cx, cy, rx, ry, '#FFFFFF', opacity, rotate);
  }

  /** A soft coloured contact shadow, for scenes only (never in library objects). */
  shadow(cx: number, cy: number, rx: number, ry: number, opacity = 0.2, color = INK): this {
    const paint = this.radial([[0, color, opacity], [0.55, color, opacity * 0.7], [1, color, 0]]);
    this.body.push(`<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" fill="${paint}"/>`);
    return this;
  }

  /* ---------- faces ---------- */

  /** The family eyes: ink ellipses with a highlight. `r` is the horizontal radius. */
  eyes(cx: number, cy: number, gap: number, r: number, options: { closed?: boolean; look?: [number, number] } = {}): this {
    const [lx, ly] = options.look ?? [0, 0];
    for (const side of [-1, 1]) {
      const x = cx + (side * gap) / 2;
      if (options.closed) {
        this.line(`M${n(x - r)} ${n(cy)}q${n(r)} ${n(-r * 1.3)} ${n(r * 2)} 0`, INK, r * 0.55);
      } else {
        this.dot(x, cy, r, r * 1.25, INK);
        this.dot(x - r * 0.3 + lx * r * 0.3, cy - r * 0.48 + ly * r * 0.3, r * 0.36, r * 0.42, '#FFFFFF');
        this.dot(x + r * 0.3 + lx * r * 0.3, cy + r * 0.5 + ly * r * 0.3, r * 0.16, r * 0.18, '#FFFFFF', 0.7);
      }
    }
    return this;
  }

  cheeks(cx: number, cy: number, gap: number, r: number, opacity = 0.35): this {
    this.dot(cx - gap / 2, cy, r, r * 0.68, BLUSH, opacity);
    this.dot(cx + gap / 2, cy, r, r * 0.68, BLUSH, opacity);
    return this;
  }

  /** A small smile, or an open happy mouth. */
  smile(cx: number, cy: number, width: number, options: { open?: boolean; color?: string } = {}): this {
    const w = width / 2;
    if (options.open) {
      const d = `M${n(cx - w)} ${n(cy)}Q${n(cx)} ${n(cy + w * 0.3)} ${n(cx + w)} ${n(cy)}C${n(cx + w * 0.95)} ${n(cy + w * 1.35)} ${n(cx - w * 0.95)} ${n(cy + w * 1.35)} ${n(cx - w)} ${n(cy)}Z`;
      this.clip(d, () => {
        this.flat(d, options.color ?? '#8E1F4C');
        this.dot(cx, cy + w * 1.15, w * 0.62, w * 0.5, '#FF8FA3');
      });
    } else {
      this.line(`M${n(cx - w)} ${n(cy)}Q${n(cx)} ${n(cy + w * 1.1)} ${n(cx + w)} ${n(cy)}`, options.color ?? INK, Math.max(3, width * 0.16));
    }
    return this;
  }

  /* ---------- output ---------- */

  /** The markup without the outer `<svg>`, for composing drawings. */
  inner(): string {
    return `${this.defs.length ? `<defs>${this.defs.join('')}</defs>` : ''}${this.body.join('')}`;
  }

  toSvg(): string {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.width} ${this.height}" width="${this.width}" height="${this.height}">${this.inner()}</svg>`;
  }
}

/** Creates a drawing in one go. */
export function draw(name: string, content: (art: Art) => void, width = 512, height = 512): string {
  const art = new Art(name, width, height);
  content(art);
  return art.toSvg();
}

/**
 * The same drawing for a place of another shape: it is stretched until it fills it. Without this,
 * only Chrome stretches it. Safari and Firefox keep its shape and leave gaps at two sides.
 */
export const stretched = (svg: string): string => svg.replace('<svg ', '<svg preserveAspectRatio="none" ');

/* ---------- path helpers ---------- */

export function ellipse(cx: number, cy: number, rx: number, ry: number): string {
  return `M${n(cx - rx)} ${n(cy)}a${n(rx)} ${n(ry)} 0 1 0 ${n(rx * 2)} 0a${n(rx)} ${n(ry)} 0 1 0 ${n(-rx * 2)} 0Z`;
}

export function roundRect(x: number, y: number, w: number, h: number, r: number): string {
  const c = Math.min(r, w / 2, h / 2);
  return `M${n(x + c)} ${n(y)}h${n(w - 2 * c)}a${n(c)} ${n(c)} 0 0 1 ${n(c)} ${n(c)}v${n(h - 2 * c)}a${n(c)} ${n(c)} 0 0 1 ${n(-c)} ${n(c)}h${n(-(w - 2 * c))}a${n(c)} ${n(c)} 0 0 1 ${n(-c)} ${n(-c)}v${n(-(h - 2 * c))}a${n(c)} ${n(c)} 0 0 1 ${n(c)} ${n(-c)}Z`;
}

/** A smooth closed curve through points. Ideal for organic shapes. `tension` 0 is straight, 1 is very round. */
export function blob(points: [number, number][], tension = 0.85): string {
  const k = tension / 6;
  const count = points.length;
  const at = (i: number) => points[(i + count) % count];
  let d = `M${n(points[0][0])} ${n(points[0][1])}`;
  for (let i = 0; i < count; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${n(p1[0] + (p2[0] - p0[0]) * k)} ${n(p1[1] + (p2[1] - p0[1]) * k)} ${n(p2[0] - (p3[0] - p1[0]) * k)} ${n(p2[1] - (p3[1] - p1[1]) * k)} ${n(p2[0])} ${n(p2[1])}`;
  }
  return `${d}Z`;
}

/** A star or flower-like polygon with rounded corners. */
export function star(cx: number, cy: number, outer: number, inner: number, points = 5, rotate = -90, round = 0.35): string {
  const corners: [number, number][] = [];
  for (let i = 0; i < points * 2; i++) {
    const angle = ((rotate + (i * 180) / points) * Math.PI) / 180;
    const radius = i % 2 === 0 ? outer : inner;
    corners.push([cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius]);
  }
  return polygon(corners, round);
}

/** A polygon whose corners are rounded by a share (0 to 0.5) of the shorter side. */
export function polygon(corners: [number, number][], round = 0.2): string {
  const count = corners.length;
  let d = '';
  for (let i = 0; i < count; i++) {
    const [px, py] = corners[(i - 1 + count) % count];
    const [x, y] = corners[i];
    const [nx, ny] = corners[(i + 1) % count];
    const toPrev = Math.hypot(px - x, py - y);
    const toNext = Math.hypot(nx - x, ny - y);
    const cut = Math.min(toPrev, toNext) * Math.min(round, 0.5);
    const ax = x + ((px - x) / toPrev) * cut;
    const ay = y + ((py - y) / toPrev) * cut;
    const bx = x + ((nx - x) / toNext) * cut;
    const by = y + ((ny - y) / toNext) * cut;
    d += `${i === 0 ? 'M' : 'L'}${n(ax)} ${n(ay)}Q${n(x)} ${n(y)} ${n(bx)} ${n(by)}`;
  }
  return `${d}Z`;
}

/** Mixes two hex colours. `amount` 0 gives `a`, 1 gives `b`. */
export function mix(a: string, b: string, amount: number): string {
  const parse = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const [from, to] = [parse(a), parse(b)];
  return `#${from.map((v, i) => Math.round(v + (to[i] - v) * amount).toString(16).padStart(2, '0')).join('')}`;
}

/** Builds a ramp from one colour, when no named family fits. */
export function rampOf(color: string): Ramp {
  return {
    light: mix(color, '#FFFFFF', 0.45),
    base: color,
    deep: mix(mix(color, '#47249E', 0.18), '#1E2A5A', 0.12),
    shade: mix(mix(color, '#47249E', 0.3), '#1E2A5A', 0.35),
  };
}

/** Approximate bounds of a path, good enough to size the shading. Understands every command. */
export function pathBox(d: string): { x: number; y: number; w: number; h: number } {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let x = 0;
  let y = 0;
  let startX = 0;
  let startY = 0;
  const see = (px: number, py: number) => {
    minX = Math.min(minX, px);
    maxX = Math.max(maxX, px);
    minY = Math.min(minY, py);
    maxY = Math.max(maxY, py);
  };
  for (const [, command, rest] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const values = (rest.match(/-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/gi) ?? []).map(Number);
    const relative = command === command.toLowerCase();
    const kind = command.toUpperCase();
    if (kind === 'Z') {
      x = startX;
      y = startY;
      continue;
    }
    const step = { M: 2, L: 2, T: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, A: 7 }[kind] ?? 2;
    for (let i = 0; i + step <= values.length; i += step) {
      const v = values.slice(i, i + step);
      const ox = relative ? x : 0;
      const oy = relative ? y : 0;
      if (kind === 'H') x = v[0] + ox;
      else if (kind === 'V') y = v[0] + oy;
      else if (kind === 'A') {
        const [endX, endY] = [v[5] + ox, v[6] + oy];
        const midX = (x + endX) / 2;
        const midY = (y + endY) / 2;
        if (Math.hypot(endX - x, endY - y) > Math.min(v[0], v[1]) * 1.6) {
          see(midX - v[0], midY - v[1]);
          see(midX + v[0], midY + v[1]);
        }
        x = endX;
        y = endY;
      } else {
        for (let j = 0; j + 2 < step; j += 2) see((v[j] + ox + x) / 2, (v[j + 1] + oy + y) / 2);
        x = v[step - 2] + ox;
        y = v[step - 1] + oy;
      }
      if (kind === 'M' && i === 0) {
        startX = x;
        startY = y;
      }
      see(x, y);
    }
  }
  if (!Number.isFinite(minX)) return { x: 0, y: 0, w: 1, h: 1 };
  return { x: minX, y: minY, w: Math.max(1, maxX - minX), h: Math.max(1, maxY - minY) };
}

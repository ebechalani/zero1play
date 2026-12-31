// What every vehicle from above is made of. Each is drawn once for every direction in which it can look, because
// the light always comes from the upper left. `along` runs from the tail to the nose, `side` from flank to flank.
import { ellipse, polygon, roundRect, type Art, type Paint, type Ramp } from '@zero1/art';

export type Heading = 'right' | 'left' | 'up' | 'down';
/** One place of the car park is so large in the drawings. */
export const PLACE = 100;
/** Room for shadows around each vehicle, as a share of a place. */
export const MARGIN = 0.1;

export const GLASS: Ramp = { light: '#7C93E0', base: '#33417F', deep: '#1E2A5A', shade: '#141C42' };
export const CHROME: Ramp = { light: '#FFFFFF', base: '#DCE4FA', deep: '#A9B7E2', shade: '#7D8CC4' };
const LAMP: Ramp = { light: '#FFFFFF', base: '#FFF1B0', deep: '#FFC94A', shade: '#E08A1E' };

/** Places the parts of a vehicle whichever way it looks. */
export class Chassis {
  readonly art: Art;
  private readonly heading: Heading;
  private readonly size: number;
  constructor(art: Art, heading: Heading, size: number) {
    this.art = art;
    this.heading = heading;
    this.size = size;
  }
  at(along: number, side: number): [number, number] {
    const edge = PLACE * MARGIN;
    const far = this.size - along;
    const [x, y] = { right: [along, side], left: [far, side], down: [side, along], up: [side, far] }[this.heading];
    return [x + edge, y + edge];
  }
  box(from: number, to: number, left: number, right: number, round: number): string {
    const [[x1, y1], [x2, y2]] = [this.at(from, left), this.at(to, right)];
    return roundRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1), round);
  }
  oval(along: number, side: number, length: number, width: number): string {
    const [x, y] = this.at(along, side);
    return this.isLying ? ellipse(x, y, length, width) : ellipse(x, y, width, length);
  }
  shape(corners: [number, number][], round: number): string {
    return polygon(corners.map(([along, side]) => this.at(along, side)), round);
  }
  line(from: [number, number], to: [number, number]): string {
    return `M${this.at(...from).join(' ')}L${this.at(...to).join(' ')}`;
  }
  get isLying() {
    return this.heading === 'right' || this.heading === 'left';
  }

  wheels(...places: number[]) {
    for (const along of places) for (const side of [9, 91]) this.art.flat(this.box(along - 17, along + 17, side - 8, side + 8, 8), '#1E2A5A');
  }
  /** The whole body: its shadow on the ground, the side that is seen below it, and its top. */
  body(d: string, paint: Ramp, inside?: (art: Art) => void) {
    this.art.raw(`<path d="${d}" fill="${paint.shade}" transform="translate(0 6)"/>`);
    this.art.solid(d, paint, { shade: 0.09, inside });
  }
  ground(d: string) {
    this.art.raw(`<g transform="translate(6 12)" opacity="0.3"><path d="${d}" fill="#1B1F5E"/></g>`);
  }
  lamps(nose: number, tail = 11, inset = 27) {
    for (const side of [inset, 100 - inset]) {
      this.art.solid(this.oval(nose, side, 7, 11), LAMP, { shade: 0.1 });
      this.art.flat(this.oval(tail, side, 4.5, 9), '#FF5D5D');
      this.art.flat(this.oval(tail - 1, side, 2, 5), '#FFC2B4', 0.8);
    }
  }
  /** Glass all around, and the roof on top of it. The windscreen is on the side of the nose. */
  cabin(from: number, to: number, roofFrom: number, roofTo: number, paint: Paint) {
    const { art } = this;
    art.solid(this.box(from, to, 17, 83, 22), GLASS, {
      shade: 0.05,
      inside: () => {
        art.line(this.line([to - 7, 30], [to - 7, 46]), '#FFFFFF', 4.5, 0.55);
        art.line(this.line([to - 7, 55], [to - 7, 59]), '#FFFFFF', 4.5, 0.4);
      },
    });
    const roof = this.box(roofFrom, roofTo, 21, 79, 18);
    art.raw(`<path d="${roof}" fill="#141C42" opacity="0.35" transform="translate(3 5)"/>`);
    art.solid(roof, paint, { shade: 0.08 });
    this.gleam(roofFrom, roofTo, 21);
  }
  /** One highlight, always in the upper left corner of what it lies on. */
  gleam(from: number, to: number, inset: number) {
    const [[x1, y1], [x2, y2]] = [this.at(from, inset), this.at(to, 100 - inset)];
    const [x, y] = [Math.min(x1, x2), Math.min(y1, y2)];
    if (this.isLying) this.art.shine(x + 21, y + 9, 11, 3.4, 0, 0.75);
    else this.art.shine(x + 9, y + 21, 3.4, 11, 0, 0.75);
  }
}

/** Shadow, wheels and body of everything but the lorries. */
export const hull = (c: Chassis, length: number, paint: Ramp, round = 30, inside?: (art: Art) => void) => {
  const d = c.box(5, length - 5, 9, 91, round);
  c.ground(d);
  c.wheels(46, length - 46);
  c.body(d, paint, inside);
};

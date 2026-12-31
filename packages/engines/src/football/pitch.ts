// The pitch in units of its own: x goes to the right, y comes from the goal line towards the child.
// The unit is about three balls wide. Nothing in here knows how big it is on the screen.

export interface Spot {
  x: number;
  y: number;
}

/** How the keeper guards his goal. `child`: a second child moves him. */
export type KeeperWay = 'watches' | 'walks' | 'reacts' | 'child';

export interface Keeper {
  way: KeeperWay;
  /** Where he stands when nothing happens. */
  home: number;
  /** How far he goes to either side. */
  reach: number;
  /** Units in a second; for `walks` it is how fast he goes to and fro. */
  pace: number;
  /** Half the width of a stretch that he guards all the time. Used for finding shots that no step of his can spoil. */
  spread: number;
}

export interface Thing extends Spot {
  kind: 'cone' | 'player';
  r: number;
}

export interface Pitch {
  width: number;
  depth: number;
  goal: { x: number; width: number };
  ball: Spot;
  things: Thing[];
  keeper: Keeper;
  /** Speed of the gentlest kick. */
  softest: number;
}

/** `angle` in degrees: 0 goes straight up to the goal line, 90 to the right. `speed` in units per second. */
export interface Aim {
  angle: number;
  speed: number;
}

export const BALL = 0.36;
export const POST = 0.13;
/** How far the net reaches behind the line. */
export const NET = 1.15;
/** The keeper stands a little in front of his line. */
export const KEEPER = { y: 0.6, r: 0.4 };
export const THING_SIZE = { cone: 0.34, player: 0.44 };

/** One of these fits every screen well. The goal is always at the top. */
export const SHAPES = {
  tall: { width: 8, depth: 9.4 },
  square: { width: 10.6, depth: 8.2 },
  wide: { width: 13.4, depth: 7.6 },
};
export type ShapeName = keyof typeof SHAPES;

export const GOALS = { big: 5.4, medium: 4.6, small: 3.8 };

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export const mix = (from: number, to: number, share: number) => from + (to - from) * share;
export const radians = (degrees: number) => (degrees * Math.PI) / 180;
export const towards = (from: Spot, to: Spot): number => (Math.atan2(to.x - from.x, from.y - to.y) * 180) / Math.PI;
export const distance = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y);

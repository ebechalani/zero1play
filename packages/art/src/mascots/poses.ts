/**
 * How ZERO and ONE hold themselves in each expression, and how a figure is put
 * together from its parts. The still pictures and the animated puppet both draw the
 * tree that `figure` returns, so they can never drift apart.
 *
 * Coordinates: the figure stands on (0, 0), y grows downwards, the canvas is
 * 512 by 640 with the ground at y = 604.
 */
import type { Expression } from '@zero1/core';
import type { Art } from '../kit.ts';
import {
  cheeks,
  extra,
  EXTRA_PIECES,
  eyes,
  FACE,
  foot,
  glass,
  hand,
  mouth,
  onePillar,
  oneQuiff,
  PILLAR,
  QUIFF_JOINT,
  RING,
  zeroAntenna,
  zeroRing,
  zeroScreen,
  type Extra,
  type EyeShape,
  type HandShape,
  type MouthShape,
  type Side,
  type Who,
} from './parts.ts';

export const CANVAS = { width: 512, height: 640, groundX: 256, groundY: 604 };

/** A place, a turn in degrees and a size. */
export interface Joint {
  x: number;
  y: number;
  r?: number;
  sx?: number;
  sy?: number;
}

type HandPose = [shape: HandShape, x: number, y: number, r?: number, scale?: number];
type Turn = [x: number, y: number, r?: number];

export interface Pose {
  /** Height of the whole figure above the ground, for jumps. */
  lift?: number;
  /** Lean of the body in degrees and its stretch, as a share. */
  lean?: number;
  stretch?: number;
  /** Turn of the antenna or the quiff. */
  top?: number;
  look: [number, number];
  eyes: EyeShape;
  mouth: MouthShape;
  /** The hand on the right half of the picture, and the one on the left half. */
  right: HandPose;
  left: HandPose;
  rightFoot?: Turn;
  leftFoot?: Turn;
  extra?: [name: Extra, x: number, y: number];
  /**
   * What is different when the pose is turned around, written as if it were not. ONE needs
   * this: its quiff always stays on the left, where it would be in the way of other things.
   */
  turned?: Partial<Pose>;
}

const ZERO: Record<Expression, Pose> = {
  idle: { lean: -3, top: 6, look: [0, 0], eyes: 'open', mouth: 'smile', right: ['relaxed', 188, -150, 8], left: ['relaxed', -188, -146, -8] },
  thinking: { lean: -7, top: 14, look: [0.55, -0.6], eyes: 'thinking', mouth: 'hmm', right: ['relaxed', 182, -128, 14], left: ['pointUp', -86, -76, 14], extra: ['thoughts', 128, -352] },
  happy: { top: -6, look: [0, 0], eyes: 'happy', mouth: 'grin', right: ['open', 198, -200, 18, 0.9], left: ['open', -198, -200, -18, 0.9] },
  celebrating: { lift: 46, stretch: 0.03, look: [0, -0.2], eyes: 'star', mouth: 'laugh', right: ['open', 174, -338, 14, 0.94], left: ['open', -174, -338, -14, 0.94], rightFoot: [66, 12, 16], leftFoot: [-66, 12, -16], extra: ['confetti', 0, 46] },
  encouraging: { lean: 5, top: 8, look: [0, 0], eyes: 'wink', mouth: 'grin', right: ['thumbsUp', 191, -192, 4, 1.2], left: ['fist', -184, -196, -12] },
  surprised: { stretch: 0.05, look: [0, -0.15], eyes: 'wide', mouth: 'oh', right: ['open', 196, -226, 20, 0.9], left: ['open', -196, -226, -20, 0.9], extra: ['spark', 104, -352] },
  waving: { lean: -5, top: 10, look: [0.1, 0], eyes: 'open', mouth: 'grin', right: ['wave', 194, -280, 14], left: ['relaxed', -188, -142, -8] },
  explaining: { lean: 4, top: -6, look: [0.6, -0.15], eyes: 'open', mouth: 'talk', right: ['point', 180, -228, -14], left: ['show', -178, -140, 4, 0.92] },
  walking: { lean: 6, top: -12, look: [0.65, 0], eyes: 'open', mouth: 'smile', right: ['fist', 186, -180, -14], left: ['fist', -184, -118, 16], rightFoot: [82, -15, -20], leftFoot: [-74, -19, 24] },
  hint: { lean: -4, top: 10, look: [0.6, -0.4], eyes: 'sly', mouth: 'smirk', right: ['pointUp', 184, -212, 8, 1.1], left: ['fist', -168, -122, -14], extra: ['bulb', 172, -376] },
};

const ONE: Record<Expression, Pose> = {
  idle: { look: [0, 0], eyes: 'open', mouth: 'smile', right: ['relaxed', 160, -190, 8], left: ['relaxed', -160, -186, -8] },
  thinking: { lean: -3, top: 2, look: [0.6, -0.6], eyes: 'thinking', mouth: 'hmm', right: ['relaxed', 158, -170, 14], left: ['pointUp', -74, -196, 12], extra: ['thoughts', 134, -448], turned: { extra: ['thoughts', -158, -458] } },
  happy: { top: 2, look: [0, 0], eyes: 'happy', mouth: 'grin', right: ['open', 174, -226, 18, 0.9], left: ['open', -174, -226, -18, 0.9] },
  celebrating: { lift: 40, stretch: 0.015, top: 2, look: [0, -0.2], eyes: 'star', mouth: 'laugh', right: ['open', 174, -372, 14, 0.94], left: ['open', -184, -304, -18, 0.94], rightFoot: [86, 10, 9], leftFoot: [-86, 10, -9], extra: ['confetti', 0, 40], turned: { right: ['open', 184, -304, 18, 0.94], left: ['open', -174, -372, -14, 0.94] } },
  encouraging: { lean: 2, look: [0, 0], eyes: 'wink', mouth: 'grin', right: ['thumbsUp', 172, -214, 4, 1.25], left: ['fist', -160, -216, -12] },
  surprised: { stretch: 0.025, top: 6, look: [0, -0.15], eyes: 'wide', mouth: 'oh', right: ['open', 178, -258, 20, 0.9], left: ['open', -178, -258, -20, 0.9], extra: ['spark', 130, -474], turned: { extra: ['spark', -130, -474] } },
  waving: { lean: -2, look: [0.1, 0], eyes: 'open', mouth: 'grin', right: ['wave', 184, -318, 14], left: ['relaxed', -160, -186, -8] },
  explaining: { lean: 1, look: [0.6, -0.15], eyes: 'open', mouth: 'talk', right: ['point', 164, -252, -14, 1.05], left: ['show', -162, -176, 4, 0.92] },
  walking: { lean: 4, top: -2, look: [0.65, 0], eyes: 'open', mouth: 'smile', right: ['fist', 162, -222, -14], left: ['fist', -158, -160, 16], rightFoot: [104, -16, -12], leftFoot: [-88, -19, 14], turned: { lean: 2 } },
  hint: { lean: -1, look: [0.6, -0.4], eyes: 'sly', mouth: 'smirk', right: ['pointUp', 164, -260, 8, 1.1], left: ['fist', -150, -168, -14], extra: ['bulb', 166, -424], turned: { right: ['pointUp', 178, -188, 8, 1.1], extra: ['bulb', 180, -350] } },
};

export const POSES: Record<Who, Record<Expression, Pose>> = { zero: ZERO, one: ONE };

/** One joint of a figure with what is attached to it. */
export interface Part {
  /** Also the class name the animations use, see mascot.css. */
  name: string;
  at: Joint;
  /** Can turn or change size from pose to pose. The others only move. */
  turns?: boolean;
  draw?: (a: Art) => void;
  /** Which drawing is shown, for parts that can change shape. */
  shape?: string;
  parts?: Part[];
}

export interface FigureOptions {
  /** Turns the pose around. The digit itself is never mirrored: a 1 must stay a 1. */
  flip?: boolean;
  /** Where the eyes look on the screen, from -1 to 1 in both directions. */
  look?: [number, number];
  talking?: boolean;
}

const at = (x = 0, y = 0, r = 0, sx = 1, sy = sx): Joint => ({ x, y, r, sx, sy });

/** Everything that has to be drawn for one pose, from back to front. */
export function figure(who: Who, expression: Expression, options: FigureOptions = {}): Part {
  const normal = POSES[who][expression];
  const pose = options.flip ? { ...normal, ...normal.turned } : normal;
  const m: Side = options.flip ? -1 : 1;
  const [lookX, lookY] = options.look ?? [pose.look[0] * m, pose.look[1]];
  const face = FACE[who];
  const reach = who === 'zero' ? 13 : 9;
  const lean = (pose.lean ?? 0) * m;
  const stretch = pose.stretch ?? 0;
  const mouthShape: MouthShape = options.talking ? 'talk' : pose.mouth;

  const handPart = (key: 'hand-a' | 'hand-b', [shape, x, y, r = 0, scale = 1]: HandPose): Part => {
    const side: Side = x * m > 0 ? 1 : -1;
    return { name: key, at: at(x * m, y, r * m, scale), turns: true, shape: `${shape}${side}`, draw: (a) => hand(a, who, shape, side) };
  };
  const footPart = (key: 'foot-a' | 'foot-b', side: Side, turn?: Turn): Part => {
    const [x, y, r = 0] = turn ?? [side * (who === 'zero' ? 58 : 82), 0];
    // When walking, both toes point the same way.
    const s = (expression === 'walking' ? m : side * m) as Side;
    return { name: key, at: at(x * m, y, r * m), turns: true, shape: `${s}${turn ? 'free' : ''}`, draw: (a) => foot(a, who, s, !turn) };
  };

  const facePart: Part = {
    name: 'face',
    // A face that looks sideways gets narrower, like a head that turns.
    at: at(lookX * reach * 0.7, lookY * reach * 0.7, 0, 1 - Math.abs(lookX) * 0.14, 1),
    turns: true,
    parts: [
      { name: 'cheeks', at: at(0, face.cheekY), draw: (a) => cheeks(a, who) },
      { name: 'mouth', at: at(0, face.mouthY), shape: `${mouthShape}${mouthShape === 'smirk' || mouthShape === 'hmm' ? m : ''}`, draw: (a) => mouth(a, who, mouthShape, m) },
      { name: 'eyes', at: at(lookX * reach * 0.4, face.eyeY + lookY * reach * 0.5), shape: `${pose.eyes}${pose.eyes === 'wink' || pose.eyes === 'thinking' || pose.eyes === 'sly' ? m : ''}`, draw: (a) => eyes(a, who, pose.eyes, m) },
    ],
  };

  const body: Part =
    who === 'zero'
      ? {
          name: 'body',
          at: at(lean * 1.1, -(RING.ry + 30) * (1 + stretch * 0.5), lean, 1 - stretch * 0.6, 1 + stretch),
          turns: true,
          parts: [
            { name: 'top', at: at(0, 6 - RING.ry, (pose.top ?? 0) * m), turns: true, draw: zeroAntenna },
            { name: 'shell', at: at(), draw: zeroScreen },
            facePart,
            { name: 'cover', at: at(), draw: (a) => { zeroRing(a); glass(a, who); } },
          ],
        }
      : {
          name: 'body',
          at: at(0, 0, lean, 1 - stretch * 0.6, 1 + stretch),
          turns: true,
          parts: [
            { name: 'shell', at: at(), draw: onePillar },
            { name: 'screen', at: at(0, PILLAR.screenY), parts: [facePart, { name: 'cover', at: at(), draw: (a) => glass(a, who) }] },
            { name: 'top', at: at(QUIFF_JOINT[0], QUIFF_JOINT[1], pose.top ?? 0), turns: true, draw: oneQuiff },
          ],
        };

  const extras = (slot: 'back' | 'front'): Part => {
    const [name, x = 0, y] = pose.extra ?? [];
    if (!name || (name === 'confetti') !== (slot === 'back')) return { name: `extra-${slot}`, at: at(), parts: [] };
    // They lean towards the side they are on.
    const side: Side = x ? (x * m > 0 ? 1 : -1) : m;
    return {
      name: `extra-${slot}`,
      at: at(x * m, y),
      shape: `${name}${side}`,
      parts: Array.from({ length: EXTRA_PIECES[name] }, (_, i) => ({ name: `${name}-${i + 1}`, at: at(), draw: (a: Art) => extra(a, who, name, i, side) })),
    };
  };

  const feet = [footPart('foot-b', -1, pose.leftFoot), footPart('foot-a', 1, pose.rightFoot)];
  return {
    name: 'figure',
    at: at(CANVAS.groundX, CANVAS.groundY - (pose.lift ?? 0)),
    parts: [
      extras('back'),
      // ZERO's feet are under the ring, ONE's feet are the base bar of the digit and stand in front.
      ...(who === 'zero' ? [...feet, body] : [body, ...feet]),
      handPart('hand-b', pose.left),
      handPart('hand-a', pose.right),
      extras('front'),
    ],
  };
}

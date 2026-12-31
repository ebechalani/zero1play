// The shapes that can be drawn with one pull.
import { ellipse, polygon, star } from '@zero1/art';
import type { Phrase } from '@zero1/i18n';
import { S } from './strings.ts';

export const SHAPE_IDS = ['circle', 'star', 'heart', 'square', 'triangle'] as const;
export type ShapeId = (typeof SHAPE_IDS)[number];
export const SHAPE_NAMES: Record<ShapeId, Phrase> = { circle: S.circle, star: S.star, heart: S.heart, square: S.square, triangle: S.triangle };

/** The outlines below reach about this far from the point 0, 0. */
export const SHAPE_RADIUS = 100;
export const HEART = 'M0 98C-30 72 -105 25 -105 -36C-105 -74 -78 -95 -50 -95C-26 -95 -8 -80 0 -60C8 -80 26 -95 50 -95C78 -95 105 -74 105 -36C105 25 30 72 0 98Z';
export const OUTLINES: Record<ShapeId, string> = {
  circle: ellipse(0, 0, 100, 100),
  star: star(0, 6, 114, 57, 5, -90, 0.26),
  heart: HEART,
  square: polygon([[-90, -90], [90, -90], [90, 90], [-90, 90]], 0.17),
  triangle: polygon([[0, -108], [108, 82], [-108, 82]], 0.14),
};

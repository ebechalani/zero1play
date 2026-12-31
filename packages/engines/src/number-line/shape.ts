// How large a ruler, its flag and its numbers are in the room there is. Pure, so that a test can look at every screen.
import type { Size } from '@zero1/engine-sdk';
import { lengthOf, marksOf, type Line } from './line.ts';

/** The flag as it is drawn: its size, and where its pole stands. */
export const FLAG = { width: 112, height: 150, foot: 15 };

export interface RulerShape {
  /** Of the whole ruler. It may be longer than the room. */
  length: number;
  thick: number;
  /** From its edge to the first mark. */
  inset: number;
  /** From mark to mark. */
  gap: number;
  /** Height of the flag. */
  flag: number;
  /** So high above the ruler the flag waits. */
  lift: number;
  /** Height of the labels below the ruler. */
  tag: number;
  /** From the upper edge of the room to the ruler. */
  top: number;
  /** Size of the written numbers. */
  font: number;
  /** The ruler is longer than the room, and only a part of it can be seen. */
  isCut: boolean;
}

export interface ShapeWish {
  line: Line;
  /** The least room from mark to mark. More of it is needed where a finger has to find a mark. */
  minGap: number;
  /** The longest number, in letters. */
  letters: number;
  /** From one shown number to the next, in marks. */
  apart: number;
  /** The flag waits in the air above the ruler, and needs room for it. */
  floats?: boolean;
}

const between = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function shapeOf({ width, height }: Size, { line, minGap, letters, apart, floats = false }: ShapeWish): RulerShape {
  const thick = Math.round(between(Math.min(height * 0.27, width * 0.24), 46, 150));
  const tag = Math.round(between(height * 0.1, 26, 48));
  const room = height - thick - tag - 10;
  // It also bobs a little.
  const flag = Math.round(between(Math.min(floats ? room / 1.19 : room, width * 0.5), 60, 330));
  const lift = floats ? Math.round(Math.min(flag * 0.12, 26)) : 0;
  const steps = marksOf(line).length - 1;
  // A number at the very end needs room for its half.
  const half = (size: number) => (letters * size * 0.62) / 2 + 8;
  const inset = Math.max(20, Math.min(thick * 0.42, half(thick * 0.34)));
  const gap = Math.max(minGap, (width - 2 * inset) / steps);
  const length = 2 * inset + gap * steps;
  const font = Math.floor(between(Math.min(thick * 0.36, (gap * apart * 0.94) / (letters * 0.6 + 0.25), (inset - 3) / (letters * 0.3)), 12, 50));
  const slack = Math.max(0, height - flag - thick - tag);
  const air = floats ? Math.min(slack, flag * 0.19) : 0;
  const top = Math.round(flag + air + (slack - air) * 0.5);
  return { length, thick, inset, gap, flag, lift, tag, top, font, isCut: length > width + 1 };
}

export const xOf = ({ inset, gap }: RulerShape, { from, step }: Line, value: number) => inset + ((value - from) / step) * gap;

/** The number at a place on the ruler: the nearest mark, or exactly there on a line without marks. */
export function valueAt({ inset, gap }: RulerShape, line: Line, x: number, isOpen: boolean): number {
  const marks = between((x - inset) / gap, 0, lengthOf(line) / line.step);
  return line.from + (isOpen ? marks : Math.round(marks)) * line.step;
}

/** How far a ruler that is too long is pushed to the left, so that a place on it is in the middle. */
export const pushFor = ({ length, isCut }: RulerShape, width: number, x: number) => (isCut ? between(x - width / 2, 0, length - width) : 0);

export interface PondShape {
  /** Width of a stone. */
  stone: number;
  /** From stone to stone. */
  pitch: number;
  /** The middle of the first stone. */
  start: number;
  /** Every second stone lies so much lower, so that they can be large. */
  zig: number;
  /** The middle of the upper stones, from above. */
  level: number;
  /** Where the water begins and ends. */
  water: { top: number; height: number };
  /** Height of the friend, and how high it jumps. */
  friend: number;
  hop: number;
  /** Numbers hang below stones that are too small for them. */
  hasTags: boolean;
}

const TAG_ROW = 30;

export function pondOf({ width, height }: Size, stones: number): PondShape {
  const room = (width - 14) / (stones + 0.2);
  const isRow = room >= 62;
  const stone = Math.floor(Math.min(isRow ? room * 0.9 : Math.min(room * 1.74, 84), height * 0.3, 170));
  const pitch = Math.min(room, stone * (isRow ? 1.24 : 0.72), (width - 6 - stone) / (stones - 1));
  const zig = isRow ? stone * 0.14 : stone * 0.72;
  const hasTags = stone < 42;
  const below = stone * 0.6 + zig + (hasTags ? TAG_ROW : 0) + Math.max(8, height * 0.03);
  const bubble = Math.max(34, height * 0.12);
  const friend = Math.max(44, Math.min(height * 0.42, Math.max(stone * 1.55, width * 0.27), 290, height - below - bubble));
  const slack = Math.max(0, height - below - bubble - friend);
  const level = Math.round(bubble + friend + slack * 0.55);
  const top = Math.round(level - stone * 0.62);
  // The very first measure can come before everything has its place, and is much too low.
  const deep = Math.max(40, Math.min(height - top, below + stone * 0.62 + slack * 0.12));
  return { stone, pitch, start: (width - (stones - 1) * pitch) / 2, zig, level, water: { top, height: Math.round(deep) }, friend, hop: Math.min(pitch * 0.55 + 10, friend * 0.5), hasTags };
}

/** The middle of a stone: 0 is the first one. */
export const stoneAt = ({ start, pitch, level, zig }: PondShape, index: number) => ({ x: start + index * pitch, y: level + (index % 2 === 0 ? 0 : zig) });

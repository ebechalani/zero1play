// What the pictures themselves can tell: does anybody see that this one is turned around, or has
// another colour? And where is something to look at? Works with the photos of a teacher as well.
import { useEffect, useState, type RefObject } from 'react';
import { picturesIn } from '@zero1/art';
import { isOnItsWay } from '@zero1/art/bitmap.ts';
import type { FileRef, Resource } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import type { Change } from './changes.ts';
import type { Spot } from './scene.ts';

/** Pixels. */
const SIDE = 48;
/** Nobody waits longer for the pictures than this. */
const PATIENCE = 2500;
/** So much of the picture has to look different when it is turned around. A frog has 0.07, a car 0.47, a cow 0.87. */
const TURNS = 0.5;
/** So colourful it has to be. A cloud has 0.09, a cow 0.14, a fox 0.33. */
const COLORFUL = 0.27;

export interface Look {
  /** Share of the picture that is different in a mirror. */
  turns: number;
  /** How colourful it is, from 0 to 1. */
  color: number;
  /** Red, green, blue and cover, for `SIDE` × `SIDE` points. */
  pixels: Uint8ClampedArray;
}

export function lookAt(pixels: Uint8ClampedArray, side = Math.sqrt(pixels.length / 4)): Look {
  const cover = (x: number, y: number) => pixels[(y * side + x) * 4 + 3] / 255;
  let [left, right] = [side, -1];
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      if (cover(x, y) > 0.2) [left, right] = [Math.min(left, x), Math.max(right, x)];
    }
  }
  let [area, different, color] = [0, 0, 0];
  for (let y = 0; y < side; y++) {
    for (let x = left; x <= right; x++) {
      const [here, there] = [(y * side + x) * 4, (y * side + left + right - x) * 4];
      const [a, b] = [pixels[here + 3] / 255, pixels[there + 3] / 255];
      area += Math.max(a, b);
      const steps = [0, 1, 2].map((channel) => Math.abs(pixels[here + channel] * a - pixels[there + channel] * b));
      if (Math.max(...steps, Math.abs(a - b) * 255) > 70) different += 1;
      const channels = [pixels[here], pixels[here + 1], pixels[here + 2]];
      if (a > 0.5) color += (Math.max(...channels) - Math.min(...channels)) / 255;
    }
  }
  return { turns: area > 0 ? different / area : 0, color: area > 0 ? color / area : 0, pixels };
}

/** How much there is to see around a point of the thing: 0 is nothing or one colour. */
export function interestOf({ pixels }: Look, { x, y }: Spot, radius: number): number {
  const side = Math.sqrt(pixels.length / 4);
  const [cx, cy, r] = [(x + 0.5) * side, (y + 0.5) * side, radius * side];
  const sums = [0, 0, 0];
  const squares = [0, 0, 0];
  let [all, covered] = [0, 0];
  for (let py = Math.max(0, Math.floor(cy - r)); py < Math.min(side, cy + r); py++) {
    for (let px = Math.max(0, Math.floor(cx - r)); px < Math.min(side, cx + r); px++) {
      if (Math.hypot(px + 0.5 - cx, py + 0.5 - cy) > r) continue;
      all += 1;
      const at = (py * side + px) * 4;
      if (pixels[at + 3] < 128) continue;
      covered += 1;
      for (let channel = 0; channel < 3; channel++) {
        const value = pixels[at + channel] / 255;
        sums[channel] += value;
        squares[channel] += value * value;
      }
    }
  }
  if (covered === 0) return 0;
  const spread = sums.reduce((most, sum, channel) => Math.max(most, Math.sqrt(Math.max(0, squares[channel] / covered - (sum / covered) ** 2))), 0);
  // A detail with much of the background in it says less.
  return Math.min(1, covered / all / 0.75) * spread;
}

/** A tricky detail still shows at least this much of what the best one shows. */
const ENOUGH = 0.55;

/** The point that shows the most. Or, for sharp eyes, the one that shows the least and still enough. */
export function bestPoint(look: Look | null | undefined, points: readonly Spot[], radius: number, isTricky = false): Spot {
  if (!look) return points[0];
  const ranked = points.map((point) => ({ point, interest: interestOf(look, point, radius) })).sort((a, b) => b.interest - a.interest);
  return (isTricky ? ranked.findLast(({ interest }) => interest >= ranked[0].interest * ENOUGH) : ranked[0])!.point;
}

/** What is really changed, now that the pictures are known. */
export function settle(changes: readonly Change[], lookOf: (at: number) => Look | null | undefined): Change[] {
  return changes.map((change) => {
    const { edit, plain, at } = change;
    if (!plain) return change;
    const look = lookOf(at);
    const canBeSeen = look != null && (edit.kind === 'turn' ? look.turns >= TURNS : look.color >= COLORFUL);
    return canBeSeen ? change : { ...change, edit: plain };
  });
}

/* ---------- Reading the pictures ---------- */

const known = new Map<string, Look | null>();

async function read(file: FileRef, urlOf: (file: FileRef) => Promise<string>): Promise<Look | null> {
  try {
    const image = new Image();
    image.src = await urlOf(file);
    await image.decode();
    const pen = Object.assign(document.createElement('canvas'), { width: SIDE, height: SIDE }).getContext('2d', { willReadFrequently: true });
    if (!pen) return null;
    const scale = SIDE / Math.max(image.naturalWidth, image.naturalHeight, 1);
    const [width, height] = [image.naturalWidth * scale, image.naturalHeight * scale];
    pen.drawImage(image, (SIDE - width) / 2, (SIDE - height) / 2, width, height);
    return lookAt(pen.getImageData(0, 0, SIDE, SIDE).data);
  } catch {
    // Missing, damaged, or from a server that keeps its pixels for itself.
    return null;
  }
}

export type LookOf = (resource: Resource | undefined) => Look | null | undefined;

/** Looks at pictures. Undefined until everything is known, or nobody wants to wait any more. After that nothing changes. */
export function useLooks(resources: readonly (Resource | undefined)[]): LookOf | undefined {
  const library = useLibrary();
  const files = resources.flatMap((resource) => resource?.image ?? []);
  const wanted = files.filter(({ hash }) => !known.has(hash));
  const snapshot = (): { of: LookOf } => {
    const looks = new Map(files.map(({ hash }) => [hash, known.get(hash)]));
    return { of: (resource) => looks.get(resource?.image?.hash ?? '') };
  };
  const [looks, setLooks] = useState(() => (wanted.length === 0 ? snapshot() : null));
  const isReady = looks !== null;
  useEffect(() => {
    if (isReady) return;
    let isGone = false;
    const done = () => {
      if (!isGone) setLooks((before) => before ?? snapshot());
    };
    const timer = setTimeout(done, PATIENCE);
    void Promise.all(wanted.map(async (file) => known.set(file.hash, await read(file, (one) => library.fileUrl(one))))).then(done);
    return () => {
      isGone = true;
      clearTimeout(timer);
    };
    // A stage is made for one round, so its pictures never change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReady, library]);
  return looks?.of;
}

/** Only when something is badly wrong. A picture that is lost says so much earlier. */
const LONGEST = 30_000;

/**
 * Whether every thing in an element can be seen. As long as one of the pictures is still on its way,
 * it looks like a difference that is none.
 */
export function useAllThere(element: RefObject<HTMLElement | null>, isAsked: boolean): boolean {
  const [isThere, setThere] = useState(false);
  useEffect(() => {
    const box = element.current;
    if (!isAsked || isThere || !box) return;
    let isGone = false;
    const end = performance.now() + LONGEST;
    const timer = setInterval(() => {
      const isOnTheWay = box.querySelector('.df-thing .z1-picture:empty') || [...box.querySelectorAll<HTMLImageElement>('.df-thing img')].some(isOnItsWay);
      if (isOnTheWay && performance.now() < end) return;
      clearInterval(timer);
      void picturesIn(box).then(() => {
        if (!isGone) setThere(true);
      });
    }, 40);
    return () => {
      isGone = true;
      clearInterval(timer);
    };
  }, [element, isAsked, isThere]);
  return isThere;
}

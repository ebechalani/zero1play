// Looking at a wide landscape from far and from near. All places are those of the landscape, all lengths of the window are pixels.
import type { Difficulty, Rng } from '@zero1/core';

export const WORLD = { width: 1600, height: 900 };

export interface Point {
  x: number;
  y: number;
}
export interface View {
  width: number;
  height: number;
}
/** The place in the middle of the window, and how near it is: at 1 the landscape just fills the window. */
export interface Camera extends Point {
  zoom: number;
}

export const FAR: Camera = { x: WORLD.width / 2, y: WORLD.height / 2, zoom: 1 };

/** Pixels per unit of the landscape. */
export const scaleOf = ({ width, height }: View, zoom: number) => Math.max(width / WORLD.width, height / WORLD.height) * zoom;

/** Nobody can look past the edge of the landscape. */
export function within(camera: Camera, view: View, most: number): Camera {
  const zoom = Math.min(most, Math.max(1, camera.zoom));
  const scale = scaleOf(view, zoom);
  // Before the window has been measured there is nothing to keep.
  if (scale === 0) return { ...camera, zoom };
  const keep = (value: number, all: number, seen: number) => (seen >= all ? all / 2 : Math.min(all - seen / 2, Math.max(seen / 2, value)));
  return { zoom, x: keep(camera.x, WORLD.width, view.width / scale), y: keep(camera.y, WORLD.height, view.height / scale) };
}

export function toWindow(place: Point, camera: Camera, view: View): Point {
  const scale = scaleOf(view, camera.zoom);
  return { x: (place.x - camera.x) * scale + view.width / 2, y: (place.y - camera.y) * scale + view.height / 2 };
}
export function toWorld(point: Point, camera: Camera, view: View): Point {
  const scale = scaleOf(view, camera.zoom);
  return { x: (point.x - view.width / 2) / scale + camera.x, y: (point.y - view.height / 2) / scale + camera.y };
}

/** Comes nearer, or goes back. What is below the finger stays below it. */
export function zoomAt(camera: Camera, view: View, factor: number, point: Point, most: number): Camera {
  const place = toWorld(point, camera, view);
  const zoom = Math.min(most, Math.max(1, camera.zoom * factor));
  const scale = scaleOf(view, zoom);
  return within({ zoom, x: place.x - (point.x - view.width / 2) / scale, y: place.y - (point.y - view.height / 2) / scale }, view, most);
}

/** The landscape follows the hand. */
export function moved(camera: Camera, view: View, dx: number, dy: number, most: number): Camera {
  const scale = scaleOf(view, camera.zoom);
  return within({ ...camera, x: camera.x - dx / scale, y: camera.y - dy / scale }, view, most);
}

/**
 * One small step from here to there. The way in is even: from 1 to 2 takes as long as from 2 to 4.
 * What stands still in the end, such as the thing below the pointer, stands still all the way.
 */
export function towards(from: Camera, to: Camera, share: number): Camera {
  const zoom = from.zoom * (to.zoom / from.zoom) ** share;
  const way = Math.abs(to.zoom / from.zoom - 1) < 0.001 ? share : (1 / zoom - 1 / from.zoom) / (1 / to.zoom - 1 / from.zoom);
  return { x: from.x + (to.x - from.x) * way, y: from.y + (to.y - from.y) * way, zoom };
}

/** What makes the levels: how large a thing is in the landscape, how near one has to go, and from where on it sparkles. */
const LEVELS: Record<Difficulty, { size: number; near: number; sparkles: number }> = {
  1: { size: 46, near: 1.9, sparkles: 1 },
  2: { size: 32, near: 2.8, sparkles: 1.8 },
  3: { size: 24, near: 4, sparkles: 3.2 },
};

/** A thing can only be taken when it is as large as a fingertip. */
export function sightOf(view: View, difficulty: Difficulty) {
  const { size, near, sparkles } = LEVELS[difficulty];
  const needed = Math.max(near, 56 / (size * Math.max(0.2, scaleOf(view, 1))));
  return { size, near: needed, sparkles: Math.min(sparkles, needed), most: needed * 1.75 };
}

/** Hiding places, each one far from the one before, so that everybody has to go back out. The last ones are for what nobody asked for. */
export function hidingPlaces(spots: readonly [number, number][], count: number, rng: Rng): Point[] {
  const left = rng.shuffle(spots.map(([x, y]) => ({ x, y })));
  const places: Point[] = [];
  while (places.length < count && left.length > 0) {
    const last = places.at(-1);
    const next = last ? left.findIndex((spot) => Math.hypot(spot.x - last.x, spot.y - last.y) > 520) : 0;
    places.push(...left.splice(Math.max(0, next), 1));
  }
  return places;
}

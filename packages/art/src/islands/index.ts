/**
 * The islands of the world map, one for every built-in world. Each island is a still picture plus one
 * to three small moving parts, so the app can animate them with cheap CSS.
 * This file has no React in it: scripts can import it too. See Island.tsx.
 */
import { draw } from '../kit.ts';
import { codePlanet } from './code-planet.ts';
import { computerIsland } from './computer-island.ts';
import { creativeStudio } from './creative-studio.ts';
import type { IslandDrawing, Motion } from './details.ts';
import { digitalHeroes } from './digital-heroes.ts';
import { discoveryWorld } from './discovery-world.ts';
import { gameGarden } from './game-garden.ts';
import { letterForest } from './letter-forest.ts';
import { lifeCity } from './life-city.ts';
import { logicLab } from './logic-lab.ts';
import { myClassroom } from './my-classroom.ts';
import { numberKingdom } from './number-kingdom.ts';
import { roboticsFactory } from './robotics-factory.ts';
import { scienceValley } from './science-valley.ts';

export const ISLAND_WIDTH = 640;
export const ISLAND_HEIGHT = 600;

const DRAWINGS = {
  'computer-island': computerIsland,
  'number-kingdom': numberKingdom,
  'letter-forest': letterForest,
  'logic-lab': logicLab,
  'code-planet': codePlanet,
  'science-valley': scienceValley,
  'creative-studio': creativeStudio,
  'discovery-world': discoveryWorld,
  'life-city': lifeCity,
  'robotics-factory': roboticsFactory,
  'digital-heroes': digitalHeroes,
  'game-garden': gameGarden,
  'my-classroom': myClassroom,
} satisfies Record<string, IslandDrawing>;

export type IslandId = keyof typeof DRAWINGS;
export type IslandMotion = Motion;
export const ISLAND_IDS = Object.keys(DRAWINGS) as IslandId[];
/** Is there an island for this world? Worlds that were made in the portal have a picture of their own. */
export const isIsland = (worldId: string): worldId is IslandId => Object.hasOwn(DRAWINGS, worldId);

/** A moving part. All measures are shares of the island's box, from 0 to 1. */
export interface IslandPart {
  svg: string;
  x: number;
  y: number;
  w: number;
  h: number;
  motion: IslandMotion;
  /** The point that stays still while the part moves, as shares of the part itself. */
  pivot: [x: number, y: number];
}

const wholes = new Map<IslandId, string>();
const stills = new Map<IslandId, string>();
const parts = new Map<IslandId, IslandPart[]>();

/** The whole island in one picture, for places where nothing moves. */
export function wholeIslandSvg(id: IslandId): string {
  let svg = wholes.get(id);
  if (!svg) {
    const island: IslandDrawing = DRAWINGS[id];
    svg = draw(`whole-${id}`, (a) => [island, ...island.parts].forEach((part) => part.draw(a)), ISLAND_WIDTH, ISLAND_HEIGHT);
    wholes.set(id, svg);
  }
  return svg;
}

/** The still picture of an island, without its moving parts. */
export function islandSvg(id: IslandId): string {
  let svg = stills.get(id);
  if (!svg) {
    svg = draw(`island-${id}`, (a) => DRAWINGS[id].draw(a), ISLAND_WIDTH, ISLAND_HEIGHT);
    stills.set(id, svg);
  }
  return svg;
}

/** The moving parts of an island, to lay over its still picture in this order. */
export function islandParts(id: IslandId): IslandPart[] {
  let list = parts.get(id);
  if (!list) {
    const drawing: IslandDrawing = DRAWINGS[id];
    list = drawing.parts.map((part, i) => {
      const [x, y, w, h] = part.box;
      const [px, py] = part.pivot ?? [x + w / 2, y + h / 2];
      return {
        svg: draw(`island-${id}-${i}`, (a) => a.group(`translate(${-x} ${-y})`, () => part.draw(a)), w, h),
        x: x / ISLAND_WIDTH,
        y: y / ISLAND_HEIGHT,
        w: w / ISLAND_WIDTH,
        h: h / ISLAND_HEIGHT,
        motion: part.motion,
        pivot: [(px - x) / w, (py - y) / h],
      };
    });
    parts.set(id, list);
  }
  return list;
}

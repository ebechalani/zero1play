// Where the scenes of a story stand on its map: one below the other, with branches beside the usual way.
import type { Mission, MissionScene } from '../schema/index.ts';
import { waysOf, type StoryWay } from './story.ts';

export interface MapScene {
  scene: MissionScene;
  row: number;
  /** 0 is the usual way. */
  lane: number;
  /** False for scenes that no way leads to. */
  reached: boolean;
}

export interface MapWay {
  from: string;
  way: StoryWay;
  /** Null when nothing follows yet. */
  to: string | null;
  /** The lane in which the way runs down. */
  lane: number;
  /** It leads to something earlier. Drawn as a note, because a line back up would cross everything else. */
  back: boolean;
}

export interface StoryMap {
  /** From top to bottom, and in a row from the usual way to the side. */
  scenes: MapScene[];
  ways: MapWay[];
  rows: number;
  lanes: number;
}

/**
 * Every scene stands below all the scenes that lead to it. The usual way runs straight
 * down. A branch gets the next lane that is free for all of its length.
 */
export function storyMap(story: Mission): StoryMap {
  const scenes = new Map(story.scenes.map((scene) => [scene.id, scene]));
  const ways = new Map(story.scenes.map((scene) => [scene.id, waysOf(scene).map(({ way, to }) => ({ way, to: to && scenes.has(to) ? to : null }))]));
  const back = new Set<string>();
  const keyOf = (from: string, way: StoryWay) => `${from} ${way}`;
  const placed = new Map<string, MapScene>();
  const lines: MapWay[] = [];
  let rows = 0;
  let lanes = 1;

  const addPart = (rootId: string, reached: boolean) => {
    // Parents before their children. A way to a scene that is still open closes a circle.
    const order: string[] = [];
    const open = new Set<string>();
    const seen = new Set<string>();
    const visit = (id: string) => {
      seen.add(id);
      open.add(id);
      for (const { way, to } of ways.get(id)!) {
        if (to === null) continue;
        if (open.has(to) || placed.has(to)) back.add(keyOf(id, way));
        else if (!seen.has(to)) visit(to);
      }
      open.delete(id);
      order.unshift(id);
    };
    visit(rootId);

    const ahead = (id: string) => ways.get(id)!.filter(({ way, to }) => to !== null && !back.has(keyOf(id, way))) as { way: StoryWay; to: string }[];
    const rowOf = new Map([[rootId, rows]]);
    for (const id of order) for (const { to } of ahead(id)) rowOf.set(to, Math.max(rowOf.get(to) ?? 0, rowOf.get(id)! + 1));

    const taken = new Set<string>();
    /** Finds a lane that is free from one row to another, and takes it. */
    const takeLane = (from: number, to: number, first: number): number => {
      const cells = (lane: number) => Array.from({ length: to - from + 1 }, (_, index) => `${from + index} ${lane}`);
      let lane = first;
      while (cells(lane).some((cell) => taken.has(cell))) lane++;
      for (const cell of cells(lane)) taken.add(cell);
      lanes = Math.max(lanes, lane + 1);
      return lane;
    };
    /** Places a scene and everything that follows it on the usual way, up to one that has its place already. */
    const placeLine = (id: string, fromRow: number, firstLane: number): number => {
      const line = [id];
      let end: string | null = null;
      for (let at = id; ; ) {
        const next = ahead(at).find(({ way }) => way === 'next')?.to;
        if (next === undefined) break;
        if (placed.has(next)) {
          end = next;
          break;
        }
        line.push(next);
        at = next;
      }
      const lane = takeLane(fromRow, end ? rowOf.get(end)! - 1 : rowOf.get(line.at(-1)!)!, firstLane);
      for (const one of line) placed.set(one, { scene: scenes.get(one)!, row: rowOf.get(one)!, lane, reached });
      return lane;
    };
    placeLine(rootId, rows, 0);
    // Branches of branches come after them, because the map of places grows while one walks through it.
    for (const [id, place] of placed) {
      if (!rowOf.has(id)) continue;
      for (const { way, to } of ways.get(id)!) {
        const isBack = back.has(keyOf(id, way));
        let { lane } = place;
        if (way === 'hard') {
          if (to === null || isBack) lane = takeLane(place.row, place.row, place.lane + 1);
          else if (placed.has(to)) lane = takeLane(place.row, rowOf.get(to)! - 1, place.lane + 1);
          else lane = placeLine(to, place.row, place.lane + 1);
        }
        lines.push({ from: id, way, to, lane, back: isBack });
      }
    }
    rows = Math.max(...rowOf.values()) + 1;
  };

  if (scenes.has(story.startId)) addPart(story.startId, true);
  // What nobody reaches stands below. Scenes that others lead to come with those.
  const targets = new Set([...ways.values()].flatMap((all) => all.map(({ to }) => to)));
  for (const wantsRoot of [true, false]) {
    for (const { id } of story.scenes) if (!placed.has(id) && (!wantsRoot || !targets.has(id))) addPart(id, false);
  }
  return { scenes: [...placed.values()].sort((a, b) => a.row - b.row || a.lane - b.lane), ways: lines, rows, lanes };
}

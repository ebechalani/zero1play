// When the friend writes a sign for everybody to see, this says how far it is after so many milliseconds.
import { isDot, type Track } from './track.ts';

/** Milliseconds to look up before it begins. */
const LOOKING_UP = 500;
/** Everything is written within so many. Then the name is said, and the player goes on a moment later, however slow the rest is. */
const LONGEST = 4500;
/** Before every stroke the ball rests as long as it would need for so many units. So a dot is seen as well. */
const REST = 30;
/** In calm mode nothing moves, and a stroke grows by so many units at a time. */
const LEAP = 45;

export interface Written {
  stroke: number;
  /** Counted in points of the track. */
  at: number;
}

/** Goes on from where the child is. `pace` is in units a second, and a long way is faster, so that it ends in time. */
export function solutionOf(tracks: readonly Track[], stroke: number, at: number, pace: number, isCalm: boolean): (time: number) => Written {
  const parts = tracks.slice(stroke).map((track, i) => ({ track, from: i === 0 ? at : 0 }));
  const needs = parts.map(({ track, from }) => REST + Math.max(0, (track.points.length - 1 - from) * track.step));
  const all = needs.reduce((sum, need) => sum + need, 0);
  const duration = Math.min(LONGEST, (all / pace) * 1000);
  return (time) => {
    const share = Math.max(0, time - LOOKING_UP) / duration;
    if (share >= 1) return { stroke: tracks.length, at: 0 };
    let gone = share * all;
    const i = needs.findIndex((need) => {
      if (gone < need) return true;
      gone -= need;
      return false;
    });
    const { track, from } = parts[i];
    const way = Math.max(0, gone - REST);
    return { stroke: stroke + i, at: isDot(track) ? 0 : from + (isCalm ? Math.floor(way / LEAP) * LEAP : way) / track.step };
  };
}

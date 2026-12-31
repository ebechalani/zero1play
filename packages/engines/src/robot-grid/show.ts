// How fast a solution is built and walked, because the player leaves it on the screen only for a while.

/** One bead, and one step of the robot, at normal speed. All of them together take at most so long. */
const BEAD = { usual: 260, all: 1300 } as const;
const STEP = { usual: 420, all: 4200 } as const;
/** The robot waits a little before the first step, and a whole one after the last. */
const WAITS = 1.4;
/** Before the first bead, and between the last one and the robot. */
const BEFORE = 300;
const AFTER = 250;

/** Milliseconds: from bead to bead, until the robot sets off, and for each of his steps. The first bead comes at `first`. */
export function showTimes({ beads, steps, speed }: { beads: number; steps: number; speed: number }) {
  const gap = Math.min(BEAD.usual / speed, BEAD.all / Math.max(1, beads));
  return { first: BEFORE, gap, start: BEFORE + beads * gap + AFTER, pace: Math.min(STEP.usual / speed, STEP.all / (steps + WAITS)) };
}

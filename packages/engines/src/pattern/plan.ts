// How big everything gets, and where the words go for those who want to see them.
import type { Size, StageEnv } from '@zero1/engine-sdk';
import { planTable, type TablePlan } from './layout.ts';
import { letterings, type Lettering } from './words.ts';

/** Around the table, for rings and signs of the outer beads. */
export const EDGE = 12;

export interface StagePlan extends TablePlan {
  /** Null when nobody asked for them, and when there is no room. */
  words: Lettering | null;
}

interface Names {
  onString: readonly string[];
  onChoices: readonly string[];
}

/** Null as long as there is no room at all. */
export function planStage(size: Size, { onString, onChoices }: Names, { lang, scale, showWords }: Pick<StageEnv, 'lang' | 'scale' | 'showWords'>): StagePlan | null {
  const room = { width: size.width - 2 * EDGE, height: size.height - 2 * EDGE };
  const wish = { cells: onString.length, choices: onChoices.length, scale };
  if (showWords) {
    const plans = letterings(room, scale, onString, onChoices, lang).flatMap((words): StagePlan[] => {
      const plan = planTable(room, { ...wish, words });
      return plan ? [{ ...plan, words }] : [];
    });
    // The nicest way to write them may cost a little, but not much.
    const best = Math.max(...plans.map(({ score }) => score));
    const nicest = plans.find(({ score }) => score > best * 0.8);
    if (nicest) return nicest;
  }
  const plan = planTable(room, wish);
  return plan && { ...plan, words: null };
}

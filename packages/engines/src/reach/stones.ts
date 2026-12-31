// Two stones and a sign melt into one stone. Which ones can, and which way leads to a number.

export const SIGNS = ['plus', 'minus', 'times', 'divided'] as const;
export type Sign = (typeof SIGNS)[number];
export const SIGN: Record<Sign, string> = { plus: '+', minus: '−', times: '×', divided: '÷' };

/** What does not melt. `turned`: it does the other way round. */
export type Refusal = 'turned' | 'leftOver' | 'byZero' | 'tooBig';
/** More digits would not fit on a stone. */
export const HEAVIEST = 999;

/** Only whole numbers, and nothing below zero. */
export function melt(a: number, sign: Sign, b: number): number | Refusal {
  const sum = a + b;
  if (sign === 'plus') return sum > HEAVIEST ? 'tooBig' : sum;
  if (sign === 'minus') return a < b ? 'turned' : a - b;
  if (sign === 'times') return a * b > HEAVIEST ? 'tooBig' : a * b;
  if (b === 0) return 'byZero';
  if (a % b === 0) return a / b;
  return a > 0 && b % a === 0 ? 'turned' : 'leftOver';
}

export interface Step {
  a: number;
  sign: Sign;
  b: number;
  result: number;
}

export interface Task {
  goal: number;
  signs: readonly Sign[];
  /** Every stone has to be used, exactly once. */
  all: boolean;
}

/** Changes nothing, such as "times one". Nobody needs it for a goal where stones may be left over. */
const isIdle = ({ a, b, result }: Step) => result === 0 || result === a || result === b;

function search(values: readonly number[], task: Task, steps: number, failed: Set<string>): Step[] | null {
  const key = `${steps}:${[...values].sort((a, b) => a - b).join()}`;
  if (failed.has(key)) return null;
  const isLast = task.all ? values.length === 2 : steps === 1;
  for (let i = 0; i < values.length; i++) {
    for (let j = i + 1; j < values.length; j++) {
      // What can be taken away or divided works with the larger one first.
      const [large, small] = values[i] >= values[j] ? [values[i], values[j]] : [values[j], values[i]];
      for (const sign of task.signs) {
        const [a, b] = sign === 'divided' && small === 0 ? [small, large] : [large, small];
        const result = melt(a, sign, b);
        if (typeof result !== 'number') continue;
        const step = { a, sign, b, result };
        if (result === task.goal && (isLast || !task.all)) return [step];
        if (isLast || (!task.all && isIdle(step))) continue;
        const way = search([...values.filter((_, k) => k !== i && k !== j), result], task, steps - 1, failed);
        if (way) return [step, ...way];
      }
    }
  }
  failed.add(key);
  return null;
}

/** The shortest way to the goal, or null when there is none. Looks at every combination, at most `most` steps long. */
export function solve(values: readonly number[], task: Task, most = values.length - 1): Step[] | null {
  for (let steps = task.all ? values.length - 1 : 1; steps <= Math.min(most, values.length - 1); steps++) {
    const way = search(values, task, steps, new Set());
    if (way) return way;
  }
  return null;
}

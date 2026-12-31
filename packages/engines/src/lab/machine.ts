// A small world that children set going: what can be touched, what happens then, and the way to the goal.

/**
 * `did`: something moved. `same`: it is already as the child wants it. `no`: that cannot happen in the
 * real world, and `news` says why.
 */
export type Answer = 'did' | 'same' | 'no';

export interface Step<State> {
  state: State;
  answer: Answer;
  /** Names the sentence that tells what happened. */
  news: string;
}

export interface Machine<State> {
  start: State;
  /** Everything that can be touched now. */
  actions(state: State): string[];
  act(state: State, action: string): Step<State>;
  isDone(state: State): boolean;
  /** Short name of a state. Two states that need the same steps may share it. */
  key(state: State): string;
}

export interface Guide<State> {
  /** Steps that are still needed. Infinity when there is no way. */
  distance(state: State): number;
  /** The next step of a shortest way, and null at the end. */
  next(state: State): string | null;
  /** The whole way. */
  way(state: State): string[];
}

/** Knows the shortest way from every state that can be reached. */
export function guideOf<State>(machine: Machine<State>): Guide<State> {
  const from = new Map<string, string[]>();
  const steps = new Map<string, number>();
  let open: State[] = [machine.start];
  from.set(machine.key(machine.start), []);
  let done: string[] = [];
  while (open.length > 0) {
    const found: State[] = [];
    for (const state of open) {
      const key = machine.key(state);
      if (machine.isDone(state)) {
        done.push(key);
        continue;
      }
      for (const action of machine.actions(state)) {
        const step = machine.act(state, action);
        if (step.answer !== 'did') continue;
        const next = machine.key(step.state);
        const known = from.get(next);
        if (known) known.push(key);
        else {
          from.set(next, [key]);
          found.push(step.state);
        }
      }
    }
    open = found;
  }
  // Backwards from every end.
  for (const key of done) steps.set(key, 0);
  for (let distance = 1; done.length > 0; distance++) {
    const before: string[] = [];
    for (const key of done) {
      for (const earlier of from.get(key)!) {
        if (steps.has(earlier)) continue;
        steps.set(earlier, distance);
        before.push(earlier);
      }
    }
    done = before;
  }

  const distance = (state: State) => steps.get(machine.key(state)) ?? Infinity;
  const next = (state: State) => {
    if (machine.isDone(state)) return null;
    const left = distance(state);
    return machine.actions(state).find((action) => {
      const step = machine.act(state, action);
      return step.answer === 'did' && distance(step.state) < left;
    }) ?? null;
  };
  return {
    distance,
    next,
    way(state) {
      const way: string[] = [];
      for (let now = state, action = next(now); action !== null; now = machine.act(now, action).state, action = next(now)) way.push(action);
      return way;
    },
  };
}

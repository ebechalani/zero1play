import type { FootballConfig } from './logic.ts';

export type Outcome = 'goal' | 'caught';

/** The shots of the game that is being played. A stage only lives for one round, but its configuration stays the same object for all of them. */
const games = new WeakMap<FootballConfig, Outcome[]>();

/** The shots before this round. Whatever came later belonged to another game. */
export function shotsBefore(config: FootballConfig, round: number): Outcome[] {
  const shots = (games.get(config) ?? []).slice(0, round);
  games.set(config, shots);
  return shots;
}

export function book(config: FootballConfig, round: number, outcome: Outcome): void {
  games.set(config, Object.assign([...(games.get(config) ?? [])], { [round]: outcome }));
}

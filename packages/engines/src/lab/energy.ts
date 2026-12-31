// Light for a small town. Electricity cannot be used before it is made, and what is made has to match what is used.
import type { Rng } from '@zero1/core';
import type { Answer, Machine, Step } from './machine.ts';

export type Time = 'day' | 'evening' | 'night';

/** One part of the day: how much the sun and the wind can give, in little suns. */
export interface Hours {
  time: Time;
  sun: number;
  wind: number;
}

export interface EnergyRound {
  scene: 'energy';
  task: EnergyTask;
  guide: boolean;
  hours: Hours[];
  /** What there is besides the town. */
  solar: boolean;
  turbine: boolean;
  dam: boolean;
  battery: boolean;
  houses: number;
  start: Omit<EnergyState, 'hour'>;
}

/** `empty` → `filling` (needs what is left over) → `full` (the next part of the day) → `giving`. */
export type Battery = 'empty' | 'filling' | 'full' | 'giving';

export interface EnergyState {
  hour: number;
  /** The transformer sends the electricity into the town. */
  line: boolean;
  solar: boolean;
  turbine: boolean;
  /** Open gates of the dam, 0 to `MOST_WATER`. */
  water: number;
  battery: Battery;
  lit: boolean[];
}

export const ENERGY_TASKS = ['wind', 'sun', 'pair', 'mix', 'clouds', 'evening', 'calm', 'store', 'whole-day'] as const;
export type EnergyTask = (typeof ENERGY_TASKS)[number];

export const MOST_WATER = 3;
/** What the battery takes, and gives back later. */
export const STORED = 2;
/** The most little suns that a column has to show. */
export const MOST_SUNS = 11;

/** When it is dark, every house needs its lamps as well. At night most of them are off again. */
export const needAt = (time: Time) => (time === 'evening' ? 2 : 1);

export const madeIn = ({ hours }: Pick<EnergyRound, 'hours'>, { hour, solar, turbine, water, battery }: EnergyState) =>
  (solar ? hours[hour].sun : 0) + (turbine ? hours[hour].wind : 0) + water + (battery === 'giving' ? STORED : 0);
export const usedIn = ({ hours }: Pick<EnergyRound, 'hours'>, { hour, lit, battery }: EnergyState) =>
  lit.filter(Boolean).length * needAt(hours[hour].time) + (battery === 'filling' ? STORED : 0);

export function energyMachine(round: Omit<EnergyRound, 'scene' | 'task' | 'guide'>): Machine<EnergyState> {
  const { hours, houses, solar, turbine, dam, battery } = round;
  const isBalanced = (state: EnergyState) => state.lit.every(Boolean) && madeIn(round, state) === usedIn(round, state);

  /** Nobody can use what is not there: the battery stops filling, and then the lights go out, one house after the other. */
  function settle(state: EnergyState): EnergyState {
    const now = { ...state, lit: [...state.lit] };
    if (now.battery === 'filling' && usedIn(round, now) > madeIn(round, now)) now.battery = 'empty';
    for (let i = houses - 1; i >= 0 && usedIn(round, now) > madeIn(round, now); i--) now.lit[i] = false;
    return now;
  }

  const act = (state: EnergyState, action: string): Step<EnergyState> => {
    const { hour } = state;
    const step = (patch: Partial<EnergyState>, answer: Answer, news: string) => {
      const next = settle({ ...state, ...patch });
      if (answer !== 'did' || patch.hour !== undefined) return { state: next, answer, news };
      const isDark = next.lit.some((lit, i) => !lit && state.lit[i]);
      if (isDark || !next.lit.every(Boolean)) return { state: next, answer, news: isDark ? 'dark' : news };
      // Everybody has light. Now the two sides have to match.
      const isMore = madeIn(round, next) > usedIn(round, next);
      return { state: next, answer, news: isMore ? 'tooMuch' : next.hour < hours.length - 1 ? 'match' : news };
    };
    const no = (news: string) => step({}, 'no', news);
    const [kind, name] = action.split('-');
    switch (kind) {
      case 'solar':
        if (hours[hour].sun === 0) return no(hours[hour].time === 'day' ? 'noSun' : 'sunset');
        return step({ solar: !state.solar }, 'did', state.solar ? 'off' : 'solar');
      case 'turbine':
        if (hours[hour].wind === 0) return no('noWind');
        return step({ turbine: !state.turbine }, 'did', state.turbine ? 'off' : 'turbine');
      case 'more':
        return state.water === MOST_WATER ? no('mostWater') : step({ water: state.water + 1 }, 'did', 'dam');
      case 'less':
        return state.water === 0 ? no('noWater') : step({ water: state.water - 1 }, 'did', 'lessWater');
      case 'line':
        return state.line ? step({}, 'same', 'lineOn') : step({ line: true }, 'did', 'line');
      case 'battery':
        if (state.battery === 'filling') return step({ battery: 'empty' }, 'did', 'off');
        if (state.battery === 'giving') return step({ battery: 'full' }, 'did', 'off');
        if (state.battery === 'full') return step({ battery: 'giving' }, 'did', 'giving');
        return madeIn(round, state) - usedIn(round, state) < STORED ? no('nothingLeft') : step({ battery: 'filling' }, 'did', 'filling');
      case 'clock': {
        // A day has to work before it can go on. Whoever sits in the dark in the evening tries another day.
        if (hour === 0 && !isBalanced(state)) return no('notYet');
        const next = isBalanced(state) && hour < hours.length - 1 ? hour + 1 : 0;
        const store: Battery = state.battery === 'filling' ? 'full' : state.battery === 'giving' ? 'empty' : state.battery;
        return step({ hour: next, battery: store }, 'did', next === 0 ? 'morning' : hours[next].time);
      }
      default: {
        const at = Number(name);
        if (state.lit[at]) return step({}, 'same', 'hasLight');
        if (!state.line) return no('noLine');
        if (madeIn(round, state) - usedIn(round, state) < needAt(hours[hour].time)) return no('few');
        return step({ lit: state.lit.map((lit, i) => lit || i === at) }, 'did', 'light');
      }
    }
  };

  return {
    start: settle({ hour: 0, ...round.start }),
    actions: () => [
      ...(solar ? ['solar'] : []),
      ...(turbine ? ['turbine'] : []),
      ...(dam ? ['more', 'less'] : []),
      'line',
      ...(battery ? ['battery'] : []),
      ...(hours.length > 1 ? ['clock'] : []),
      ...Array.from({ length: houses }, (_, i) => `house-${i}`),
    ],
    act,
    isDone: (state) => state.hour === hours.length - 1 && isBalanced(state),
    // Houses are alike, so it only matters how many have light.
    key: ({ hour, line, solar, turbine, water, battery, lit }) => `${hour}${Number(line)}${Number(solar)}${Number(turbine)}${water}${battery}${lit.filter(Boolean).length}`,
  };
}

/* ---------- Tasks ---------- */

type Plan = Omit<EnergyRound, 'scene' | 'task' | 'guide'>;
const OFF = { line: true, solar: false, turbine: false, water: 0, battery: 'empty' as Battery };
const dark = (houses: number) => Array.from({ length: houses }, () => false);
const bright = (houses: number) => Array.from({ length: houses }, () => true);
const NOTHING = { solar: false, turbine: false, dam: false, battery: false };

const PLANS: Record<EnergyTask, (rng: Rng) => Plan> = {
  wind: (rng) => {
    const houses = rng.int(2, 3);
    return { ...NOTHING, turbine: true, houses, hours: [{ time: 'day', sun: 0, wind: houses }], start: { ...OFF, line: false, lit: dark(houses) } };
  },
  sun: () => ({ ...NOTHING, solar: true, houses: 3, hours: [{ time: 'day', sun: 3, wind: 0 }], start: { ...OFF, line: false, lit: dark(3) } }),
  pair: (rng) => {
    const sun = rng.int(1, 3);
    return { ...NOTHING, solar: true, turbine: true, houses: 4, hours: [{ time: 'day', sun, wind: 4 - sun }], start: { ...OFF, line: false, lit: dark(4) } };
  },
  // Three to choose from, and all together would be too much.
  mix: (rng) => {
    const sun = rng.int(2, 3);
    return { ...NOTHING, solar: true, turbine: true, dam: true, houses: 4, hours: [{ time: 'day', sun, wind: rng.int(sun === 3 ? 2 : 1, 3) }], start: { ...OFF, lit: dark(4) } };
  },
  clouds: (rng) => ({ ...NOTHING, solar: true, turbine: true, dam: true, houses: 4, hours: [{ time: 'day', sun: rng.int(0, 1), wind: 2 }], start: { ...OFF, solar: true, lit: bright(4) } }),
  evening: () => ({ ...NOTHING, solar: true, turbine: true, dam: true, houses: 3, hours: [{ time: 'day', sun: 3, wind: 3 }, { time: 'evening', sun: 0, wind: 3 }], start: { ...OFF, lit: dark(3) } }),
  calm: (rng) => {
    const sun = rng.int(0, 1);
    const houses = sun === 1 ? 3 : 2;
    return { solar: true, turbine: true, dam: true, battery: true, houses, hours: [{ time: 'evening', sun, wind: 0 }], start: { ...OFF, turbine: true, battery: 'full', lit: bright(houses) } };
  },
  store: (rng) => {
    const wind = rng.int(1, 2);
    return { solar: true, turbine: true, dam: true, battery: true, houses: 3, hours: [{ time: 'day', sun: rng.int(3, 4), wind }, { time: 'evening', sun: 0, wind: 1 }], start: { ...OFF, lit: dark(3) } };
  },
  // In the evening the battery is needed, so at night the wind and the water have to match exactly.
  'whole-day': (rng) => ({
    solar: true, turbine: true, dam: true, battery: true, houses: 4,
    hours: [{ time: 'day', sun: rng.int(3, 4), wind: 2 }, { time: 'evening', sun: 0, wind: 3 }, { time: 'night', sun: 0, wind: rng.pick([1, 2, 4]) }],
    start: { ...OFF, lit: dark(4) },
  }),
};

/** The numbers differ from game to game, and every one of them has a way to the light. */
export function planEnergy(task: EnergyTask, guide: boolean, rng: Rng): EnergyRound {
  return { scene: 'energy', task, guide, ...PLANS[task](rng) };
}

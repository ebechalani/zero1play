// The journey of water. One drop stands for all the water that is on its way.
import type { Answer, Machine, Step } from './machine.ts';

export type DropPlace = 'sea' | 'cloud-sea' | 'cloud-field' | 'cloud-peak' | 'snow' | 'field' | 'lake' | 'tower' | 'drain';
export type Wish = 'flowers' | 'wash' | 'back';

export interface WaterRound {
  scene: 'water';
  task: WaterTask;
  /** The next thing glows. */
  guide: boolean;
  /** So cold high up that it snows there. */
  cold: boolean;
  start: DropPlace;
  sun: boolean;
  wishes: Wish[];
}

export interface WaterState {
  drop: DropPlace;
  /** The sun is awake. */
  sun: boolean;
  /** What has come true. */
  got: Wish[];
}

type Plan = Pick<WaterRound, 'cold' | 'start' | 'sun' | 'wishes'>;
export const WATER_TASKS = ['flowers', 'journey', 'frost', 'shower', 'both', 'thaw', 'again'] as const;
export type WaterTask = (typeof WATER_TASKS)[number];

/** Several beginnings for a task, so that it is a new one when it comes back. */
export const WATER_PLANS: Record<WaterTask, Plan[]> = {
  flowers: [{ cold: false, start: 'sea', sun: false, wishes: ['flowers'] }],
  journey: [{ cold: false, start: 'sea', sun: false, wishes: ['wash', 'back'] }],
  frost: [{ cold: true, start: 'sea', sun: false, wishes: ['wash', 'back'] }],
  shower: [
    { cold: false, start: 'cloud-field', sun: true, wishes: ['wash'] },
    { cold: false, start: 'field', sun: true, wishes: ['wash'] },
    { cold: false, start: 'cloud-sea', sun: true, wishes: ['wash'] },
  ],
  both: [
    { cold: false, start: 'sea', sun: true, wishes: ['flowers', 'wash'] },
    { cold: true, start: 'sea', sun: false, wishes: ['flowers', 'wash'] },
  ],
  thaw: [{ cold: true, start: 'snow', sun: false, wishes: ['wash', 'flowers'] }],
  again: [
    { cold: false, start: 'drain', sun: true, wishes: ['wash'] },
    { cold: true, start: 'drain', sun: true, wishes: ['wash'] },
  ],
};

const CLOUDS: DropPlace[] = ['cloud-sea', 'cloud-field', 'cloud-peak'];
export const isCloud = (drop: DropPlace) => CLOUDS.includes(drop);

export function waterMachine({ cold, start, sun, wishes }: Plan): Machine<WaterState> {
  const step = (state: WaterState, answer: Answer, news: string): Step<WaterState> => ({ state, answer, news });
  const moved = (state: WaterState, drop: DropPlace, news: string, wish?: Wish) =>
    step({ ...state, drop, got: wish && !state.got.includes(wish) ? [...state.got, wish] : state.got }, 'did', news);
  return {
    start: { drop: start, sun, got: [] },
    actions: ({ drop }) => ['sun', 'wind', ...(isCloud(drop) ? ['cloud'] : []), 'pump', 'shower', 'works'],
    act(state, action) {
      const { drop } = state;
      const no = (news: string) => step(state, 'no', news);
      switch (action) {
        case 'sun': {
          const awake = { ...state, sun: true };
          if (drop === 'sea') return moved(awake, 'cloud-sea', 'rise');
          if (drop === 'field') return moved(awake, 'cloud-field', 'plants');
          if (drop === 'snow') return moved(awake, 'lake', 'melt');
          return state.sun ? step(state, 'same', 'shining') : step(awake, 'did', 'awake');
        }
        case 'wind':
          if (!isCloud(drop)) return no('noCloud');
          if (drop === 'cloud-peak') return no('held');
          return drop === 'cloud-sea' ? moved(state, 'cloud-field', 'overField') : moved(state, 'cloud-peak', 'overPeak');
        case 'cloud':
          if (drop === 'cloud-sea') return moved(state, 'sea', 'rainSea');
          if (drop === 'cloud-field') return moved(state, 'field', 'rainField', 'flowers');
          return cold ? moved(state, 'snow', 'snow') : moved(state, 'lake', 'rainPeak');
        case 'pump':
          return drop === 'lake' ? moved(state, 'tower', 'pump') : no(drop === 'tower' ? 'towerFull' : 'noLake');
        case 'shower':
          return drop === 'tower' ? moved(state, 'drain', 'shower', 'wash') : no('noTower');
        default:
          return drop === 'drain' ? moved(state, 'sea', 'clean', 'back') : no('noUsed');
      }
    },
    isDone: ({ got }) => wishes.every((wish) => got.includes(wish)),
    key: ({ drop, sun, got }) => `${drop} ${sun} ${[...got].sort().join()}`,
  };
}

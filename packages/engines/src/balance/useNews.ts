// What the ball meets, told to the player: sounds, faces, answers for the stars, and the end of the round.
import { useEffect, useRef, type Dispatch, type RefObject, type SetStateAction } from 'react';
import type { StageApi, StageEnv } from '@zero1/engine-sdk';
import { useLocale, useT } from '@zero1/i18n';
import type { Mood } from './Ball.tsx';
import type { BalanceRound } from './logic.ts';
import { S } from './strings.ts';
import type { Happening, World } from './world.ts';

export interface Shown {
  found: number;
  flag: number | null;
  isOpen: boolean;
  mood: Mood;
  isOver: boolean;
}

interface NewsOptions {
  round: BalanceRound;
  env: StageEnv;
  api: StageApi;
  numbers: RefObject<HTMLDivElement | null>;
  goal: RefObject<HTMLElement | null>;
  ball: RefObject<HTMLDivElement | null>;
  setShown: Dispatch<SetStateAction<Shown>>;
}

/** Seconds between two knocks. A ball that lies at a wall is quiet. */
const QUIET = 0.12;
/** The laugh of the ball: note, and seconds after it popped up. */
const GIGGLE = [[79, 0], [84, 0.11], [81, 0.22], [86, 0.33], [84, 0.46], [88, 0.57]] as const;

export function useNews({ round: { row, spots }, env, api, numbers, goal, ball, setShown }: NewsOptions): (news: Happening, world: World) => void {
  const t = useT();
  const { n } = useLocale();
  const knocked = useRef(-1);
  /** Wrong numbers that were counted already. A ball that rolls to and fro makes one mistake, not twenty. */
  const counted = useRef(new Set<string>());
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const running = timers.current;
    return () => running.forEach(clearTimeout);
  }, []);
  const show = (patch: Partial<Shown>) => setShown((before) => ({ ...before, ...patch }));
  const isRoll = row.length === 0;
  const later = (seconds: number, act: () => void) => timers.current.push(setTimeout(act, (seconds * 1000) / env.speed));
  const valueAt = (spot: number) => row[spots.indexOf(spot)]!;

  return (news, world) => {
    switch (news.type) {
      case 'bump': {
        if (world.time - knocked.current < QUIET) return;
        knocked.current = world.time;
        return api.note(52 + Math.round(news.force * 2), { instrument: 'woodblock', seconds: 0.1, volume: Math.min(0.6, 0.08 + news.force * 0.12) });
      }
      case 'fall':
      case 'splash': {
        show({ mood: 'surprised' });
        // The ball slides down, one note after the other.
        [76, 72, 67, 60].forEach((pitch, i) => later(i * 0.08, () => api.note(pitch, { instrument: 'marimba', seconds: 0.15, volume: 0.6 })));
        if (news.type === 'splash') api.sfx('whoosh');
        if (!isRoll || world.falls > 2) return api.mascot('surprised', 1200);
        // One star for a round without any fall, one more when there was not more than one.
        return api.attempt({ question: world.falls === 1 ? 'no fall' : 'one fall', correct: false });
      }
      case 'back':
        show({ mood: 'laughing' });
        api.announce(t(S.fell));
        GIGGLE.forEach(([pitch, seconds]) => later(seconds, () => api.note(pitch, { instrument: 'kalimba', seconds: 0.12, volume: 0.55 })));
        return later(1.1, () => setShown((before) => (before.mood === 'laughing' && !before.isOver ? { ...before, mood: 'happy' } : before)));
      case 'flag':
        show({ flag: news.index });
        api.sfx('collect');
        return api.announce(t(S.flag));
      case 'number': {
        const value = valueAt(news.spot);
        show({ found: world.found });
        api.attempt({ question: `number ${value}`, correct: true });
        api.sparkle(numbers.current?.children[world.found - 1] ?? null);
        api.announce(t(S.found, { n: n(value) }));
        return void api.say(String(value));
      }
      case 'wrong': {
        const value = valueAt(news.spot);
        const tile = numbers.current?.children[spots.indexOf(news.spot)]?.firstElementChild;
        if (!env.reducedMotion) tile?.animate([{ transform: 'none' }, { transform: 'translateX(-12%) rotate(-8deg)' }, { transform: 'translateX(12%) rotate(8deg)' }, { transform: 'translateX(-7%) rotate(-5deg)' }, { transform: 'none' }], { duration: 480 / env.speed });
        const mistake = `${world.found} ${news.spot}`;
        if (counted.current.has(mistake)) api.sfx('bump');
        else api.attempt({ question: `number ${row[world.found]}`, correct: false });
        counted.current.add(mistake);
        return api.announce(t(S.wrong, { n: n(value) }));
      }
      case 'open':
        show({ isOpen: true });
        api.sfx('unlock');
        return api.announce(t(S.open));
      case 'arrive':
        show({ mood: 'laughing' });
        if (isRoll) {
          api.attempt({ question: 'flag', correct: true });
          if (world.falls < 1) api.attempt({ question: 'no fall', correct: true });
          if (world.falls < 2) api.attempt({ question: 'one fall', correct: true });
        }
        api.markSolved();
        api.sparkle(goal.current ?? ball.current);
        return api.announce(t(S.arrived));
      case 'done':
        show({ isOver: true });
        return api.complete();
    }
  };
}

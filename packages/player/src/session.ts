// The rules of playing one activity. No React and no DOM, so every rule can be tested.
import {
  createRng,
  nowIso,
  planActivity,
  type Activity,
  type Difficulty,
  type EngineRegistry,
  type Help,
  type Lang,
  type Library,
  type Numerals,
  type PlayResult,
  type SessionSnapshot,
} from '@zero1/core';
import type { AttemptReport } from '@zero1/engine-sdk';
import { createStore, type StoreApi } from 'zustand/vanilla';

/** After this many hints in a round, asking for help shows the answer. */
export const HINTS_BEFORE_ANSWER = 2;

export type Phase =
  /** The child is solving a round. */
  | 'playing'
  /** The answer is being shown because it was too hard. */
  | 'answer'
  /** The round is solved and celebrated. */
  | 'solved'
  | 'finished';

export interface GameState {
  phase: Phase;
  roundIndex: number;
  roundCount: number;
  /** Goes up with every hint in this round. */
  hint: number;
  /** Mistakes in this round. */
  roundMistakes: number;
  /** Right answers in this round. */
  roundRight: number;
  /** Everything in this round is right. Its last word may still have to be heard before the praise. */
  roundSolved: boolean;
  paused: boolean;
  /** Goes up when the game starts again, so the stage starts from scratch as well. */
  run: number;
  /** Rounds in which the answer had to be shown. */
  shown: number[];
  firstTry: number;
  questions: number;
  mistakes: number;
  hints: number;
  missed: string[];
  /** The activity ended because its time was over. */
  timeUp: boolean;
}

export interface GameOptions {
  activity: Activity;
  engines: EngineRegistry;
  library: Pick<Library, 'resource' | 'catalog'>;
  lang: Lang;
  numerals: Numerals;
  difficulty: Difficulty;
  /** Continue here. Ignored when the activity has changed since. */
  resume?: SessionSnapshot | null;
  /** A whole class plays together: no time limit, no limit of attempts, and the teacher decides when to go on. */
  relaxed?: boolean;
  /** Milliseconds that only go forward. */
  clock?: () => number;
  seed?: number;
}

export interface Game extends StoreApi<GameState> {
  /** Complete engine configuration. */
  readonly config: unknown;
  /** The rounds of the current run. */
  rounds(): readonly unknown[];
  readonly difficulty: Difficulty;
  /** How this game can help. */
  readonly helps: Help;
  /** Does it ask something that has an answer? A goal or a painted picture has none, and gets other praise. */
  readonly asks: boolean;
  /** What the stage reports. Returns whether it counted, so the player only reacts to answers that did. */
  attempt(report: AttemptReport): 'first-try' | 'correct' | 'retry' | 'ignored';
  /** Everything in the round is right. From here on nothing can be lost any more, and no help is needed. */
  markSolved(): void;
  /** The round is over, and can be celebrated. */
  complete(): void;
  /** From a solved round, or a shown answer, to the next one. */
  next(): void;
  /** Jumps to a round. For teachers who present. */
  goTo(roundIndex: number): void;
  /** Hints first, the answer in the end, unless there is none. Returns what the child gets. */
  help(): 'hint' | 'answer' | null;
  showAnswer(): void;
  /** Several reasons can pause the game at once. It goes on when none is left. */
  pause(reason: string): void;
  resume(reason: string): void;
  /** Plays from the beginning, with new rounds. */
  restart(): void;
  /** Active time so far, without pauses. */
  elapsed(): number;
  /** Null without a time limit. */
  timeLeft(): number | null;
  /** Ends the game when the time is over. Call it regularly. */
  checkTime(): void;
  snapshot(): SessionSnapshot;
  result(): PlayResult;
}

/** Is this round solved, or was its answer shown? */
const isRoundOver = ({ phase, roundSolved }: GameState) => phase !== 'finished' && (roundSolved || phase === 'answer');
/** The same for the last round: whatever happens now, the child has played the whole game. */
export const isGameOver = (state: GameState) => isRoundOver(state) && state.roundIndex + 1 >= state.roundCount;

const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0] >>> 1;

export function createGame(options: GameOptions): Game {
  const { activity, engines, library, lang, numerals, relaxed = false, clock = () => performance.now() } = options;
  const saved = options.resume?.activityId === activity.id && options.resume.activityVersion === activity.version ? options.resume : null;
  const difficulty = saved?.difficulty ?? options.difficulty;
  const { rules } = activity;

  let seed = saved?.seed ?? options.seed ?? newSeed();
  const plan = () => planActivity(activity, engines, library, { lang, numerals, difficulty, seed });
  const first = plan();
  const canHelp = first.engine.help?.(first.config) ?? 'answer';
  const helps = rules.hints ? canHelp : 'none';
  let rounds = first.rounds;
  let startedAt = saved?.startedAt ?? nowIso();
  /** Questions of this round that were answered already. */
  let asked = new Set<string>();
  let solved = new Set<number>();
  const pausedBy = new Set<string>();
  let activeMs = saved?.elapsedMs ?? 0;
  let since: number | null = null;

  const fresh = (): Omit<GameState, 'run'> => ({
    phase: 'playing', roundIndex: 0, roundCount: rounds.length, hint: 0, roundMistakes: 0, roundRight: 0, roundSolved: false, paused: pausedBy.size > 0,
    shown: [], firstTry: 0, questions: 0, mistakes: 0, hints: 0, missed: [], timeUp: false,
  });
  // A saved position past the end cannot happen unless the content changed; then the last round is played again.
  const startIndex = saved ? Math.min(saved.roundIndex, rounds.length - 1) : 0;
  for (let i = 0; i < startIndex; i++) solved.add(i);
  const store = createStore<GameState>(() => ({
    ...fresh(),
    run: 0,
    roundIndex: Math.max(0, startIndex),
    ...(saved ? { firstTry: saved.firstTry, questions: saved.questions, mistakes: saved.mistakes, hints: saved.hints, missed: saved.missed } : {}),
  }));
  const get = store.getState;
  const set = store.setState;

  const running = () => pausedBy.size === 0 && get().phase !== 'finished';
  /** Books the time since the last change and starts or stops the clock. */
  const book = () => {
    const now = clock();
    if (since !== null) activeMs += Math.max(0, now - since);
    since = running() ? now : null;
  };
  book();

  const enter = (roundIndex: number) => {
    asked = new Set();
    set({ phase: 'playing', roundIndex, hint: 0, roundMistakes: 0, roundRight: 0, roundSolved: false });
  };
  const finish = (timeUp = false) => {
    book();
    set({ phase: 'finished', timeUp });
    since = null;
  };

  const game: Omit<Game, keyof StoreApi<GameState>> = {
    config: first.config,
    difficulty,
    helps,
    asks: canHelp === 'answer',
    rounds: () => rounds,
    attempt({ question, correct, resourceId }) {
      const state = get();
      if (state.phase !== 'playing' || state.paused) return 'ignored';
      const isFirst = !asked.has(question);
      asked.add(question);
      const next: Partial<GameState> = {};
      if (isFirst) next.questions = state.questions + 1;
      if (correct) {
        if (isFirst) next.firstTry = state.firstTry + 1;
        set({ ...next, roundRight: state.roundRight + 1 });
        return isFirst ? 'first-try' : 'correct';
      }
      if (isFirst && resourceId && !state.missed.includes(resourceId)) next.missed = [...state.missed, resourceId];
      set({ ...next, mistakes: state.mistakes + 1, roundMistakes: state.roundMistakes + 1 });
      if (!relaxed && rules.attemptsPerRound !== null && state.roundMistakes + 1 >= rules.attemptsPerRound) game.showAnswer();
      return 'retry';
    },
    markSolved() {
      if (get().phase !== 'playing') return;
      solved.add(get().roundIndex);
      set({ roundSolved: true });
    },
    complete() {
      if (get().phase !== 'playing') return;
      game.markSolved();
      set({ phase: 'solved' });
    },
    next() {
      if (!isRoundOver(get())) return;
      if (isGameOver(get())) finish();
      else enter(get().roundIndex + 1);
    },
    goTo(roundIndex) {
      if (roundIndex < 0 || roundIndex >= get().roundCount || get().phase === 'finished') return;
      enter(roundIndex);
    },
    help() {
      const { phase, roundSolved, paused, hint, hints } = get();
      if (phase !== 'playing' || roundSolved || paused || helps === 'none') return null;
      if (helps === 'answer' && hint >= HINTS_BEFORE_ANSWER) {
        game.showAnswer();
        return 'answer';
      }
      set({ hint: hint + 1, hints: hints + 1 });
      return 'hint';
    },
    showAnswer() {
      const state = get();
      if (state.phase !== 'playing' || state.roundSolved) return;
      set({
        phase: 'answer',
        shown: [...new Set([...state.shown, state.roundIndex])],
        // A round nobody tried still counts as a question that was not solved alone.
        questions: asked.size === 0 ? state.questions + 1 : state.questions,
      });
    },
    pause(reason) {
      pausedBy.add(reason);
      book();
      set({ paused: true });
    },
    resume(reason) {
      if (!pausedBy.delete(reason) || pausedBy.size > 0) return;
      book();
      set({ paused: false });
    },
    restart() {
      seed = newSeed();
      rounds = plan().rounds;
      startedAt = nowIso();
      asked = new Set();
      solved = new Set();
      activeMs = 0;
      since = null;
      set({ ...fresh(), run: get().run + 1 });
      book();
    },
    elapsed: () => activeMs + (since === null ? 0 : Math.max(0, clock() - since)),
    timeLeft: () => (relaxed || rules.timeLimitSec === null ? null : Math.max(0, rules.timeLimitSec * 1000 - game.elapsed())),
    checkTime() {
      // Whoever has solved everything was in time, even when the praise takes longer than that.
      if (get().phase !== 'finished' && game.timeLeft() === 0) finish(!isGameOver(get()));
    },
    snapshot() {
      const state = get();
      const { roundIndex, firstTry, questions, mistakes, hints, missed } = state;
      return {
        activityId: activity.id,
        activityVersion: activity.version,
        seed,
        difficulty,
        // A solved round is behind the child, even while it is still being celebrated.
        roundIndex: isRoundOver(state) ? roundIndex + 1 : roundIndex,
        startedAt,
        elapsedMs: Math.round(game.elapsed()),
        firstTry, questions, mistakes, hints, missed,
      };
    },
    result() {
      const { phase, firstTry, questions, mistakes, hints, missed } = get();
      return {
        activity, difficulty, startedAt,
        durationMs: Math.round(game.elapsed()),
        completed: phase === 'finished' || isGameOver(get()),
        rounds: solved.size,
        firstTry, questions, mistakes, hints, missed,
      };
    },
  };
  return Object.assign(store, game);
}

/** Same choice for the same moment of the same game, so nothing jumps when React renders twice. */
export const pickStable = <T,>(items: readonly T[], seed: number): T => items[createRng(seed).int(0, items.length - 1)];

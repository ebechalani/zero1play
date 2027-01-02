import { EMPTY_CATALOG, zActivity, type Activity, type EngineLogic, type EngineRegistry } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { createGame, type GameOptions } from './session.ts';

const text = { en: 'x', fr: 'x', ar: 'x' };
const engine = {
  id: 'memory', version: '1.0.0', name: text, description: text,
  schema: z.object({ rounds: z.number().default(3) }),
  createConfig: () => ({ rounds: 3 }), instructions: () => text, resourceIds: () => [], slots: [], settings: [],
  validate: () => [], suggest: () => ({ ideas: [], missing: [] }),
  plan: (config: { rounds: number }, { rng }: { rng: { int(a: number, b: number): number } }) => Array.from({ length: config.rounds }, () => rng.int(1, 1e6)),
} as unknown as EngineLogic;
const engines: EngineRegistry = { memory: engine };
const activity = (rules: Partial<Activity['rules']> = {}): Activity =>
  zActivity.parse({
    schema: 1, id: 'a', version: 2, engine: { id: 'memory', version: '1.0.0' }, title: text, config: {}, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
    rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6, ...rules },
  });
function play(options: Partial<GameOptions> = {}) {
  let now = 0;
  const game = createGame({ activity: activity(), engines, library: { catalog: EMPTY_CATALOG, resource: () => undefined }, lang: 'en', numerals: 'western', difficulty: 1, seed: 5, clock: () => now, ...options });
  return { game, wait: (ms: number) => void (now += ms) };
}

describe('a game', () => {
  it('goes from round to round and ends', () => {
    const { game } = play();
    expect(game.getState()).toMatchObject({ phase: 'playing', roundIndex: 0, roundCount: 3 });
    for (let round = 0; round < 3; round++) {
      expect(game.getState().roundIndex).toBe(round);
      expect(game.attempt({ question: 'q', correct: true })).toBe('first-try');
      game.complete();
      expect(game.getState().phase).toBe('solved');
      game.next();
    }
    expect(game.getState().phase).toBe('finished');
    expect(game.result()).toMatchObject({ completed: true, rounds: 3, firstTry: 3, questions: 3, mistakes: 0 });
  });
  it('counts only the first answer to a question as first try, and remembers what was hard', () => {
    const { game } = play();
    expect(game.attempt({ question: 'cow', correct: false, resourceId: 'cow' })).toBe('retry');
    expect(game.attempt({ question: 'cow', correct: false, resourceId: 'cow' })).toBe('retry');
    expect(game.attempt({ question: 'cow', correct: true, resourceId: 'cow' })).toBe('correct');
    expect(game.attempt({ question: 'hen', correct: true, resourceId: 'hen' })).toBe('first-try');
    expect(game.result()).toMatchObject({ questions: 2, firstTry: 1, mistakes: 2, missed: ['cow'], completed: false });
  });
  it('asks the same question again in the next round', () => {
    const { game } = play();
    game.attempt({ question: 'q', correct: true });
    game.complete();
    game.next();
    expect(game.attempt({ question: 'q', correct: true })).toBe('first-try');
  });
  it('ignores input while the round is celebrated, paused or over', () => {
    const { game } = play();
    game.pause('menu');
    expect(game.attempt({ question: 'q', correct: false })).toBe('ignored');
    expect(game.help()).toBeNull();
    game.resume('menu');
    game.complete();
    game.complete();
    expect(game.attempt({ question: 'q', correct: false })).toBe('ignored');
    expect(game.result()).toMatchObject({ mistakes: 0, rounds: 1 });
  });
  it('gives two hints, then shows the answer', () => {
    const { game } = play();
    expect([game.help(), game.help(), game.help(), game.help()]).toEqual(['hint', 'hint', 'answer', null]);
    expect(game.getState()).toMatchObject({ phase: 'answer', hints: 2, questions: 1, firstTry: 0, shown: [0] });
    game.next();
    expect(game.getState()).toMatchObject({ phase: 'playing', roundIndex: 1, hint: 0 });
    expect(game.result().rounds).toBe(0);
  });
  it('knows whether there is an answer, also without hints', () => {
    const skill = { ...engine, help: () => 'tips' } as unknown as EngineLogic;
    const kinds = [engine, skill].flatMap((one) => [true, false].map((hints) => play({ activity: activity({ hints }), engines: { memory: one } }).game));
    expect(kinds.map(({ helps, asks }) => [helps, asks])).toEqual([['answer', true], ['none', true], ['tips', false], ['none', false]]);
  });
  it('gives no hints when the teacher switched them off', () => {
    expect(play({ activity: activity({ hints: false }) }).game.help()).toBeNull();
  });
  it('shows the answer after too many attempts, unless a class plays together', () => {
    const limited = activity({ attemptsPerRound: 2 });
    const { game } = play({ activity: limited });
    game.attempt({ question: 'q', correct: false });
    expect(game.getState().phase).toBe('playing');
    game.attempt({ question: 'q', correct: false });
    expect(game.getState()).toMatchObject({ phase: 'answer', questions: 1 });
    const { game: together } = play({ activity: limited, relaxed: true });
    for (let i = 0; i < 5; i++) together.attempt({ question: 'q', correct: false });
    expect(together.getState().phase).toBe('playing');
    // A match that was lost is over as well, and has no answer.
    const { game: match } = play({ activity: limited });
    match.markSolved();
    for (const question of ['not-lost', 'won']) match.attempt({ question, correct: false });
    match.complete();
    expect(match.getState()).toMatchObject({ phase: 'solved', shown: [], mistakes: 2 });
  });
  it('measures active time only, whatever the reasons for a pause', () => {
    const { game, wait } = play();
    wait(1000);
    game.pause('menu');
    game.pause('hidden');
    wait(5000);
    game.resume('menu');
    wait(5000);
    expect(game.getState().paused).toBe(true);
    game.resume('hidden');
    game.resume('hidden');
    wait(500);
    expect(game.elapsed()).toBe(1500);
    expect(game.getState().paused).toBe(false);
  });
  it('ends kindly when the time is over', () => {
    const { game, wait } = play({ activity: activity({ timeLimitSec: 10 }) });
    game.complete();
    game.next();
    wait(9000);
    game.checkTime();
    expect(game.timeLeft()).toBe(1000);
    expect(game.getState().phase).toBe('playing');
    wait(2000);
    game.checkTime();
    expect(game.getState()).toMatchObject({ phase: 'finished', timeUp: true });
    expect(game.result()).toMatchObject({ completed: true, rounds: 1, durationMs: 11000 });
    expect(play({ activity: activity({ timeLimitSec: 10 }), relaxed: true }).game.timeLeft()).toBeNull();
  });
  it('has solved a round as soon as everything is right, although its last word is still being said', () => {
    const { game } = play();
    game.attempt({ question: 'q', correct: true });
    game.markSolved();
    expect(game.getState()).toMatchObject({ phase: 'playing', roundIndex: 0 });
    expect(game.help()).toBeNull();
    game.showAnswer();
    expect(game.getState()).toMatchObject({ phase: 'playing', shown: [], hints: 0 });
    // Whoever leaves now does not play it again.
    expect(game.snapshot().roundIndex).toBe(1);
    expect(game.result().completed).toBe(false);
    game.complete();
    game.next();
    expect(game.getState()).toMatchObject({ phase: 'playing', roundIndex: 1, roundSolved: false });
    expect(game.snapshot().roundIndex).toBe(1);
    game.next();
    expect(game.getState().roundIndex).toBe(1);

    game.goTo(2);
    game.markSolved();
    // After the last round only the praise is missing.
    expect(game.result()).toMatchObject({ completed: true, rounds: 2 });
    game.next();
    expect(game.getState().phase).toBe('finished');
    expect(game.result()).toMatchObject({ completed: true, rounds: 2 });
  });
  it('knows no time limit for the praise at the end', () => {
    const { game, wait } = play({ activity: activity({ timeLimitSec: 10, rounds: 1 }) });
    game.markSolved();
    wait(11_000);
    game.checkTime();
    expect(game.getState()).toMatchObject({ phase: 'finished', timeUp: false });
  });
  it('continues exactly where the child stopped', () => {
    const { game, wait } = play();
    game.attempt({ question: 'q', correct: false, resourceId: 'cow' });
    wait(2000);
    game.complete();
    const saved = game.snapshot();
    expect(saved).toMatchObject({ roundIndex: 1, elapsedMs: 2000, mistakes: 1, difficulty: 1 });
    const { game: later } = play({ resume: JSON.parse(JSON.stringify(saved)), difficulty: 3, seed: 99 });
    expect(later.rounds()).toEqual(game.rounds());
    expect(later.difficulty).toBe(1);
    expect(later.getState()).toMatchObject({ roundIndex: 1, mistakes: 1, questions: 1, missed: ['cow'] });
    expect(later.elapsed()).toBe(2000);
    later.complete();
    expect(later.result().rounds).toBe(2);
  });
  it('starts afresh when the activity has changed', () => {
    const saved = { ...play().game.snapshot(), roundIndex: 2, activityVersion: 1 };
    expect(play({ resume: saved }).game.getState().roundIndex).toBe(0);
    const beyond = { ...play().game.snapshot(), roundIndex: 40 };
    expect(play({ resume: beyond }).game.getState().roundIndex).toBe(2);
  });
  it('starts again with new rounds and empty counters', () => {
    const { game, wait } = play();
    const before = game.rounds();
    wait(3000);
    game.attempt({ question: 'q', correct: false, resourceId: 'cow' });
    game.restart();
    expect(game.getState()).toMatchObject({ run: 1, phase: 'playing', mistakes: 0, missed: [], roundIndex: 0 });
    expect(game.rounds()).not.toEqual(before);
    expect(game.elapsed()).toBe(0);
  });
  it('lets a teacher jump between rounds', () => {
    const { game } = play({ relaxed: true });
    game.goTo(2);
    expect(game.getState().roundIndex).toBe(2);
    game.goTo(7);
    game.goTo(-1);
    expect(game.getState().roundIndex).toBe(2);
  });
  it('uses the number of rounds the teacher chose', () => {
    expect(play({ activity: activity({ rounds: 7 }) }).game.getState().roundCount).toBe(7);
  });
});

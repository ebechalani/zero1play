import { describe, expect, it } from 'vitest';
import type { Activity } from '../schema/index.ts';
import { createActivity, freezeActivity } from './activity.ts';
import { CATALOG, counting, ENGINES, library, memory, NOW, pick, resource } from './fixtures.ts';
import { ActivityUnplayable, checkActivity, planActivity, type PlanOptions } from './play.ts';

const make = (engine: typeof counting | typeof memory, ids: string[], changes: Partial<Activity> = {}): Activity => ({
  ...createActivity({ engine, resources: pick(...ids), catalog: CATALOG, lang: 'en', now: NOW, id: 'act_1' }),
  ...changes,
});
const cows = make(counting, ['cow', 'hen']);
const madeWith = (version: string, config: Activity['config'] = cows.config) => ({ ...cows, engine: { id: 'counting', version }, config });
const options: PlanOptions = { lang: 'en', numerals: 'western', difficulty: 1, seed: 7 };
const plan = (activity: Activity, changes: Partial<PlanOptions> = {}, from = library()) => planActivity(activity, ENGINES, from, { ...options, ...changes });
const withRounds = (activity: Activity, rounds: number | null): Activity => ({ ...activity, rules: { ...activity.rules, rounds } });

describe('planActivity', () => {
  it('returns the complete configuration and the rounds of the level', () => {
    const { config, rounds } = plan({ ...cows, config: { objects: ['cow'], junk: true } });
    expect(config).toEqual({ objects: ['cow'], max: 5, rounds: { 1: 3, 2: 4, 3: 5 } });
    expect(rounds).toHaveLength(3);
    expect(plan(cows, { difficulty: 3 }).rounds).toHaveLength(5);
  });
  it('plans the same rounds for the same seed, and others for another one', () => {
    expect(plan(cows)).toEqual(plan(cows));
    expect(plan(cows, { seed: 8 }).rounds).not.toEqual(plan(cows).rounds);
  });
  it('meets the number of rounds in the rules, whatever the engine plans', () => {
    expect(plan(withRounds(cows, 2)).rounds).toHaveLength(2);
    expect(plan(withRounds(cows, 8)).rounds).toHaveLength(8);
    const pairs = plan(withRounds(make(memory, ['cow', 'hen', 'horse', 'tiger']), 4)).rounds;
    expect(pairs).toHaveLength(4);
    expect(new Set(pairs.map((round) => JSON.stringify(round))).size).toBeGreaterThan(1);
  });
  it('returns no rounds when there is nothing to play with', () => {
    expect(plan(make(counting, [])).rounds).toEqual([]);
    expect(plan(withRounds(make(counting, []), 5)).rounds).toEqual([]);
  });
  it('prefers the frozen copies of the activity, and plays when the library is empty', () => {
    const frozen = freezeActivity(cows, library(), ENGINES);
    expect(plan(frozen, {}, library([]))).toEqual(plan(cows));
    expect(plan(cows, {}, library([])).rounds).toEqual([]);
  });
  it('upgrades activities from older versions without touching the original', () => {
    const old = madeWith('1.4.0', { things: ['cow'] });
    expect(plan(old).config).toMatchObject({ objects: ['cow'] });
    expect(old.config).toEqual({ things: ['cow'] });
  });
  it('plays slightly newer content when it understands it', () => {
    expect(plan(madeWith('2.9.0')).rounds).toHaveLength(3);
  });
  it('refuses kindly what this app cannot play', () => {
    const issueOf = (activity: Activity) => {
      try {
        plan(activity);
      } catch (error) {
        return error instanceof ActivityUnplayable ? error.issue.message.en : error;
      }
      return 'played';
    };
    expect(issueOf(madeWith('3.0.0'))).toContain('newer version');
    expect(issueOf({ ...cows, engine: { id: 'teleport', version: '1.0.0' } })).toContain('newer version');
    expect(issueOf({ ...cows, engine: { id: 'constructor', version: '1.0.0' } })).toContain('newer version');
    expect(issueOf(madeWith('2.9.0', { objects: 'cow' }))).toContain('newer version');
    expect(issueOf(madeWith('2.1.0', { objects: 'cow' }))).toContain('damaged');
    expect(issueOf(madeWith('1.0.0', { things: { evil: true } }))).toContain('damaged');
  });
});

describe('checkActivity', () => {
  const check = (activity: Activity, from = library()) => checkActivity(activity, from, ENGINES);
  const texts = (activity: Activity, from = library()) => check(activity, from).map((issue) => `${issue.level}: ${issue.message.en}`);

  it('has nothing to say about a good activity', () => {
    expect(check(cows)).toEqual([]);
  });
  it('reports content that cannot be read, and nothing else then', () => {
    expect(texts(madeWith('2.1.0', {}))).toEqual(['error: The content of this activity is damaged and cannot be read.']);
    expect(texts({ ...cows, engine: { id: 'teleport', version: '1.0.0' }, title: {} })).toEqual(['error: This activity needs a newer version of Zero1 Play.']);
  });
  it('asks for a title', () => {
    expect(texts({ ...cows, title: { en: ' ' } })).toEqual(['error: Give the activity a title.']);
  });
  it('tells once what the engine finds in several languages', () => {
    expect(check(make(counting, []))).toEqual([{ level: 'error', slotId: 'objects', message: { en: 'Add something to count.' } }]);
  });
  it('asks for every language that the activity offers', () => {
    const drone = resource('drone', 'Drone', '', '', 'vehicles');
    const activity = { ...cows, config: { objects: ['drone'] } };
    expect(texts(activity, library([...pick('farm-scene'), drone]))).toEqual(['warning: No name in fr', 'warning: No name in ar']);
    expect(texts({ ...activity, languages: ['en'] }, library([...pick('farm-scene'), drone]))).toEqual([]);
  });
  it('only informs about problems at other levels, and only when the activity can reach them', () => {
    const pairs = make(memory, ['cow', 'hen', 'horse', 'tiger']);
    expect(texts(pairs)).toEqual(['warning: Add 6 pictures.']);
    expect(texts({ ...pairs, adaptive: false })).toEqual([]);
    expect(texts({ ...pairs, difficulty: 3 })).toEqual(['error: Add 6 pictures.']);
  });
  it('names pictures, backgrounds and characters that are gone, unless a frozen copy exists', () => {
    const activity = { ...cows, scene: { ...cows.scene, characterId: 'fox' } };
    const left = library(pick('hen'));
    expect(check(activity, left).map((issue) => [issue.level, issue.resourceId])).toEqual([['warning', 'cow'], ['warning', 'farm-scene'], ['warning', 'fox']]);
    expect(check(freezeActivity(activity, library(), ENGINES), left)).toEqual([]);
  });
  it('knows that the mascots are always there', () => {
    expect(check({ ...cows, scene: { ...cows.scene, characterId: 'zero' } })).toEqual([]);
  });
  it('notices when the engine finds no problem but cannot build a round either', () => {
    expect(texts(cows, library([])).at(0)).toBe('error: There is not enough here to play with yet. Add more pictures.');
    const broken = { ...ENGINES, counting: { ...counting, plan: () => { throw new Error('bug'); } } };
    expect(checkActivity(cows, library(), broken)[0]).toMatchObject({ level: 'error' });
  });
});

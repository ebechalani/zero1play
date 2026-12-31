import { describe, expect, it } from 'vitest';
import type { Activity, Attempt } from '../schema/index.ts';
import { createRng } from '../util/rng.ts';
import { activity, daysAgo, NOW, play, profile, session, worlds } from './fixtures.ts';
import { recommend, type RecommendInput, type Suggestion } from './recommend.ts';

const suggest = (activities: Activity[], more: Partial<RecommendInput> = {}) =>
  recommend({ activities, attempts: [], sessions: [], profile: profile(), catalog: { worlds: [] }, now: NOW, ...more });
const ids = (list: Suggestion[]) => list.map((one) => one.activityId);
const kinds = (list: Suggestion[]) => list.map((one) => one.kind);

describe('recommend', () => {
  it('has nothing to say without activities', () => {
    expect(suggest([])).toEqual([]);
    expect(suggest([], { attempts: [play('deleted')], sessions: [session(activity('deleted'))], profile: profile({ age: 5 }) })).toEqual([]);
  });

  describe('for a new child', () => {
    it('opens every world with its first activity, in the order of the map', () => {
      const list = [
        activity('b2', { worldId: 'b', order: 2, engine: 'sorting' }),
        activity('b1', { worldId: 'b', order: 1, engine: 'counting' }),
        activity('a1', { worldId: 'a', order: 1 }),
        activity('a2', { worldId: 'a', order: 2, difficulty: 2 }),
      ];
      const result = suggest(list, { catalog: worlds('a', 'b') });
      expect(ids(result)).toEqual(['a1', 'b1', 'a2', 'b2']);
      expect(result[2]).toEqual({ activityId: 'a2', kind: 'next', difficulty: 2 });
    });
    it('keeps the final activity of a world back until the rest is done', () => {
      const list = [activity('final', { worldId: 'a', mastery: true, difficulty: 3 }), activity('a1', { worldId: 'a' }), activity('a2', { worldId: 'a' })];
      expect(ids(suggest(list))).toEqual(['a1', 'a2']);
      const done = [play(list[1], { right: 4 }), play(list[2], { right: 4 })];
      expect(suggest(list, { attempts: done })[0]).toEqual({ activityId: 'final', kind: 'challenge', difficulty: 3 });
    });
  });

  describe('unfinished activities', () => {
    const [one, two, three] = ['one', 'two', 'three'].map((id) => activity(id, { engine: id }));
    it('come first, the latest one leading, at the level they were started with', () => {
      const result = suggest([one, two, three], { sessions: [session(one, { ago: 3 }), session(three, { ago: 1, level: 3 })] });
      expect(result.slice(0, 2)).toEqual([
        { activityId: 'three', kind: 'continue', difficulty: 3 },
        { activityId: 'one', kind: 'continue', difficulty: 1 },
      ]);
      expect(result[2]).toMatchObject({ activityId: 'two', kind: 'next' });
    });
    it('are not offered when they cannot be continued', () => {
      const sessions = [
        session(one, { profileId: 'sam' }),
        session(two, { activityVersion: 7 }),
        session(three, { ago: 2 }),
        session(activity('deleted')),
      ];
      expect(kinds(suggest([one, two, three], { sessions, attempts: [play(three, { ago: 1, right: 4 })] }))).toEqual(['next', 'next', 'review']);
    });
  });

  describe('after a struggle', () => {
    const hard = activity('hard', { skills: ['add'], difficulty: 2 });
    const easier = activity('easier', { skills: ['add'], difficulty: 1, engine: 'counting' });
    const other = activity('other', { skills: ['read'], engine: 'sorting' });
    it('offers the same activity one level easier', () => {
      expect(suggest([other, hard], { attempts: [play(hard, { right: 1, level: 2 })] })[0]).toEqual({ activityId: 'hard', kind: 'practice', difficulty: 1 });
    });
    it('offers another activity with the same skill when it cannot get easier', () => {
      expect(suggest([other, hard, easier], { attempts: [play(hard, { right: 1, level: 1 })] })[0]).toMatchObject({ activityId: 'easier', kind: 'practice' });
      const fixed = activity('fixed', { ...hard, id: 'fixed', engine: 'memory', adaptive: false });
      expect(suggest([other, fixed, easier], { attempts: [play(fixed, { right: 1, level: 2 })] })[0]).toMatchObject({ activityId: 'easier', kind: 'practice' });
    });
    it('offers the activity itself when nothing else trains the skill', () => {
      expect(suggest([other, hard], { attempts: [play(hard, { right: 1, level: 1 })] })[0]).toEqual({ activityId: 'hard', kind: 'practice', difficulty: 1 });
    });
    it('stops once it went well', () => {
      const attempts = [play(hard, { right: 1, level: 1, ago: 1 }), play(hard, { right: 4, level: 1 })];
      expect(kinds(suggest([hard, other], { attempts }))).not.toContain('practice');
    });
  });

  describe('fading skills', () => {
    const known = activity('known', { skills: ['count'] });
    const fresh = activity('fresh', { engine: 'sorting', skills: ['read'] });
    const review = (...ago: number[]) => suggest([known, fresh], { attempts: ago.map((days) => play(known, { ago: days, right: 4 })) })[0];
    it('come back after a while, and later each time they went well', () => {
      expect(review(1).kind).toBe('next');
      expect(review(3)).toMatchObject({ activityId: 'known', kind: 'review' });
      expect(review(6, 3).kind).toBe('next');
      expect(review(9, 6)).toMatchObject({ activityId: 'known', kind: 'review' });
      expect(review(40, 30, 20, 15).kind).toBe('next');
    });
    it('start with the most overdue one, using the activity that was not seen for longest', () => {
      const again = activity('again', { engine: 'pattern', skills: ['count'] });
      const colours = activity('colours', { engine: 'counting', skills: ['colour'] });
      const attempts = [play(again, { ago: 30, right: 4 }), play(known, { ago: 29.9, right: 4 }), play(colours, { ago: 60, right: 4 })];
      expect(suggest([known, fresh, again, colours], { attempts }).filter((one) => one.kind === 'review').map((one) => one.activityId)).toEqual(['colours', 'again', 'known']);
    });
    it('are reviewed with a new activity when the old one was deleted', () => {
      const sameSkill = activity('same-skill', { skills: ['count'] });
      expect(suggest([fresh, sameSkill], { attempts: [play(known, { ago: 5 })] })[0]).toMatchObject({ activityId: 'same-skill', kind: 'review' });
    });
  });

  describe('challenges', () => {
    const game = activity('game');
    it('raise the level after an easy play', () => {
      expect(suggest([game], { attempts: [play(game)] })).toEqual([{ activityId: 'game', kind: 'challenge', difficulty: 2 }]);
    });
    it('are not offered at the top, for fixed levels, or against the wish of a grown-up', () => {
      expect(kinds(suggest([game], { attempts: [play(game, { level: 3 })] }))).toEqual(['review']);
      const fixed = activity('game', { adaptive: false });
      expect(suggest([fixed], { attempts: [play(fixed)] })).toEqual([{ activityId: 'game', kind: 'review', difficulty: 1 }]);
      expect(suggest([game], { attempts: [play(game)], profile: profile({ level: 1 }) })).toEqual([{ activityId: 'game', kind: 'review', difficulty: 1 }]);
    });
    it('wait for more proof where the next level went badly before', () => {
      const failed = play(game, { ago: 5, level: 2, right: 0 });
      expect(suggest([game], { attempts: [failed, play(game, { ago: 4 })] })[0].kind).toBe('review');
      expect(suggest([game], { attempts: [failed, ...[4, 3, 2].map((ago) => play(game, { ago }))] })[0]).toMatchObject({ kind: 'challenge', difficulty: 2 });
    });
  });

  describe('what suits the child', () => {
    it('is chosen by age, or as near to it as possible', () => {
      const small = activity('small', { ageRange: [3, 5] });
      const big = activity('big', { ageRange: [6, 8] });
      const forAge = (age: number | null) => ids(suggest([small, big], { profile: profile({ age }) }));
      expect(forAge(4)).toEqual(['small']);
      expect(forAge(8)).toEqual(['big']);
      expect(forAge(12)).toEqual(['big']);
      expect(forAge(null)).toEqual(['small', 'big']);
    });
    it('is offered in the language of the child', () => {
      const list = [activity('arabic', { languages: ['ar'] }), activity('both', { languages: ['ar', 'fr'] })];
      expect(ids(suggest(list, { profile: profile({ lang: 'fr' }) }))).toEqual(['both']);
      expect(ids(suggest(list))).toHaveLength(2);
    });
    it('is published, and not in a closed world. Unknown worlds do not hide anything', () => {
      const catalog = worlds('open', 'closed');
      catalog.worlds[1].enabled = false;
      const list = [
        activity('draft', { status: 'draft' }),
        activity('hidden', { status: 'hidden' }),
        activity('closed', { worldId: 'closed' }),
        activity('unknown', { worldId: 'gone' }),
        activity('open', { worldId: 'open' }),
      ];
      expect(ids(suggest(list, { catalog, sessions: [session(list[2])] }))).toEqual(['open', 'unknown']);
    });
    it('stays in the world the child is in, then shows what a grown-up made here', () => {
      const list = [
        activity('a1', { worldId: 'a', engine: 'one' }),
        activity('b1', { worldId: 'b', engine: 'two' }),
        activity('b2', { worldId: 'b', order: 1, engine: 'three' }),
        activity('teacher', { origin: 'teacher', engine: 'four' }),
      ];
      const result = suggest(list, { catalog: worlds('a', 'b'), attempts: [play(list[1], { right: 4 })] });
      expect(ids(result)).toEqual(['b2', 'teacher', 'a1', 'b1']);
    });
    it('uses the level of the grown-up everywhere, also in a game that was already started', () => {
      const [one, two] = [activity('one'), activity('two')];
      const result = suggest([one, two], { profile: profile({ level: 3 }), sessions: [session(two, { level: 1 })] });
      expect(result.map((entry) => [entry.activityId, entry.difficulty])).toEqual([
        ['two', 3],
        ['one', 3],
      ]);
    });
  });

  it('never suggests three games of the same engine in a row while there is a choice', () => {
    const list = [
      ...['m1', 'm2', 'm3', 'm4'].map((id, order) => activity(id, { order })),
      activity('s1', { engine: 'sorting', order: 9 }),
      activity('c1', { engine: 'counting', order: 10 }),
    ];
    expect(ids(suggest(list))).toEqual(['m1', 'm2', 's1', 'm3', 'm4', 'c1']);
    expect(ids(suggest(list.slice(0, 4)))).toEqual(['m1', 'm2', 'm3', 'm4']);
  });

  it('mixes the reasons, so that care, news and challenges all get a turn', () => {
    const list = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => activity(id, { engine: id, skills: [id], difficulty: 2 }));
    const attempts = [play(list[0], { ago: 20, level: 2, right: 4 }), play(list[1], { ago: 1, level: 2, right: 0 }), play(list[2], { level: 2 })];
    expect(suggest(list, { attempts }).map(({ activityId, kind }) => `${kind} ${activityId}`)).toEqual([
      'practice b',
      'review a',
      'next d',
      'challenge c',
      'next e',
      'next f',
    ]);
  });

  it('keeps its promises for any history', () => {
    const rng = createRng(20);
    for (let run = 0; run < 150; run++) {
      const list = Array.from({ length: rng.int(0, 14) }, (_, index) =>
        activity(`x${index}`, {
          engine: rng.pick(['memory', 'sorting', 'counting']),
          worldId: rng.pick(['a', 'b', null]),
          skills: rng.sample(['s', 't', 'u'], rng.int(0, 2)),
          difficulty: rng.pick([1, 2, 3]),
          mastery: rng.next() < 0.1,
          adaptive: rng.next() < 0.8,
          ageRange: rng.pick([[3, 5], [4, 8], [7, 12]]),
        }),
      );
      const attempts: Attempt[] = list.length === 0 ? [] : Array.from({ length: rng.int(0, 40) }, () =>
        play(rng.pick(list), { ago: rng.int(0, 60), right: rng.int(0, 5), level: rng.pick([1, 2, 3]), hints: rng.int(0, 3), completed: rng.next() < 0.8 }),
      );
      const sessions = list.filter(() => rng.next() < 0.2).map((one) => session(one, { ago: rng.int(0, 9) }));
      const child = profile({ age: rng.pick([null, 3, 6, 12]), level: rng.pick(['auto', 2]) });
      const input = { attempts, sessions, profile: child, catalog: worlds('a', 'b'), limit: 8 };
      const result = suggest(list, input);

      expect(suggest(list, input)).toEqual(result);
      expect(result.length).toBeLessThanOrEqual(8);
      expect(new Set(ids(result)).size).toBe(result.length);
      const engines = result.map((one) => list.find((other) => other.id === one.activityId)!.engine.id);
      engines.forEach((engine, index) => {
        if (index < 2 || engine !== engines[index - 1] || engine !== engines[index - 2]) return;
        expect(new Set(engines.slice(index)).size, 'a third game in a row only when no other kind is left').toBe(1);
      });
      if (child.level !== 'auto') for (const one of result) expect(one.difficulty).toBe(child.level);
    }
  });

  it('stays quick with years of history', () => {
    const list = Array.from({ length: 400 }, (_, index) => activity(`x${index}`, { skills: [`s${index % 40}`], worldId: `w${index % 12}` }));
    const attempts = Array.from({ length: 5000 }, (_, index) => play(list[(index * 7) % 300], { ago: index / 10, right: index % 6 }));
    const start = performance.now();
    expect(suggest(list, { attempts, now: daysAgo(0) })).toHaveLength(12);
    expect(performance.now() - start).toBeLessThan(1000);
  });
});

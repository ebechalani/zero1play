import { describe, expect, it } from 'vitest';
import { activity, catalog, play, worlds } from './fixtures.ts';
import { localDay, summarise } from './summary.ts';

const count = activity('count', { worldId: 'kingdom', skills: ['numbers'] });
const add = activity('add', { worldId: 'kingdom', skills: ['numbers', 'adding'] });
const read = activity('read', { worldId: 'forest', skills: ['words'], rules: { ...count.rules, scoring: 'none' } });
const map = catalog({ ...worlds('kingdom', 'forest'), skills: ['numbers', 'adding', 'words'].map((id) => ({ id, name: { en: id } })) });
/** A moment in the time zone of this computer, as the calendar shows it. */
const at = (day: number, hour = 12) => new Date(2026, 4, day, hour).toISOString();
const on = (day: number, hour?: number) => ({ startedAt: at(day, hour), finishedAt: at(day, hour) });

describe('summarise', () => {
  it('starts empty, without dividing by zero', () => {
    const summary = summarise({ attempts: [], activities: [count, read], catalog: map });
    expect(summary.totals).toEqual({ plays: 0, completed: 0, stars: 0, timeMs: 0, accuracy: null });
    expect(summary.worlds.map((world) => [world.worldId, world.completed, world.activities, world.stars, world.maxStars])).toEqual([
      ['kingdom', 0, 1, 0, 3],
      ['forest', 0, 1, 0, 1],
    ]);
    expect(summary).toMatchObject({ strongest: [], developing: [], missed: [], week: [] });
    expect(summarise({ attempts: [], activities: [], catalog: catalog() })).toMatchObject({ worlds: [], week: [] });
  });

  it('counts best stars, completion and time per world', () => {
    const attempts = [play(count, on(1)), play(count, { ...on(2), right: 1 }), play(add, { ...on(3), right: 3 }), play(add, { ...on(4), completed: false, right: 1, of: 2 })];
    const summary = summarise({ attempts, activities: [count, add, read], catalog: map });
    expect(summary.worlds[0]).toEqual({ worldId: 'kingdom', activities: 2, completed: 2, stars: 5, maxStars: 6, timeMs: 170_000, lastPlayedAt: at(4) });
    expect(summary.totals).toEqual({ plays: 4, completed: 2, stars: 5, timeMs: 170_000, accuracy: 10 / 17 });
  });

  it('keeps the results of deleted activities and unknown worlds in the totals, but not on the map', () => {
    const attempts = [play(activity('deleted', { worldId: 'kingdom' })), play(activity('lost', { worldId: 'atlantis' }))];
    const summary = summarise({ attempts, activities: [count], catalog: map });
    expect(summary.totals).toMatchObject({ completed: 2, stars: 6 });
    expect(summary.worlds.map((world) => world.stars)).toEqual([0, 0]);
  });
  it('gathers activities without a known world in one last row', () => {
    const lost = activity('lost', { worldId: 'atlantis' });
    const own = activity('own', { origin: 'teacher' });
    const draft = activity('draft', { worldId: 'forest', status: 'draft' });
    const rows = summarise({ attempts: [play(lost), play(own)], activities: [lost, own, draft], catalog: map }).worlds;
    expect(rows.map((world) => [world.worldId, world.activities, world.stars])).toEqual([['kingdom', 0, 0], ['forest', 0, 0], [null, 2, 6]]);
  });
  it('shows what a grown-up made in My Classroom, where children find it', () => {
    const rows = summarise({ attempts: [], activities: [activity('own')], catalog: catalog(worlds('kingdom', 'my-classroom')) }).worlds;
    expect(rows.map((world) => [world.worldId, world.activities])).toEqual([['kingdom', 0], ['my-classroom', 1]]);
  });
  it('gathers the games of a closed world in the last row, because they can still be played', () => {
    const closed = catalog(worlds('kingdom', 'forest'));
    closed.worlds[0].enabled = false;
    const rows = summarise({ attempts: [play(count)], activities: [count, read], catalog: closed }).worlds;
    expect(rows.map((world) => [world.worldId, world.stars])).toEqual([['forest', 0], [null, 3]]);
  });

  it('names strong and developing skills, each skill once', () => {
    const attempts = [1, 2, 3, 4].flatMap((day) => [play(count, on(day)), play(read, { ...on(day), right: 1 })]);
    const { strongest, developing } = summarise({ attempts, activities: [], catalog: map });
    expect(strongest.map((skill) => skill.skillId)).toEqual(['numbers']);
    expect(developing.map((skill) => skill.skillId)).toEqual(['words']);
  });

  it('lists what is often missed, until it was right again', () => {
    const attempts = [
      play(count, { ...on(1), missed: ['cow', 'hen', 'duck'] }),
      play(count, { ...on(2), missed: ['cow', 'duck', 'duck'] }),
      play(count, { ...on(3), missed: ['duck'] }),
      play(count, { ...on(4), missed: [], completed: false }),
      play(read, { ...on(5), missed: ['cow'] }),
    ];
    expect(summarise({ attempts, activities: [], catalog: map }).missed).toEqual([
      { resourceId: 'duck', times: 3, lastMissedAt: at(3) },
      { resourceId: 'cow', times: 3, lastMissedAt: at(5) },
    ]);
  });

  it('shows seven days, ending today or with the latest play', () => {
    const attempts = [play(count, on(9)), play(count, on(14, 8)), play(add, { ...on(14, 23), completed: false }), play(add, on(16))];
    const week = summarise({ attempts, activities: [], catalog: map, now: at(17) }).week;
    expect(week.map((day) => day.date)).toEqual(['2026-05-11', '2026-05-12', '2026-05-13', '2026-05-14', '2026-05-15', '2026-05-16', '2026-05-17']);
    expect(week[3]).toEqual({ date: '2026-05-14', plays: 2, completed: 1, timeMs: 100_000 });
    expect(week.reduce((sum, day) => sum + day.plays, 0)).toBe(3);
    expect(summarise({ attempts, activities: [], catalog: map }).week.at(-1)).toMatchObject({ date: '2026-05-16', plays: 1 });
  });
  it('is not thrown off by a damaged time', () => {
    const attempts = [{ ...play(count, on(2)), finishedAt: 'yesterday' }, play(count, on(3))];
    const summary = summarise({ attempts, activities: [count], catalog: map });
    expect(summary.totals.plays).toBe(2);
    expect(summary.worlds[0].lastPlayedAt).toBe(at(3));
    expect(summary.week.reduce((sum, day) => sum + day.plays, 0)).toBe(1);
    expect(summarise({ attempts: attempts.slice(0, 1), activities: [], catalog: map }).week).toEqual([]);
  });
  it('has seven different days also when the clocks change and the year ends', () => {
    for (const now of [new Date(2026, 2, 30, 1), new Date(2026, 9, 26, 0, 30), new Date(2027, 0, 2, 23, 59)]) {
      const week = summarise({ attempts: [], activities: [], catalog: map, now: now.toISOString() }).week;
      expect(new Set(week.map((day) => day.date)).size).toBe(7);
      expect(week.at(-1)!.date).toBe(localDay(now));
    }
  });
});

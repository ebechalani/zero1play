import { describe, expect, it } from 'vitest';
import type { AuditEntry } from '@zero1/core';
import { byDay, groupEntries, itemsOf, matchesFilter, releaseOf } from './events.ts';
import { sortFiles } from './files.ts';

/** Entries as the server gives them, newest first: "10:05 Eddy update resource sun". */
const log = (...lines: string[]): AuditEntry[] =>
  lines.map((line, i) => {
    const [time, who, action, kind, itemId, ...detail] = line.split(' ');
    return { id: String(i), at: `2026-05-0${time.length > 5 ? time[0] : 1}T${time.slice(-5)}:00.000Z`, who, action, kind: kind === '-' ? undefined : kind, itemId, detail: detail.join(' ') || undefined } as AuditEntry;
  });
const told = (entries: AuditEntry[]) => groupEntries(entries).map((event) => [event.who, event.action, event.kind, ...itemsOf(event)].filter(Boolean).join(' '));

describe('the log', () => {
  it('tells what somebody did in one go as one event', () => {
    expect(
      told(log('10:09 Eddy create resource moon', '10:08 Wissam update activity pairs', '10:05 Eddy create resource sun', '10:04 Eddy update resource cow', '10:03 Eddy update resource cow')),
    ).toEqual(['Eddy create resource moon sun', 'Wissam update activity pairs', 'Eddy update resource cow']);
  });

  it('begins again after a pause, however long the work took', () => {
    expect(told(log('10:25 Eddy create resource d', '10:16 Eddy create resource c', '10:07 Eddy create resource b', '09:50 Eddy create resource a'))).toEqual(['Eddy create resource d c b', 'Eddy create resource a']);
  });

  it('never mixes what was before a release with what came after it', () => {
    expect(told(log('10:03 Eddy update resource sun', '10:02 Wissam publish - - release 3', '10:01 Eddy update resource sun', '10:00 Wissam publish - - release 2'))).toEqual([
      'Eddy update resource sun', 'Wissam publish -', 'Eddy update resource sun', 'Wissam publish -',
    ]);
  });

  it('reads the numbers of releases', () => {
    expect(releaseOf('release 12')).toEqual({ release: 12, from: null });
    expect(releaseOf('release 7 from 3')).toEqual({ release: 7, from: 3 });
    expect(releaseOf(undefined)).toEqual({ release: null, from: null });
  });

  it('finds entries by person, kind and action, all together', () => {
    const [entry] = log('10:00 Eddy update resource sun');
    const all = { who: '', kind: '', action: '' };
    expect(matchesFilter(entry, all)).toBe(true);
    expect(matchesFilter(entry, { who: 'Eddy', kind: 'resource', action: 'update' })).toBe(true);
    for (const other of [{ who: 'Wissam' }, { kind: 'activity' }, { action: 'remove' }]) expect(matchesFilter(entry, { ...all, who: 'Eddy', ...other })).toBe(false);
  });

  it('is divided into days', () => {
    const events = log('2-08:00 Eddy sign-in', '1-22:00 Eddy sign-in', '1-07:00 Eddy sign-in');
    expect(byDay(events, (at) => at.slice(0, 10)).map(({ day, events: ofDay }) => [day, ofDay.length])).toEqual([['2026-05-02', 1], ['2026-05-01', 2]]);
  });
});

it('sorts files as people think of them, the largest first', () => {
  const byType = { 'image/svg+xml': { files: 3, bytes: 300 }, 'audio/wav': { files: 1, bytes: 500 }, 'audio/ogg': { files: 1, bytes: 100 }, 'image/png': { files: 2, bytes: 200 } };
  expect(sortFiles({ files: 7, bytes: 1100, byType }).map(({ icon, files, bytes }) => [icon, files, bytes])).toEqual([['sound', 2, 600], ['image', 3, 300], ['import', 2, 200]]);
});

import { ITEM_KINDS, type AuditEntry, type ItemKind } from '@zero1/core';

export type AuditAction = AuditEntry['action'];

/** What one person did in one go: "Eddy added 12 pictures". */
export interface LogEvent {
  /** The id of its newest entry. */
  id: string;
  at: string;
  who: string;
  action: AuditAction;
  kind?: ItemKind;
  /** Newest first. */
  entries: AuditEntry[];
}

/** Longer pauses than this start a new event. */
const PAUSE_MS = 10 * 60_000;

const isSoon = ({ entries }: LogEvent, at: string) => Date.parse(entries.at(-1)!.at) - Date.parse(at) <= PAUSE_MS;

const kindOf = ({ kind }: AuditEntry): ItemKind | undefined => ITEM_KINDS.find((known) => known === kind);

/**
 * Puts the entries together that belong together. Between two of them the same person
 * may have done something else, but nobody may have published: before and after a
 * release are different things.
 */
export function groupEntries(entries: readonly AuditEntry[]): LogEvent[] {
  const events: LogEvent[] = [];
  let open: LogEvent[] = [];
  for (const entry of entries) {
    const { id, at, who, action } = entry;
    const kind = kindOf(entry);
    const known = open.find((event) => event.who === who && event.action === action && event.kind === kind && isSoon(event, at));
    if (known) {
      // The same item saved five times in a row is one item that was changed.
      known.entries.push(entry);
      continue;
    }
    const event: LogEvent = { id, at, who, action, kind, entries: [entry] };
    events.push(event);
    open = action === 'publish' || action === 'restore-release' ? [] : [...open.filter((other) => isSoon(other, at)), event];
  }
  return events;
}

/** The items of an event, each once. */
export const itemsOf = (event: LogEvent): string[] => [...new Set(event.entries.flatMap(({ itemId }) => itemId ?? []))];

/** "release 7 from 3" as numbers. */
export function releaseOf(detail: string | undefined): { release: number | null; from: number | null } {
  const [, release, from] = /^release (\d+)(?: from (\d+))?/.exec(detail ?? '') ?? [];
  return { release: release ? Number(release) : null, from: from ? Number(from) : null };
}

export interface LogFilter {
  who: string;
  kind: string;
  action: string;
}
export const matchesFilter = (entry: AuditEntry, { who, kind, action }: LogFilter): boolean => (!who || entry.who === who) && (!kind || entry.kind === kind) && (!action || entry.action === action);

/** The days of a list that is sorted by time. */
export function byDay<T extends { at: string }>(events: readonly T[], dayOf: (at: string) => string): { day: string; events: T[] }[] {
  const days: { day: string; events: T[] }[] = [];
  for (const event of events) {
    const day = dayOf(event.at);
    if (days.at(-1)?.day === day) days.at(-1)!.events.push(event);
    else days.push({ day, events: [event] });
  }
  return days;
}

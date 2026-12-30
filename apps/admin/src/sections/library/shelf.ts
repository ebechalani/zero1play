// What the library looks like stays in memory, so that opening a thing and coming back is
// like looking up from a book: the same page, the same line.
import { startTransition, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { type Catalog, type Lang } from '@zero1/core';
import { createFinder, EVERYTHING, GAPS, type Search, type Thing } from './find.ts';

const STEP = 60;

/** How much of a list was there, and how far it was scrolled. */
interface Spot {
  count: number;
  scroll: number;
}
export const atTheTop = (): Spot => ({ count: STEP, scroll: 0 });

export const shelf = {
  search: EVERYTHING,
  view: 'tiles' as 'tiles' | 'table',
  list: atTheTop(),
  newThings: atTheTop(),
  /** What was found last, for going from one thing to the next, and the one that was opened. */
  ids: [] as readonly string[],
  last: null as string | null,
  /** Where the way back leads: to the library or to the new things. */
  back: '/library',
};

/** Links may ask for whatever lacks something, such as `?missing=name-fr`. Its names lie ready to be typed. */
export function lookForMissing(asked: string | null) {
  const gap = GAPS.find((one) => one === asked);
  if (gap) Object.assign(shelf, { search: { ...EVERYTHING, gap }, view: gap.startsWith('name-') ? 'table' : shelf.view, list: atTheTop() });
}

/** The part of the portal that scrolls. It stays the same from page to page. */
export const portalPage = () => document.querySelector<HTMLElement>('.portal-page')!;

/** Opens a page at its top, however far the one before was scrolled. */
export function useFromTop(isOn = true) {
  useLayoutEffect(() => {
    if (isOn) portalPage().scrollTop = 0;
  }, []);
}

/**
 * Shows a long list little by little: more appears as somebody comes near its end, which is
 * marked with `end`. Coming back, it stands where it was left.
 */
export function useGrowing(total: number, key: unknown, spot: Spot): { count: number; end: RefObject<HTMLDivElement | null> } {
  const [count, setCount] = useState(spot.count);
  const [shownFor, setShownFor] = useState(key);
  const end = useRef<HTMLDivElement>(null);
  if (key !== shownFor) {
    setShownFor(key);
    setCount(STEP);
  }
  useEffect(() => void (spot.count = count), [spot, count]);
  useLayoutEffect(() => {
    const page = portalPage();
    page.scrollTop = spot.scroll;
    const remember = () => (spot.scroll = page.scrollTop);
    page.addEventListener('scroll', remember, { passive: true });
    return () => page.removeEventListener('scroll', remember);
  }, [spot]);
  const more = count < total;
  useEffect(() => {
    if (!more || !end.current) return;
    // In small portions, so that rolling through the list stays smooth meanwhile.
    const grow = () => startTransition(() => setCount((before) => before + STEP));
    const observer = new IntersectionObserver((entries) => entries.some((entry) => entry.isIntersecting) && grow(), { rootMargin: '1800px' });
    observer.observe(end.current);
    return () => observer.disconnect();
  }, [more, count]);
  return { count: Math.min(count, total), end };
}

interface Held {
  search: Search;
  ids: readonly string[];
  /** Everything there was at that time. Whatever comes later is new. */
  known: ReadonlySet<string>;
}

/**
 * Looks things up and then holds on to them. Somebody who fills in missing names must not see
 * the rows vanish one by one under their hands, so the list only changes with the search.
 */
export function useFound(things: readonly Thing[], search: Search, catalog: Catalog, lang: Lang, releasedAt: string | undefined) {
  const [find] = useState(createFinder);
  const fresh = useMemo(() => find(things, search, { catalog, lang, releasedAt }), [find, things, search, catalog, lang, releasedAt]);
  const hold = (): Held => ({ search, ids: fresh.map(({ id }) => id), known: new Set(things.map(({ id }) => id)) });
  const [held, setHeld] = useState(hold);
  if (held.search !== search) setHeld(hold());
  const found = useMemo(() => {
    const byId = new Map(things.map((thing) => [thing.id, thing]));
    return [...fresh.filter(({ id }) => !held.known.has(id)), ...held.ids.flatMap((id) => byId.get(id) ?? [])];
  }, [things, fresh, held]);
  const isOutdated = useMemo(() => {
    const fitting = new Set(fresh.map(({ id }) => id));
    return found.some(({ id }) => !fitting.has(id));
  }, [found, fresh]);
  return { found, isOutdated, refresh: () => setHeld(hold()) };
}

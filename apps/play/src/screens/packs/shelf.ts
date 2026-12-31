// Turns what the content manager knows into the boxes on the shelf.
import { CORE_PACK_ID, isInSeason, type ContentState, type InstalledPack, type OfferedPack, type PackSummary } from '@zero1/core';

/**
 * `ready` to play, `update`: a newer version waits, `new`: can be downloaded,
 * `loading` and `paused` downloads, `too-new` for this version of the app.
 */
export type PackState = 'ready' | 'update' | 'new' | 'loading' | 'paused' | 'too-new';

export interface ShelfPack {
  id: string;
  /** Of the installed version, or of the one that can be downloaded. */
  summary: PackSummary;
  installed: InstalledPack | null;
  /** The newer version, when there is one. */
  offered: OfferedPack | null;
  state: PackState;
  /** This version was taken back on this device before. */
  takenBack: boolean;
}

export interface Shelf {
  ready: ShelfPack[];
  available: ShelfPack[];
}

const inOrder = (lang: string, today: Date) => {
  // What fits the season comes first. An app with all packs inside has Christmas in summer too, but not in front.
  const isTimely = ({ summary: { season } }: ShelfPack) => Boolean(season) && isInSeason(season, today);
  return (a: ShelfPack, b: ShelfPack) =>
    Number(b.id === CORE_PACK_ID) - Number(a.id === CORE_PACK_ID) ||
    Number(isTimely(b)) - Number(isTimely(a)) ||
    (a.summary.name[lang as 'en'] ?? a.id).localeCompare(b.summary.name[lang as 'en'] ?? b.id, lang);
};

export function arrange({ installed, offer, job }: Pick<ContentState, 'installed' | 'offer' | 'job'>, lang: string, today = new Date()): Shelf {
  const newer = new Map([...(offer?.updates ?? []), ...(offer?.available ?? []), ...(offer?.rolledBack ?? [])].map((pack) => [pack.summary.id, pack]));
  const takenBack = new Set(offer?.rolledBack.map((pack) => pack.summary.id));
  const stateOf = (id: string, own: boolean): PackState => {
    if (job?.packIds.includes(id)) return job.status === 'downloading' ? 'loading' : 'paused';
    const pack = newer.get(id);
    // An update that this app cannot use yet is no reason to hide what is already there.
    if (own) return pack?.compatible ? 'update' : 'ready';
    return pack?.compatible ? 'new' : 'too-new';
  };
  const ready = installed.map((pack): ShelfPack => ({
    id: pack.id,
    summary: pack.summary,
    installed: pack,
    offered: newer.get(pack.id) ?? null,
    state: stateOf(pack.id, true),
    takenBack: takenBack.has(pack.id),
  }));
  const own = new Set(installed.map((pack) => pack.id));
  const available = [...newer.values()]
    .filter((pack) => !own.has(pack.summary.id))
    .map((offered): ShelfPack => ({
      id: offered.summary.id,
      summary: offered.summary,
      installed: null,
      offered,
      state: stateOf(offered.summary.id, false),
      takenBack: takenBack.has(offered.summary.id),
    }));
  return { ready: ready.sort(inOrder(lang, today)), available: available.sort(inOrder(lang, today)) };
}

export function findPack(state: Pick<ContentState, 'installed' | 'offer' | 'job'>, id: string): ShelfPack | undefined {
  const { ready, available } = arrange(state, 'en');
  return [...ready, ...available].find((pack) => pack.id === id);
}

// What is really new on this device. A release alone is no news: it may only correct a word, or take something out again.
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Activity, InstalledPack, Lang, Mission, OfferedPack, PackSummary, Sequence } from '@zero1/core';
import { useApp, useContent, usePlayLang, useSettings } from '@zero1/runtime';
import { placeOf } from '../screens/worlds/place.ts';
import { paths } from './paths.ts';

const KEY = 'news-known';

/** What this device had when somebody was last told about it. */
export interface Known {
  /** Packs that could be downloaded. Null until the first look is over. */
  offered: string[] | null;
  installed: string[];
  /** Games, lessons and stories in the installed packs. */
  things: string[];
}

/** Something new to play. */
export type Thing = { kind: 'game'; item: Activity } | { kind: 'lesson'; item: Sequence } | { kind: 'story'; item: Mission };

/** Everything to play in these packs. They overlap, so it is there only once. */
function thingsIn(packs: readonly InstalledPack[]): Thing[] {
  const things = packs.flatMap(({ manifest }): Thing[] => [
    ...manifest.missions.map((item) => ({ kind: 'story' as const, item })),
    ...manifest.activities.map((item) => ({ kind: 'game' as const, item })),
    ...manifest.sequences.map((item) => ({ kind: 'lesson' as const, item })),
  ]);
  return [...new Map(things.filter(({ item }) => item.status === 'published').map((thing) => [thing.item.id, thing])).values()];
}
const idsIn = (packs: readonly InstalledPack[]) => thingsIn(packs).map(({ item }) => item.id);

const speaks = ({ kind, item }: Thing, lang: Lang) => (kind === 'game' ? item.languages.includes(lang) : Boolean(item.title[lang]));

/** What has come into the packs that were here already. Whoever has just added a pack knows what is in it. */
export function freshThings(installed: readonly InstalledPack[], known: Known, lang: Lang): Thing[] {
  const seen = new Set(known.things);
  return thingsIn(installed.filter(({ id }) => known.installed.includes(id))).filter((thing) => !seen.has(thing.item.id) && speaks(thing, lang));
}

/** Does a newer version bring something, or does it only correct what is there? */
export function brings({ summary }: OfferedPack, installed: readonly InstalledPack[]): boolean {
  const own = installed.find(({ id }) => id === summary.id)?.summary.counts;
  return !own || (Object.keys(own) as (keyof PackSummary['counts'])[]).some((what) => summary.counts[what] > own[what]);
}

/** One thing is opened. Several are shown in their world, among the newest games, or in the list of everything. */
export function wayTo(things: readonly Thing[], isOpen: (worldId: string) => boolean): string {
  const [first] = things;
  if (things.length === 1) return { game: paths.play, lesson: paths.lesson, story: paths.story }[first.kind](first.item.id);
  const [worldId, another] = new Set(things.map((thing) => (thing.kind === 'game' ? thing.item.worldId : null)));
  if (worldId && another === undefined && isOpen(worldId)) return paths.world(worldId);
  return placeOf({ isNew: things.every((thing) => thing.kind === 'game' && thing.item.isNew) }, first.item.id);
}

/** New things and packs, until somebody has been told. The first look at the library is not news. */
export function useNews(): { things: Thing[]; packs: OfferedPack[]; told(): void } {
  const app = useApp();
  const lang = usePlayLang();
  const { offer, job, installed } = useContent();
  const isAutomatic = useSettings((settings) => settings.contentUpdates === 'automatic');
  const [known, setKnown] = useState<Known | null>(null);
  const keep = useCallback(
    (now: Known) => {
      setKnown(now);
      app.storage.kv.set(KEY, now).catch((error: unknown) => console.warn('The app could not remember what is new.', error));
    },
    [app],
  );
  useEffect(() => {
    const packs = app.content.getState().installed;
    void app.storage.kv.get<Known>(KEY).then((saved) => setKnown(saved ?? { offered: null, installed: packs.map(({ id }) => id), things: idsIn(packs) }));
  }, [app]);

  const told = useCallback(() => {
    const now = app.content.getState();
    const offers = [...(now.offer?.updates ?? []), ...(now.offer?.available ?? []), ...(now.offer?.rolledBack ?? [])];
    keep({
      // A pack for Christmas is not new every year.
      offered: [...new Set([...(known?.offered ?? []), ...offers.map(({ summary }) => summary.id)])],
      installed: now.installed.map(({ id }) => id),
      things: [...new Set([...(known?.things ?? []), ...idsIn(now.installed)])],
    });
  }, [app, known, keep]);

  // The first look is over when everything is here that comes by itself. Without a library there is nothing to wait for.
  const isComplete = app.newPacks !== 'library' || (offer !== null && !job && !(isAutomatic && offer.updates.some((pack) => pack.compatible)));
  const isFirstLook = known !== null && known.offered === null;
  useEffect(() => {
    if (isFirstLook && isComplete) told();
  }, [isFirstLook, isComplete]);
  // Whoever adds a pack hears about it at once. Only what comes into it later is news. But where packs
  // come with a new version of the app, nobody has added them, so everything in them is news as well.
  useEffect(() => {
    if (!known) return;
    const added = installed.filter(({ id }) => !known.installed.includes(id));
    if (added.length === 0 && installed.length === known.installed.length) return;
    const things = app.newPacks === 'new-version' ? known.things : [...new Set([...known.things, ...idsIn(added)])];
    keep({ ...known, installed: installed.map(({ id }) => id), things });
  }, [app, installed, known, keep]);

  const things = useMemo(() => (known && known.offered !== null ? freshThings(installed, known, lang) : []), [installed, known, lang]);
  const packs = known?.offered ? (offer?.available ?? []).filter(({ summary, compatible }) => compatible && !known.offered!.includes(summary.id)) : [];
  return { things, packs, told };
}

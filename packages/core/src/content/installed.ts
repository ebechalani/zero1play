import type { InstalledPack, PackSummary } from '../schema/index.ts';
import type { WriteOp } from '../storage/types.ts';
import { CONTENT_KEYS } from './keys.ts';

/** Updates the app has not successfully started with yet. */
export interface Trial {
  packIds: string[];
  /** The app was started with them. Unless `confirmHealthy` follows, that start went wrong. */
  started: boolean;
}

/** Everything the device knows about its installed content. Never changed in place. */
export interface Content {
  packs: ReadonlyMap<string, InstalledPack>;
  /** For packs that have been updated: the version to come back to. */
  previous: ReadonlyMap<string, InstalledPack>;
  trial: Trial | null;
  /** How often a version was taken back on this device, by the hash of its manifest. */
  setbacks: Readonly<Record<string, number>>;
}

/** A change of the content, and what has to be written so that it lasts. */
export interface Step {
  content: Content;
  ops: WriteOp[];
}

export const NO_CONTENT: Content = { packs: new Map(), previous: new Map(), trial: null, setbacks: {} };

/** From here on a version is no longer offered as an update. One failed start can be bad luck, such as an empty battery. */
export const MAX_SETBACKS = 2;

/** Is the same pack inside the app at least as new as this one? */
function isSuperseded(pack: InstalledPack, starter: InstalledPack): boolean {
  return pack.id === starter.id && (starter.summary.version > pack.summary.version || starter.summary.manifest.hash === pack.summary.manifest.hash);
}

/**
 * Uses a pack that is inside the app, unless a newer one was downloaded. It is not
 * written to storage, where it would only take space.
 */
export function mergeStarter(content: Content, starter: InstalledPack): Step {
  const downloaded = content.packs.get(starter.id);
  if (downloaded && !isSuperseded(downloaded, starter)) return { content, ops: [] };
  const step = remove(content, starter.id);
  const packs = new Map(step.content.packs).set(starter.id, starter);
  return { content: { ...step.content, packs }, ops: downloaded ? step.ops : [] };
}

/** Puts new versions into use. */
export function activate(content: Content, updates: InstalledPack[]): Step {
  const packs = new Map(content.packs);
  const previous = new Map(content.previous);
  const onTrial = new Set(content.trial?.packIds);
  const ops: WriteOp[] = [];
  for (const pack of updates) {
    const replaced = packs.get(pack.id);
    // The way back leads to a version the app has started with, so not to one that is still on trial.
    if (replaced && !onTrial.has(pack.id)) {
      previous.set(pack.id, replaced);
      ops.push({ store: 'previousPacks', put: replaced });
    }
    packs.set(pack.id, pack);
    onTrial.add(pack.id);
    ops.push({ store: 'packs', put: pack });
  }
  const trial: Trial = { packIds: [...onTrial], started: false };
  return { content: { ...content, packs, previous, trial }, ops: [...ops, { kv: CONTENT_KEYS.trial, value: trial }] };
}

/** Brings back the versions before an update. Packs that had none disappear. */
export function takeBack(content: Content, packIds: string[], inApp: readonly InstalledPack[], setback: number): Step {
  const packs = new Map(content.packs);
  const previous = new Map(content.previous);
  const setbacks = { ...content.setbacks };
  const ops: WriteOp[] = [];
  for (const id of packIds) {
    const hash = packs.get(id)?.summary.manifest.hash;
    if (hash) setbacks[hash] = (setbacks[hash] ?? 0) + setback;
    const before = previous.get(id);
    const newer = before && inApp.find((pack) => isSuperseded(before, pack));
    const restored = newer ?? before;
    if (restored) packs.set(id, restored);
    else packs.delete(id);
    previous.delete(id);
    ops.push(restored && !newer ? { store: 'packs', put: restored } : { store: 'packs', delete: id });
    ops.push({ store: 'previousPacks', delete: id });
  }
  const trial = withoutTrial(content.trial, packIds);
  ops.push({ kv: CONTENT_KEYS.setbacks, value: setbacks }, { kv: CONTENT_KEYS.trial, value: trial ?? undefined });
  return { content: { packs, previous, trial, setbacks }, ops };
}

/** Forgets a pack and its previous version. */
export function remove(content: Content, packId: string): Step {
  const packs = new Map(content.packs);
  const previous = new Map(content.previous);
  packs.delete(packId);
  previous.delete(packId);
  const trial = withoutTrial(content.trial, [packId]);
  return {
    content: { ...content, packs, previous, trial },
    ops: [
      { store: 'packs', delete: packId },
      { store: 'previousPacks', delete: packId },
      { kv: CONTENT_KEYS.trial, value: trial ?? undefined },
    ],
  };
}

function withoutTrial(trial: Trial | null, packIds: string[]): Trial | null {
  const left = trial?.packIds.filter((id) => !packIds.includes(id)) ?? [];
  return trial && left.length > 0 ? { ...trial, packIds: left } : null;
}

/** The packs that came with the last update, and have a version to come back to. */
export function lastUpdate({ packs, previous }: Content): string[] {
  const replaced = [...previous.keys()].flatMap((id) => packs.get(id) ?? []);
  const last = replaced.reduce((latest, { installedAt }) => (installedAt > latest ? installedAt : latest), '');
  return replaced.filter(({ installedAt }) => installedAt === last).map(({ id }) => id);
}

/** Does a pack of the given release bring something newer than what is installed? */
export function isUpdate(offered: PackSummary, release: number, installed: InstalledPack): boolean {
  const { version, manifest } = installed.summary;
  if (offered.manifest.hash === manifest.hash) return false;
  if (offered.version > version) return true;
  if (offered.version === version) return release >= installed.release;
  // A pack that was withdrawn and comes back starts again at version 1, but in a newer
  // release. A pack from a USB drive does not know its release, so there only the version counts.
  return release > installed.release && installed.source !== 'usb';
}

/** Is there a reason to install this version? Having it already counts, because files may be missing. */
export function isWanted(offered: PackSummary, release: number, { packs }: Content): boolean {
  const installed = packs.get(offered.id);
  return !installed || installed.summary.manifest.hash === offered.manifest.hash || isUpdate(offered, release, installed);
}

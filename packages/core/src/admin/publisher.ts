import { buildRelease, signRelease, stableStringify, type BuiltRelease, type PackDraft } from '../content/index.ts';
import type { EngineLogic } from '../engine.ts';
import type { LocalizedText } from '../lang.ts';
import {
  zPackManifest,
  type Catalog,
  type Channel,
  type FileRef,
  type Mime,
  type PackManifest,
  type ReleaseManifest,
} from '../schema/index.ts';
import { nowIso } from '../util/id.ts';
import type { Bytes } from '../util/hash.ts';
import { composePacks, type Composition } from './compose.ts';
import { AdminError, type AdminItem, type ItemKind, type PackChange, type PublishProblem, type ReleasePreview } from './types.ts';

/** Secret, random and long enough that nobody guesses it. */
const PREVIEW_PREFIX = 'preview-';
const PREVIEW_HOURS = 24;

/** Where a backend keeps things. The rules of publishing are the same everywhere. */
export interface PublishStore {
  items(): Promise<AdminItem[]>;
  latest(): Promise<ReleaseManifest | null>;
  release(number: number): Promise<ReleaseManifest | null>;
  readFile(hash: string): Promise<Bytes | undefined>;
  /** Which of these files are not in storage. */
  missing(hashes: string[]): Promise<string[]>;
  writeFile(hash: string, bytes: Bytes, mime: Mime): Promise<void>;
  /** Must replace the file in one step, because apps read it at any moment. */
  writeChannel(channel: Channel): Promise<void>;
  /** Must fail with the code `busy` when this release number exists already. */
  record(release: { manifest: ReleaseManifest; manifestHash: string; restoredFrom: number | null; who: string }): Promise<void>;
}

export interface Publisher {
  preview(): Promise<ReleasePreview>;
  publish(input: { title: LocalizedText; notes: LocalizedText; who: string }): Promise<ReleaseManifest>;
  restore(number: number, who: string): Promise<ReleaseManifest>;
  tryOut(): Promise<{ channel: string; expiresAt: string }>;
}

/** Kinds of the catalogue and where they are found in it. */
const CATALOG_KINDS: [ItemKind, Exclude<keyof Catalog, 'difficulty'>][] = [
  ['world', 'worlds'], ['category', 'categories'], ['attribute', 'attributes'], ['tag', 'tags'], ['skill', 'skills'], ['theme', 'themes'], ['template', 'templates'],
  ['curriculum', 'curriculum'], ['reward', 'rewards'], ['collection', 'collections'], ['translation', 'translations'],
];

type Content = Pick<PackManifest, 'resources' | 'activities' | 'sequences' | 'missions' | 'catalog'>;

/** Every item of a set of packs with a fingerprint, to tell what is new or different. */
function fingerprints(packs: Content[]): Map<ItemKind, Map<string, string>> {
  const all = new Map<ItemKind, Map<string, string>>();
  const add = (kind: ItemKind, items: { id: string }[]) => {
    const known = all.get(kind) ?? new Map<string, string>();
    for (const item of items) known.set(item.id, 'version' in item ? String(item.version) : stableStringify(item));
    all.set(kind, known);
  };
  for (const pack of packs) {
    add('resource', pack.resources);
    add('activity', pack.activities);
    add('sequence', pack.sequences);
    add('mission', pack.missions);
    if (pack.catalog) {
      for (const [kind, key] of CATALOG_KINDS) add(kind, pack.catalog[key]);
      add('difficulty', [{ id: 'presets', ...pack.catalog.difficulty }]);
    }
  }
  return all;
}

function compare(before: Content[], after: Content[]): ReleasePreview['changes'] {
  const old = fingerprints(before);
  return [...fingerprints(after)]
    .map(([kind, items]) => {
      const known = old.get(kind) ?? new Map<string, string>();
      return {
        kind,
        added: [...items.keys()].filter((id) => !known.has(id)),
        changed: [...items].filter(([id, print]) => known.has(id) && known.get(id) !== print).map(([id]) => id),
        removed: [...known.keys()].filter((id) => !items.has(id)),
      };
    })
    .filter((change) => change.added.length + change.changed.length + change.removed.length > 0);
}

export function createPublisher(options: {
  store: PublishStore;
  engines: Readonly<Record<string, EngineLogic>>;
  signingKey: { keyId: string; privateKey: JsonWebKey };
  now?: () => string;
}): Publisher {
  const { store, engines, signingKey, now = nowIso } = options;

  const readPacks = async (release: ReleaseManifest | null): Promise<PackManifest[]> =>
    Promise.all(
      (release?.packs ?? []).map(async (summary) => {
        const bytes = await store.readFile(summary.manifest.hash);
        if (!bytes) throw new AdminError('server', `The content of the pack "${summary.id}" is missing from storage.`);
        return zPackManifest.parse(JSON.parse(new TextDecoder().decode(bytes)));
      }),
    );

  const build = async (packs: PackDraft[], previous: ReleaseManifest | null, channel: string, title: LocalizedText, notes: LocalizedText) =>
    buildRelease({ packs, previous: previous && { release: previous }, title, notes, now: now(), channel });

  const missingFiles = async (built: BuiltRelease): Promise<PublishProblem[]> => {
    const names = new Map(built.referencedFiles.map((file: FileRef) => [file.hash, file.name ?? file.hash.slice(0, 12)]));
    return (await store.missing([...names.keys()])).map((hash) => ({
      level: 'error',
      message: {
        en: `The file "${names.get(hash)}" is missing. Upload it again.`,
        fr: `Le fichier « ${names.get(hash)} » est introuvable. Importez-le de nouveau.`,
        ar: `الملف "${names.get(hash)}" مفقود. ارفعه مرة أخرى.`,
      },
    }));
  };

  const compose = async (): Promise<Composition> => composePacks({ items: await store.items(), engines });

  const refuse = (problems: PublishProblem[]) => {
    const errors = problems.filter((problem) => problem.level === 'error');
    if (errors.length > 0) throw new AdminError('invalid', 'The content is not ready.', errors.map((problem) => problem.message.en ?? ''));
  };

  /**
   * Files first, then the record, the channel last. Apps only ever see a release
   * that is complete, and the record fails for the slower of two people who publish
   * at the same moment, before anything becomes public.
   */
  const release = async (built: BuiltRelease, record: { restoredFrom: number | null; who: string } | null): Promise<ReleaseManifest> => {
    const signed = await signRelease(built, signingKey.privateKey, signingKey.keyId);
    refuse(await missingFiles(signed));
    for (const file of signed.files) await store.writeFile(file.hash, file.bytes, file.mime);
    if (record) await store.record({ manifest: signed.release, manifestHash: signed.channel.manifest.hash, ...record });
    await store.writeChannel(signed.channel);
    return signed.release;
  };

  return {
    async preview() {
      const [{ packs, problems }, previous] = await Promise.all([compose(), store.latest()]);
      const before = await readPacks(previous);
      const built = await build(packs, previous, 'stable', {}, {});
      const known = new Set(before.flatMap((pack) => pack.files.map((file) => file.hash)));
      const changes: PackChange[] = built.release.packs.map((summary) => {
        const old = previous?.packs.find((pack) => pack.id === summary.id);
        const files = built.manifests.find((manifest) => manifest.id === summary.id)?.files ?? [];
        const unchanged = old?.version === summary.version;
        return {
          id: summary.id,
          name: summary.name,
          change: !old ? 'new' : unchanged ? 'unchanged' : 'updated',
          fromVersion: old?.version ?? null,
          toVersion: summary.version,
          downloadBytes: unchanged ? 0 : files.filter((file) => !known.has(file.hash)).reduce((sum, file) => sum + file.bytes, summary.manifest.bytes),
        };
      });
      for (const old of previous?.packs ?? []) {
        if (!built.release.packs.some((pack) => pack.id === old.id)) {
          changes.push({ id: old.id, name: old.name, change: 'removed', fromVersion: old.version, toVersion: null, downloadBytes: 0 });
        }
      }
      return {
        nextRelease: built.release.release,
        packs: changes,
        changes: compare(before, built.manifests),
        problems: [...problems, ...(await missingFiles(built))],
      };
    },
    async publish({ title, notes, who }) {
      const [{ packs, problems }, previous] = await Promise.all([compose(), store.latest()]);
      refuse(problems);
      return release(await build(packs, previous, 'stable', title, notes), { restoredFrom: null, who });
    },
    async restore(number, who) {
      const [old, latest] = await Promise.all([store.release(number), store.latest()]);
      if (!old) throw new AdminError('not-found', `Release ${number} does not exist.`);
      // An earlier manifest is a valid draft. Building it again gives it a new, higher version.
      return release(await build(await readPacks(old), latest, 'stable', old.title, old.notes), { restoredFrom: number, who });
    },
    async tryOut() {
      const [{ packs, problems }, previous] = await Promise.all([compose(), store.latest()]);
      refuse(problems);
      const secret = crypto.getRandomValues(new Uint8Array(16)).reduce((text, byte) => text + byte.toString(16).padStart(2, '0'), '');
      const channel = PREVIEW_PREFIX + secret;
      await release(await build(packs, previous, channel, {}, {}), null);
      return { channel, expiresAt: new Date(Date.parse(now()) + PREVIEW_HOURS * 3_600_000).toISOString() };
    },
  };
}

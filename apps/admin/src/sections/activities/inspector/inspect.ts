// Looks at the content the way a release does: which games are not right yet, and what a pack
// really brings. With thousands of games this takes seconds, so a worker does it (worker.ts).
import {
  checkActivity,
  composePacks,
  CORE_PACK_ID,
  usedResourceIds,
  type Activity,
  type AdminBackend,
  type AdminItem,
  type ConfigIssue,
  type EngineRegistry,
  type FileRef,
  type ItemKind,
  type PackItem,
  type PublishProblem,
} from '@zero1/core';
import { createWorkspace } from '../../../app/workspace.ts';
import { filesOf } from '../../../starter/collection.ts';

export interface Check {
  issues: ConfigIssue[];
  /** Pictures that are not ready, although the game is. They stop a release. */
  drafts: string[];
}
export const isFine = ({ issues, drafts }: Check) => issues.length === 0 && drafts.length === 0;

/** What a pack brings, with everything that comes along by itself. */
export interface PackContent {
  resourceIds: string[];
  activityIds: string[];
  sequenceIds: string[];
  missionIds: string[];
  /** The picture on the box. */
  cover: FileRef | null;
  /** All its files together, and those that the app does not have from the start. */
  bytes: number;
  newBytes: number;
  problems: PublishProblem[];
}

export interface Key {
  kind: ItemKind;
  id: string;
}
interface Inspector {
  update(changed: readonly AdminItem[], gone: readonly Key[]): void;
  activityIds(): string[];
  /** The same answer again when nothing that matters has changed. */
  check(id: string): Check;
  packContent(pack: PackItem): PackContent;
  /** What every app has from the start. */
  coreContent(): PackContent;
}

const sizeOf = (files: readonly FileRef[]) => files.reduce((sum, { bytes }) => sum + bytes, 0);
const idsOf = (list: readonly { id: string }[]) => list.map(({ id }) => id);

export function createInspector(engines: EngineRegistry): Inspector {
  // Only its lists are used. Nothing is loaded or saved here.
  const workspace = createWorkspace({} as AdminBackend, engines);
  const { library, item, all } = workspace;
  const checks = new Map<string, { from: readonly unknown[]; check: Check }>();
  let core: PackContent | undefined;
  let coreFiles = new Set<string>();

  const travels = (id: string) => ['published', 'hidden'].includes(item('resource', id)?.status ?? '');
  const isReady = ({ status }: { status: string }) => status === 'published';
  /** Everything that a story shows by itself. Its games bring their own pictures. */
  const shownBy = (id: string) =>
    item('mission', id)!.data.scenes.flatMap((scene) => [
      ...('backgroundId' in scene ? [scene.backgroundId, scene.propId] : []),
      ...(scene.type === 'dialogue' ? scene.lines.map(({ speaker }) => speaker) : []),
    ]);
  const gamesOf = (sequenceIds: readonly string[], missionIds: readonly string[]) => [
    ...sequenceIds.flatMap((id) => item('sequence', id)?.data.steps.map(({ activityId }) => activityId) ?? []),
    ...missionIds.flatMap((id) => item('mission', id)?.data.scenes.flatMap((scene) => (scene.type === 'activity' ? [scene.activityId] : [])) ?? []),
  ];

  const coreContent = (): PackContent => {
    if (core) return core;
    const ready = (kind: ItemKind) => idsOf(all(kind).filter((one) => isReady(one) && one.inCore));
    const sequenceIds = ready('sequence');
    const missionIds = ready('mission');
    const activityIds = [...new Set([...ready('activity'), ...gamesOf(sequenceIds, missionIds)])].filter((id) => item('activity', id)?.status === 'published');
    const { worlds, categories, attributes, themes } = library.catalog;
    const shown = (kind: ItemKind, id: string) => item(kind, id)?.status === 'published';
    const resourceIds = [
      ...ready('resource'),
      ...worlds.filter(({ id }) => shown('world', id)).flatMap(({ backgroundId, surprises }) => [backgroundId, ...idsOf(surprises.map(({ resourceId }) => ({ id: resourceId })))]),
      ...categories.filter(({ id }) => shown('category', id)).map(({ coverId }) => coverId),
      ...attributes.filter(({ id }) => shown('attribute', id)).flatMap(({ values }) => values.map(({ iconId }) => iconId)),
      ...themes.filter(({ id }) => shown('theme', id)).flatMap(({ backgroundId, characterId, objectIds }) => [backgroundId, characterId, ...objectIds]),
      ...activityIds.flatMap((id) => usedResourceIds(item('activity', id)!.data, engines)),
      ...missionIds.flatMap(shownBy),
    ];
    const travelling = [...new Set(resourceIds)].filter((id): id is string => Boolean(id) && travels(id!));
    const files = filesOf([
      ...travelling.map((id) => item('resource', id)!.data),
      ...activityIds.map((id) => ({ ...item('activity', id)!.data, snapshots: [] })),
      ...sequenceIds.map((id) => item('sequence', id)!.data),
      ...missionIds.map((id) => item('mission', id)!.data),
      ...worlds,
    ]);
    coreFiles = new Set(files.map(({ hash }) => hash));
    return (core = { resourceIds: travelling, activityIds, sequenceIds, missionIds, cover: null, bytes: sizeOf(files), newBytes: 0, problems: [] });
  };

  return {
    update(changed, gone) {
      const items = new Map(workspace.getState().items);
      for (const kind of new Set([...changed, ...gone].map((one) => one.kind))) {
        const before = items.get(kind);
        const next = new Map(before);
        for (const { id } of gone.filter((one) => one.kind === kind)) next.delete(id);
        for (const one of changed) if (one.kind === kind && before?.get(one.id)?.version !== one.version) next.set(one.id, one);
        items.set(kind, next);
      }
      workspace.setState({ items });
      core = undefined;
    },
    activityIds: () => idsOf(all('activity')),
    check(id) {
      const saved = item('activity', id)!;
      const used = usedResourceIds(saved.data, engines);
      const { attributes, difficulty } = library.catalog;
      const from = [saved, attributes, difficulty, ...used.map((one) => item('resource', one))];
      const before = checks.get(id);
      if (before && before.from.length === from.length && before.from.every((part, i) => part === from[i])) return before.check;
      const check: Check = {
        issues: checkActivity(saved.data as Activity, library, engines),
        drafts: isReady(saved) ? used.filter((one) => item('resource', one)?.status === 'draft') : [],
      };
      checks.set(id, { from, check });
      return check;
    },
    packContent(pack) {
      coreContent();
      // Only what this pack is made of, so that the rest of the library costs nothing.
      const activityIds = new Set([...pack.activityIds, ...gamesOf(pack.sequenceIds, pack.missionIds)]);
      const listed = <K extends ItemKind>(kind: K, ids: Iterable<string>) => [...ids].flatMap((id) => (item(kind, id) as AdminItem | undefined) ?? []);
      const activities = listed('activity', activityIds) as AdminItem<'activity'>[];
      const resourceIds = new Set([
        ...pack.resourceIds,
        ...(pack.coverId ? [pack.coverId] : []),
        ...activities.flatMap(({ data }) => usedResourceIds(data, engines)),
        ...pack.missionIds.filter((id) => item('mission', id)).flatMap(shownBy).filter((id) => id !== null),
      ]);
      const self = { kind: 'pack', id: pack.id, data: pack, status: 'published', inCore: true, version: 1, updatedAt: '', updatedBy: '' } as AdminItem;
      const items = [self, ...activities, ...listed('sequence', pack.sequenceIds), ...listed('mission', pack.missionIds), ...listed('resource', resourceIds), ...all('attribute'), ...all('difficulty')] as AdminItem[];
      const { packs, problems } = composePacks({ items, engines });
      const made = packs.find(({ id }) => id === pack.id && id !== CORE_PACK_ID);
      const files = made ? filesOf([made.cover, made.resources, made.activities, made.sequences, made.missions]) : [];
      const has = new Set([...resourceIds, ...activityIds, ...pack.sequenceIds, ...pack.missionIds, pack.id]);
      return {
        resourceIds: idsOf(made?.resources ?? []),
        activityIds: idsOf(made?.activities ?? []),
        sequenceIds: idsOf(made?.sequences ?? []),
        missionIds: idsOf(made?.missions ?? []),
        cover: made?.cover ?? null,
        bytes: sizeOf(files),
        newBytes: sizeOf(files.filter(({ hash }) => !coreFiles.has(hash))),
        // The pictures of facts belong to the catalogue, which is not looked at here.
        problems: problems.filter(({ id }) => id && has.has(id)),
      };
    },
    coreContent,
  };
}

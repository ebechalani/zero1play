// What mentions what. Nobody should delete a picture without knowing that eleven games use it.
import { usedResourceIds, type Activity, type AdminItem, type EngineRegistry, type ItemData, type ItemKind } from '@zero1/core';
import type { WorkspaceState } from './workspace.ts';

type Mention = readonly [kind: ItemKind, id: string | null | undefined];

function mentionsIn(item: AdminItem, engines: EngineRegistry): Mention[] {
  const data = <K extends ItemKind>(_kind: K) => item.data as ItemData<K>;
  const all = (kind: ItemKind, ids: readonly (string | null | undefined)[]): Mention[] => ids.map((id) => [kind, id]);
  switch (item.kind) {
    case 'resource': {
      const { category, tags, attributes, worlds, related } = data('resource');
      return [['category', category], ...all('tag', tags), ...all('attribute', Object.keys(attributes)), ...all('world', worlds), ...all('resource', related)];
    }
    case 'activity': {
      const activity = data('activity') as Activity;
      const { worldId, scene, skills, objectiveIds, templateId, rewardId } = activity;
      return [
        ...all('resource', usedResourceIds(activity, engines)),
        ['theme', scene.themeId], ['world', worldId], ['template', templateId], ['reward', rewardId], ...all('skill', skills), ...all('curriculum', objectiveIds),
      ];
    }
    case 'sequence':
      return all('activity', data('sequence').steps.map((step) => step.activityId));
    case 'mission':
      return data('mission').scenes.flatMap((scene): Mention[] => [
        ['world', data('mission').worldId],
        ...(scene.type === 'activity' ? all('activity', [scene.activityId]) : all('resource', [scene.backgroundId, scene.propId])),
        ...(scene.type === 'dialogue' ? all('resource', scene.lines.map((line) => line.speaker)) : []),
        ...(scene.type === 'ending' ? all('reward', [scene.rewardId]) : []),
      ]);
    case 'pack': {
      const { coverId, resourceIds, activityIds, sequenceIds, missionIds } = data('pack');
      return [...all('resource', [coverId, ...resourceIds]), ...all('activity', activityIds), ...all('sequence', sequenceIds), ...all('mission', missionIds)];
    }
    case 'world': {
      const { backgroundId, surprises } = data('world');
      return all('resource', [backgroundId, ...surprises.map((surprise) => surprise.resourceId)]);
    }
    case 'category':
      return all('resource', [data('category').coverId]);
    case 'attribute':
      return all('resource', data('attribute').values.map((value) => value.iconId));
    case 'skill':
      return all('world', [data('skill').worldId]);
    case 'theme': {
      const { backgroundId, characterId, objectIds } = data('theme');
      return all('resource', [backgroundId, characterId, ...objectIds]);
    }
    case 'collection':
      return all('resource', data('collection').resourceIds);
    case 'curriculum':
      return all('curriculum', [data('curriculum').parentId]);
    case 'reward': {
      const { rule } = data('reward');
      return [['world', 'worldId' in rule ? rule.worldId : null], ['mission', 'missionId' in rule ? rule.missionId : null]];
    }
    default:
      return [];
  }
}

/** Every item that mentions this one. */
export function whereUsed({ items }: Pick<WorkspaceState, 'items'>, engines: EngineRegistry, kind: ItemKind, id: string): AdminItem[] {
  return [...items.values()]
    .flatMap((ofKind) => [...ofKind.values()])
    .filter((item) => !(item.kind === kind && item.id === id) && mentionsIn(item, engines).some(([mentioned, itsId]) => mentioned === kind && itsId === id));
}

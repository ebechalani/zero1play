import type { Activity, Catalog, Resource, Scene, Theme } from '../schema/index.ts';
import { readConfig } from './config.ts';
import type { EngineRegistry } from './registry.ts';

export function sceneOf(theme: Theme): Scene {
  return { backgroundId: theme.backgroundId, characterId: theme.characterId, themeId: theme.id, music: theme.music };
}

/**
 * Gives an activity the look of a theme: scene, music, and the pictures that are
 * only decoration. Pictures that are being learned stay, whatever the theme says.
 * Freeze the result before saving, because it may use other pictures than before.
 */
export function applyTheme(activity: Activity, theme: Theme, engines: EngineRegistry): Activity {
  return { ...activity, scene: sceneOf(theme), ...swappedContent(activity, theme, engines) };
}

/** Would the theme also replace pictures inside the game? Lets the interface say so beforehand. */
export function themeSwapsPictures(activity: Activity, theme: Theme, engines: EngineRegistry): boolean {
  return swappedContent(activity, theme, engines) !== null;
}

/** The new content, or null when the pictures stay the same. */
function swappedContent(activity: Activity, theme: Theme, engines: EngineRegistry): Pick<Activity, 'engine' | 'config'> | null {
  const read = readConfig(activity, engines);
  if (!read.ok || theme.objectIds.length === 0) return null;
  const { engine } = read;
  const config = engine.retheme?.(read.config, [...theme.objectIds]);
  if (!config) return null;
  const pictures = (content: unknown) => [...new Set(engine.resourceIds(content))].sort().join();
  if (pictures(config) === pictures(read.config)) return null;
  return { engine: { id: engine.id, version: engine.version }, config };
}

const wordsOf = (ids: readonly string[]) => ids.flatMap((id) => id.toLowerCase().split(/[^\p{L}\p{N}]+/u)).filter(Boolean);

/**
 * The theme that suits most of the pictures: those it offers itself, and those
 * whose facts name it, such as `habitat: farm` for the theme `farm`. Null when
 * no theme suits at least half of them.
 */
export function fittingTheme(resources: readonly Resource[], catalog: Pick<Catalog, 'themes'>): Theme | null {
  let best: Theme | null = null;
  let most = 0;
  for (const theme of catalog.themes) {
    if (!theme.enabled) continue;
    const words = new Set(wordsOf([theme.id]));
    const fitting = resources.filter(
      ({ id, attributes, tags, category, subcategory }) =>
        theme.objectIds.includes(id) || wordsOf([...Object.values(attributes), ...tags, category, subcategory ?? '']).some((word) => words.has(word)),
    ).length;
    if (fitting > most && fitting >= resources.length / 2) [best, most] = [theme, fitting];
  }
  return best;
}

import { hasText, type Activity, type Lang, type Library, type Resource, type Theme, type World } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';

/** The choice "no music", whatever the theme or the world would play. */
export const NO_MUSIC = 'none';

export interface PlayScene {
  background: Resource | undefined;
  /** Dark scenes get light texts around the game. */
  dark: boolean;
  /** Who explains the game beside it. */
  characterId: string;
  /** Who acts in the game itself, for example a robot on a board. Never the same as the one beside it. */
  friendId: string;
  theme: Theme | null;
  /** What the confetti is made of. Null when nobody has chosen colours for this place. */
  colors: string[] | null;
  music: string | null;
}

const colorsOf = (place: Pick<Theme | World, 'palette'> | undefined | null) => (place ? [place.palette.primary, place.palette.secondary, place.palette.accent] : null);

/** The colours of a world, for the confetti there. */
export function useWorldColors(worldId: string | null): string[] | null {
  return colorsOf(useLibrary().catalog.worlds.find(({ id }) => id === worldId));
}

/** Where a game takes place: what the activity asks for, otherwise its theme, otherwise its world. */
export function sceneFor(activity: Pick<Activity, 'scene' | 'worldId'>, library: Pick<Library, 'catalog' | 'resource'>, companion: string): PlayScene {
  const { scene, worldId } = activity;
  const theme = library.catalog.themes.find(({ id }) => id === scene.themeId) ?? null;
  const world = library.catalog.worlds.find(({ id }) => id === worldId);
  const firstKnown = (ids: (string | null | undefined)[]) => ids.map((id) => (id ? library.resource(id) : undefined)).find((resource) => resource !== undefined);

  const background = firstKnown([scene.backgroundId, theme?.backgroundId, world?.backgroundId, 'bg-classroom']);
  const characterId = firstKnown([scene.characterId, theme?.characterId])?.id ?? companion;
  const friendId = companion !== characterId ? companion : characterId === 'zero' ? 'one' : 'zero';
  const music = scene.music ?? theme?.music ?? world?.music ?? null;
  return {
    background, theme, characterId, friendId,
    dark: background?.backdrop?.dark ?? false,
    colors: colorsOf(theme ?? world),
    music: music === NO_MUSIC ? null : music,
  };
}

/** The language to play in: the wanted one when the activity has it, otherwise its own first language. */
export function langFor(activity: Pick<Activity, 'languages' | 'title'>, wanted: Lang): Lang {
  if (activity.languages.includes(wanted)) return wanted;
  return activity.languages.find((lang) => hasText(activity.title, lang)) ?? activity.languages[0];
}

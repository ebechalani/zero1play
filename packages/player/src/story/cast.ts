import type { Catalog, DialogueLine } from '@zero1/core';

/** Who stands on which side of the stage. */
export interface Cast {
  start: string | null;
  end: string | null;
}

/**
 * The two who are on stage while a line is spoken. Everybody keeps their side for the whole
 * scene. When a third one speaks, the one who has been silent for longer makes room.
 */
export function castAt(lines: readonly Pick<DialogueLine, 'speaker'>[], index: number): Cast {
  const [first, second] = new Set(lines.map(({ speaker }) => speaker));
  if (!second) return { start: null, end: first ?? null };
  // Zero stands at the start and One at the end, as everywhere in the app.
  const swapped = second === 'zero' || first === 'one';
  let cast: Cast = swapped ? { start: second, end: first } : { start: first, end: second };
  let before = first;
  for (const { speaker } of lines.slice(0, index + 1)) {
    if (speaker !== cast.start && speaker !== cast.end) cast = before === cast.start ? { ...cast, end: speaker } : { ...cast, start: speaker };
    before = speaker;
  }
  return cast;
}

/** Those who say goodbye at the end: the first two of the story. Nobody celebrates alone. */
export function castOfAll(lines: readonly Pick<DialogueLine, 'speaker'>[]): Cast {
  const { start, end } = castAt(lines, 0);
  if (start !== null) return { start, end };
  return end === null || end === 'one' ? { start: 'zero', end: 'one' } : end === 'zero' ? { start: 'zero', end: 'one' } : { start: 'zero', end };
}

/** What a story sounds like: its world, otherwise the theme or the world that the scenery belongs to. */
export function musicOf(catalog: Pick<Catalog, 'worlds' | 'themes'>, worldId: string | null, backgroundId: string | undefined): string | null {
  const places = [catalog.worlds.find(({ id }) => id === worldId), ...[...catalog.themes, ...catalog.worlds].filter((place) => place.backgroundId === backgroundId)];
  return places.find((place) => place?.music)?.music ?? null;
}

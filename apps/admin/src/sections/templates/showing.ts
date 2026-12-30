// Settings are shown with real games of the library, because their pictures go together.
import type { Activity, EngineLogic, EngineRegistry, Lang, Library, LocalizedText, Template } from '@zero1/core';
import { sampleOf } from '@zero1/studio';
import { mainChoice, settingsOf, variantOf } from './presets.ts';

const variantIn = (engine: EngineLogic, { config }: Activity) => variantOf(engine, engine.schema.parse(config));

/** The games of one variant. */
export interface Shelf {
  variant: string;
  label: LocalizedText | undefined;
  games: Activity[];
}

/** What a template can be shown with or, without one, everything that an engine can do. The games that fit best come first. */
export function shelvesFor(library: Library, engine: EngineLogic, lang: Lang, template?: Template): Shelf[] {
  const worlds = library.catalog.worlds.map(({ id }) => id);
  const place = ({ worldId }: Activity) => (worldId && worlds.includes(worldId) ? worlds.indexOf(worldId) : worlds.length);
  const isOther = (game: Activity) => Number(game.templateId !== template?.id);
  const isForeign = ({ languages }: Activity) => Number(!languages.includes(lang));
  const games = library
    .activities()
    .filter(({ engine: { id }, status }) => id === engine.id && status === 'published')
    .sort((a, b) => isOther(a) - isOther(b) || isForeign(a) - isForeign(b) || place(a) - place(b) || a.id.localeCompare(b.id));
  const only = template && variantOf(engine, settingsOf(engine, {}, template.preset));
  return (mainChoice(engine)?.options ?? [{ value: '', label: undefined }])
    .filter(({ value }) => only === undefined || value === only)
    .map(({ value, label }) => ({ variant: value, label, games: games.filter((game) => variantIn(engine, game) === value) }))
    .filter((shelf) => shelf.games.length > 0);
}

/** An invented game as the cover of a template. The pictures belong to the built-in ones, so a template that was made here borrows those of one that plays the same way. */
export function coverOf(template: Template, { library, engines }: { library: Library; engines: EngineRegistry }): Activity | null {
  const engine = engines[template.engineId];
  if (!engine) return null;
  const variant = ({ preset }: Template) => variantOf(engine, settingsOf(engine, {}, preset));
  const isOwn = ({ id }: Template) => id.startsWith('template_');
  const alike = library.catalog.templates.filter((other) => !isOwn(other) && other.engineId === template.engineId);
  const twin = isOwn(template) ? (alike.find((other) => variant(other) === variant(template)) ?? alike[0]) : undefined;
  return sampleOf(twin ? { ...template, id: twin.id } : template, library, engines);
}

import type { Idea, MissingInfo } from '../engine.ts';
import { pickText, searchKey, type Lang, type LocalizedText } from '../lang.ts';
import type { Catalog, Resource } from '../schema/index.ts';
import type { EngineRegistry } from './registry.ts';

export interface MagicInput {
  /** The pictures the teacher chose. Backgrounds among them are scenery, so no ideas are made from those. */
  resources: readonly Resource[];
  catalog: Catalog;
  engines: EngineRegistry;
  lang: Lang;
}

/** One gap in the facts about a picture, and the activities that filling it makes possible. */
export interface MagicGap {
  field: MissingInfo['field'];
  unlocks: LocalizedText[];
}

export interface MagicMissing {
  resourceId: string;
  gaps: MagicGap[];
}

export interface MagicResult {
  /** Best first, with different games near the top. */
  ideas: Idea[];
  /** Grouped by picture, the most useful one to complete first, otherwise in the order they were chosen. */
  missing: MagicMissing[];
  /** Engines that failed to answer. Their ideas are absent, the others are not affected. */
  failed: string[];
}

/** Every further idea of an engine counts a little less, so one engine cannot fill the top of the list. */
const REPEATED = 0.85;
/** Share of common pictures from which two similar activities count as the same one. */
const SAME_PICTURES = 0.75;

interface Candidate {
  idea: Idea;
  pictures: Set<string>;
  /** The configuration without its pictures: equal for activities that ask the same thing. */
  question: string;
  title: string;
}

/** Zero1 Magic: everything that the chosen pictures can become. Uses no network and no AI. */
export function runMagic({ resources, catalog, engines, lang }: MagicInput): MagicResult {
  const pictures = resources.filter((resource) => resource.kind !== 'background');
  const hidden = new Set(catalog.templates.filter((template) => !template.enabled).map((template) => template.id));
  const candidates: Candidate[] = [];
  const missing: MissingInfo[] = [];
  const failed: string[] = [];
  for (const [engineId, engine] of Object.entries(engines)) {
    try {
      const result = engine.suggest({ resources: [...pictures], catalog, lang });
      missing.push(...result.missing);
      for (const idea of result.ideas) {
        // An idea is a promise: it is only shown when its activity can really be made.
        if (hidden.has(idea.templateId) || !engine.schema.safeParse(idea.config).success) continue;
        const used = new Set(engine.resourceIds(idea.config));
        candidates.push({ idea, pictures: used, question: questionOf(idea, used), title: searchKey(pickText(idea.title, lang)) });
      }
    } catch {
      failed.push(engineId);
    }
  }
  return { ideas: withUniqueIds(rank(withoutTwins(candidates))), missing: mergeMissing(missing, pictures, catalog, lang), failed };
}

function questionOf({ templateId, config }: Idea, pictures: ReadonlySet<string>): string {
  const masked = JSON.stringify(config, (_, value) => {
    if (typeof value === 'string' && pictures.has(value)) return '*';
    // Lists of pictures look alike however long they are.
    return Array.isArray(value) && value.length > 0 && value.every((item) => typeof item === 'string' && pictures.has(item)) ? '*' : value;
  });
  return `${templateId}|${masked}`;
}

/** Keeps the better one of two ideas that a teacher could not tell apart. Different games are never the same idea. */
function withoutTwins(candidates: readonly Candidate[]): Idea[] {
  const kept: Candidate[] = [];
  const areTwins = (a: Candidate, b: Candidate) =>
    a.idea.engineId === b.idea.engineId && (a.title === b.title || (a.question === b.question && overlap(a.pictures, b.pictures) >= SAME_PICTURES));
  for (const one of [...candidates].sort((a, b) => b.idea.score - a.idea.score)) {
    if (!kept.some((other) => areTwins(other, one))) kept.push(one);
  }
  return kept.map(({ idea }) => idea);
}

function overlap(a: ReadonlySet<string>, b: ReadonlySet<string>): number {
  const common = [...a].filter((id) => b.has(id)).length;
  const all = a.size + b.size - common;
  return all === 0 ? 1 : common / all;
}

function rank(ideas: readonly Idea[]): Idea[] {
  const waiting = [...ideas];
  const ranked: Idea[] = [];
  const used = new Map<string, number>();
  const worth = (idea: Idea) => idea.score * REPEATED ** (used.get(idea.engineId) ?? 0);
  while (waiting.length > 0) {
    const best = waiting.reduce((a, b) => (worth(b) > worth(a) ? b : a));
    waiting.splice(waiting.indexOf(best), 1);
    used.set(best.engineId, (used.get(best.engineId) ?? 0) + 1);
    ranked.push(best);
  }
  return ranked;
}

/** Engines only promise unique ids among their own ideas. */
function withUniqueIds(ideas: readonly Idea[]): Idea[] {
  const seen = new Set<string>();
  return ideas.map((idea) => {
    let id = idea.id;
    for (let copy = 2; seen.has(id); copy++) id = `${idea.engineId}:${idea.id}:${copy}`;
    seen.add(id);
    return id === idea.id ? idea : { ...idea, id };
  });
}

/** One friendly list instead of a complaint from every engine. */
function mergeMissing(all: readonly MissingInfo[], pictures: readonly Resource[], catalog: Catalog, lang: Lang): MagicMissing[] {
  const known = new Set(catalog.attributes.map((attribute) => attribute.id));
  const byPicture = new Map(pictures.map(({ id }) => [id, new Map<string, MagicGap>()]));
  for (const { resourceId, field, unlocks } of all) {
    const gaps = byPicture.get(resourceId);
    // A fact that the catalogue does not describe cannot be filled in by anybody.
    if (!gaps || (field.kind === 'attribute' && !known.has(field.attributeId))) continue;
    const key = field.kind === 'name' ? `name:${field.lang}` : `attribute:${field.attributeId}`;
    const gap = gaps.get(key) ?? { field, unlocks: [] };
    gaps.set(key, gap);
    if (!gap.unlocks.some((text) => pickText(text, lang) === pickText(unlocks, lang))) gap.unlocks.push(unlocks);
  }
  // A name in the teacher's own language is the quickest thing to add, so it comes first.
  const ease = ({ field }: MagicGap) => (field.kind === 'attribute' ? 1 : field.lang === lang ? 0 : 2);
  const value = ({ gaps }: MagicMissing) => gaps.reduce((sum, gap) => sum + gap.unlocks.length, 0);
  return [...byPicture]
    .filter(([, gaps]) => gaps.size > 0)
    .map(([resourceId, gaps]) => ({ resourceId, gaps: [...gaps.values()].sort((a, b) => ease(a) - ease(b) || b.unlocks.length - a.unlocks.length) }))
    .sort((a, b) => value(b) - value(a));
}

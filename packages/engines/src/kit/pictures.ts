// Working with resources without knowing what they are.
import { hasText, LANGS, pickText, PICTURE_KINDS, searchKey, type ConfigIssue, type Lang, type LocalizedText, type MissingInfo, type PlanContext, type Resource, type Rng } from '@zero1/core';

export const text = (en: string, fr: string, ar: string): LocalizedText => ({ en, fr, ar });

export const isPicture = (resource: Resource) => PICTURE_KINDS.includes(resource.kind);

/** The resources that are available here, in the given order. The same picture counts once, whatever its names are: nobody could tell which one is meant. */
export function available(ids: readonly string[], ctx: Pick<PlanContext, 'resource'>): Resource[] {
  const seen = new Set<string>();
  return ids.flatMap((id) => {
    const resource = ctx.resource(id);
    const picture = resource?.image?.hash ?? id;
    if (!resource || seen.has(picture)) return [];
    seen.add(picture);
    return resource;
  });
}

export const nameKey = (resource: Resource, lang: Lang) => searchKey(pickText(resource.name, lang));

/** Leaves out things with the same name, because two right answers would be unfair. */
export function uniqueByName(resources: Resource[], lang: Lang): Resource[] {
  const seen = new Set<string>();
  return resources.filter((resource) => {
    const key = nameKey(resource, lang) || resource.id;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** One target per round. Everything comes up once before anything comes up twice. */
export function targetsFor<T>(rng: Rng, items: readonly T[], rounds: number, shuffle = true): T[] {
  const targets: T[] = [];
  while (targets.length < rounds && items.length > 0) {
    const batch = shuffle ? rng.shuffle(items) : [...items];
    // No immediate repetition where two batches meet.
    if (batch.length > 1 && batch[0] === targets.at(-1)) batch.push(batch.shift()!);
    targets.push(...batch);
  }
  return targets.slice(0, rounds);
}

/** Wrong answers. `similar` prefers things of the same kind, which is harder; otherwise clearly different ones. */
export function distractors(rng: Rng, answer: Resource, pool: Resource[], count: number, { lang, similar }: { lang: Lang; similar: boolean }): Resource[] {
  const others = uniqueByName(
    rng.shuffle(pool.filter((resource) => resource.id !== answer.id && nameKey(resource, lang) !== nameKey(answer, lang))),
    lang,
  );
  const closeness = (resource: Resource) =>
    Number(resource.category === answer.category) * 2 + Number(resource.subcategory != null && resource.subcategory === answer.subcategory);
  // A stable sort keeps the random order among equally close ones.
  return others.sort((a, b) => (similar ? closeness(b) - closeness(a) : closeness(a) - closeness(b))).slice(0, count);
}

const MESSAGES = {
  tooFew: (min: number, have: number) =>
    text(
      `Add ${min - have} more ${min - have === 1 ? 'picture' : 'pictures'}. This game needs at least ${min}.`,
      `Ajoutez encore ${min - have} ${min - have === 1 ? 'image' : 'images'}. Ce jeu en demande au moins ${min}.`,
      `أضف المزيد من الصور (${min - have}). تحتاج هذه اللعبة إلى ${min} على الأقل.`,
    ),
  noName: (name: string, lang: Lang) => {
    const language = { en: text('English', 'anglais', 'الإنجليزية'), fr: text('French', 'français', 'الفرنسية'), ar: text('Arabic', 'arabe', 'العربية') }[lang];
    return text(`"${name}" has no name in ${language.en}.`, `« ${name} » n'a pas de nom en ${language.fr}.`, `"${name}" بلا اسم باللغة ${language.ar}.`);
  },
  sameName: (name: string) => text(`Two pictures are called "${name}". Children cannot tell them apart by name.`, `Deux images s'appellent « ${name} ». Les enfants ne peuvent pas les distinguer par leur nom.`, `صورتان تحملان الاسم نفسه "${name}". لا يستطيع الأطفال التمييز بينهما بالاسم.`),
};

export function tooFew(ids: readonly string[], ctx: PlanContext, min: number, slotId = 'items'): ConfigIssue[] {
  const have = available(ids, ctx).length;
  return have < min ? [{ level: 'error', message: MESSAGES.tooFew(min, have), slotId }] : [];
}

/** For games that show or say names. */
export function nameIssues(ids: readonly string[], ctx: PlanContext, slotId = 'items'): ConfigIssue[] {
  const resources = available(ids, ctx);
  const issues: ConfigIssue[] = resources
    .filter((resource) => !hasText(resource.name, ctx.lang))
    .map((resource) => ({ level: 'error', message: MESSAGES.noName(pickText(resource.name, ctx.lang) || resource.id, ctx.lang), slotId, resourceId: resource.id }));
  const seen = new Set<string>();
  for (const resource of resources) {
    const key = nameKey(resource, ctx.lang);
    if (key && seen.has(key)) issues.push({ level: 'warning', message: MESSAGES.sameName(pickText(resource.name, ctx.lang)), slotId, resourceId: resource.id });
    seen.add(key);
  }
  return issues;
}

/** Names Zero1 Magic should ask for, because they would make an activity possible. */
export function missingNames(resources: Resource[], unlocks: LocalizedText): MissingInfo[] {
  return resources.flatMap((resource) => LANGS.filter((lang) => !hasText(resource.name, lang)).map((lang): MissingInfo => ({ resourceId: resource.id, field: { kind: 'name', lang }, unlocks })));
}

export const allNamed = (resources: Resource[], lang: Lang) => resources.filter((resource) => hasText(resource.name, lang));

/** Keeps a number inside its limits. */
export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

import { forLevel, pickText, zId, zLocalizedText, type Attribute, type Catalog, type EngineLogic, type Lang, type MissingInfo, type PlanContext, type Resource } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zLevels } from '../kit/config.ts';
import { available, clamp, isPicture, text } from '../kit/pictures.ts';

export const BASKET_COLORS = ['#2563EB', '#FF9640', '#5CC45A', '#8B5CF6', '#FF6B6B', '#14B8A6'] as const;
export const MAX_BASKETS = 4;

export const zBasket = z.object({
  id: zId,
  label: zLocalizedText,
  color: z.string().max(32).default(BASKET_COLORS[0]),
  /** Picture on the basket, so children who cannot read know what it is for. */
  iconId: zId.nullable().default(null),
});
export type Basket = z.output<typeof zBasket>;

export const zSortingConfig = z
  .object({
    question: zLocalizedText.default({}),
    baskets: z.array(zBasket).max(6).default([]),
    items: z.array(z.object({ resourceId: zId, basketId: zId })).max(200).default([]),
    levels: zLevels(
      { count: z.number().int().min(2).max(16), rounds: z.number().int().min(1).max(8) },
      { 1: { count: 4, rounds: 2 }, 2: { count: 6, rounds: 2 }, 3: { count: 9, rounds: 2 } },
    ),
  })
  .transform((config) => {
    const baskets = new Set(config.baskets.map((basket) => basket.id));
    return { ...config, items: config.items.filter((item) => baskets.has(item.basketId)) };
  });
export type SortingConfig = z.output<typeof zSortingConfig>;

export interface SortingRound {
  question: SortingConfig['question'];
  baskets: Basket[];
  pieces: { id: string; resourceId: string; basketId: string }[];
}

/** Baskets that come from a fact the pictures share: where they live, how they move. */
export function basketsFrom(attribute: Attribute, resources: Resource[]): Pick<SortingConfig, 'question' | 'baskets' | 'items'> {
  const groups = attribute.values
    .map((value) => ({ value, members: resources.filter((resource) => resource.attributes[attribute.id] === value.id) }))
    .filter((group) => group.members.length > 0)
    // With many groups, the fullest make the best game.
    .sort((a, b) => b.members.length - a.members.length)
    .slice(0, MAX_BASKETS)
    .sort((a, b) => attribute.values.indexOf(a.value) - attribute.values.indexOf(b.value));
  return {
    question: attribute.question,
    baskets: groups.map(({ value }, index) => ({ id: value.id, label: value.name, color: value.color ?? BASKET_COLORS[index], iconId: value.iconId ?? null })),
    items: groups.flatMap(({ value, members }) => members.map((resource) => ({ resourceId: resource.id, basketId: value.id }))),
  };
}

export interface AttributeFit {
  attribute: Attribute;
  /** Groups with at least two members. */
  groups: number;
  /** Pictures that carry this fact. */
  known: Resource[];
  unknown: Resource[];
  score: number;
}

/** Which facts split these pictures into good baskets? Best first. */
export function sortableBy(resources: Resource[], catalog: Catalog): AttributeFit[] {
  return catalog.attributes
    .map((attribute): AttributeFit => {
      const known = resources.filter((resource) => attribute.values.some((value) => value.id === resource.attributes[attribute.id]));
      const sizes = attribute.values.map((value) => known.filter((resource) => resource.attributes[attribute.id] === value.id).length).filter((size) => size >= 2);
      const inGroups = sizes.reduce((sum, size) => sum + size, 0);
      const coverage = resources.length > 0 ? inGroups / resources.length : 0;
      const balance = sizes.length > 0 ? Math.min(...sizes) / Math.max(...sizes) : 0;
      return { attribute, groups: sizes.length, known, unknown: resources.filter((resource) => !known.includes(resource)), score: coverage * 0.7 + balance * 0.3 };
    })
    .filter((fit) => fit.groups >= 2 && fit.groups <= 6)
    .sort((a, b) => b.score - a.score);
}

/** The fact that the baskets stand for, such as `habitat`: the one most pictures agree with. And those that do not agree. */
function factOf({ items }: SortingConfig, resource: PlanContext['resource']): { fact: string; doubtful: SortingConfig['items'] } {
  const agree = new Map<string, number>();
  for (const { resourceId, basketId } of items) {
    for (const [fact, value] of Object.entries(resource(resourceId)?.attributes ?? {})) if (value === basketId) agree.set(fact, (agree.get(fact) ?? 0) + 1);
  }
  const [fact, count] = [...agree].sort((a, b) => b[1] - a[1])[0] ?? ['', 0];
  const doubtful = items.filter(({ resourceId, basketId }) => ![undefined, basketId].includes(resource(resourceId)?.attributes[fact]));
  // With many of them, the teacher sorts by something that we know nothing about.
  return { fact, doubtful: doubtful.length * 2 <= count ? doubtful : [] };
}

/** What can be sorted here. The same picture counts once, or it would lie in two baskets. */
function present({ items }: SortingConfig, ctx: Pick<PlanContext, 'resource'>): SortingConfig['items'] {
  const pictures = new Set(available(items.map((item) => item.resourceId), ctx).map((resource) => resource.id));
  return items.filter((item) => pictures.delete(item.resourceId));
}

export const sorting: EngineLogic<SortingConfig, SortingRound> = {
  id: 'sorting',
  version: '1.0.0',
  name: text('Sorting into baskets', 'Trier dans des paniers', 'التَّصْنِيفُ فِي سِلَال'),
  description: text('Put each picture into the right basket.', 'Mettre chaque image dans le bon panier.', 'ضع كل صورة في السلة الصحيحة.'),
  schema: zSortingConfig,

  createConfig: ({ resources, catalog, preset = {} }) => {
    const pictures = resources.filter(isPicture);
    const { attributeId, ...rest } = preset as { attributeId?: string };
    const wanted = catalog.attributes.find((attribute) => attribute.id === attributeId);
    const attribute = wanted ?? sortableBy(pictures, catalog)[0]?.attribute;
    const base = startingConfig('sorting', catalog, rest);
    if (attribute) return zSortingConfig.parse({ ...basketsFrom(attribute, pictures), ...base });
    // Nothing in common: two empty baskets, and the teacher decides what goes where.
    return zSortingConfig.parse({
      baskets: [
        { id: 'basket-1', label: {}, color: BASKET_COLORS[0] },
        { id: 'basket-2', label: {}, color: BASKET_COLORS[1] },
      ],
      items: [],
      ...base,
    });
  },
  instructions: ({ question }) => ({
    en: `${question.en ?? ''} Put each one in its basket.`.trim(),
    fr: `${question.fr ?? ''} Mets chaque image dans son panier.`.trim(),
    ar: `${question.ar ?? ''} نَضَعُ كُلَّ وَاحِدٍ فِي سَلَّتِه.`.trim(),
  }),
  resourceIds: (config) => [...new Set([...config.items.map((item) => item.resourceId), ...config.baskets.flatMap((basket) => basket.iconId ?? [])])],

  slots: [
    {
      id: 'items',
      label: text('Pictures to sort', 'Images à trier', 'صور للتصنيف'),
      help: text('Then choose the basket of each picture.', 'Choisissez ensuite le panier de chaque image.', 'ثم اختر سلة كل صورة.'),
      kinds: ['object', 'animal', 'character', 'shape', 'number', 'letter', 'flag', 'symbol'],
      min: 2,
      max: 60,
      get: (config) => config.items.map((item) => item.resourceId),
      set: (config, ids, resource) => {
        const { fact } = factOf(config, resource);
        const basketFor = (id: string) => config.baskets.find((basket) => basket.id === resource(id)?.attributes[fact]) ?? config.baskets[0];
        return {
          ...config,
          items: ids.map((resourceId) => config.items.find((item) => item.resourceId === resourceId) ?? { resourceId, basketId: basketFor(resourceId)?.id ?? 'basket-1' }),
        };
      },
    },
  ],
  settings: [
    {
      id: 'count',
      type: 'number',
      level: true,
      label: text('Pictures in each round', 'Images par manche', 'الصور في كل جولة'),
      min: 2,
      max: 16,
      get: (config, level) => config.levels[level].count,
      set: (config, count, level) => setLevel(config, level, { count }),
    },
    {
      id: 'rounds',
      type: 'number',
      level: true,
      label: text('Rounds', 'Manches', 'الجولات'),
      min: 1,
      max: 8,
      get: (config, level) => config.levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
  ],

  validate: (config, ctx) => {
    const items = present(config, ctx);
    const issues: ReturnType<typeof sorting.validate> = [];
    if (config.baskets.length < 2) issues.push({ level: 'error', slotId: 'baskets', message: text('Add at least two baskets.', 'Ajoutez au moins deux paniers.', 'أضف سلتين على الأقل.') });
    if (items.length < 2) issues.push({ level: 'error', slotId: 'items', message: text('Add at least two pictures to sort.', 'Ajoutez au moins deux images à trier.', 'أضف صورتين على الأقل للتصنيف.') });
    config.baskets.forEach((basket, index) => {
      if (!items.some((item) => item.basketId === basket.id)) {
        issues.push({ level: 'error', slotId: 'baskets', message: text(`Basket ${index + 1} is empty. Give it a picture.`, `Le panier ${index + 1} est vide. Donnez-lui une image.`, `السلة ${index + 1} فارغة. ضع فيها صورة.`) });
      }
      if (!basket.label[ctx.lang]?.trim() && !basket.iconId) {
        issues.push({ level: 'warning', slotId: 'baskets', message: text(`Basket ${index + 1} has no name or picture, so children cannot know what it is for.`, `Le panier ${index + 1} n’a ni nom ni image : les enfants ne sauront pas à quoi il sert.`, `السلة ${index + 1} بلا اسم أو صورة، فلن يعرف الأطفال ماذا يضعون فيها.`) });
      }
    });
    for (const { resourceId, basketId } of factOf(config, ctx.resource).doubtful) {
      const index = config.baskets.findIndex((basket) => basket.id === basketId);
      const names = (lang: Lang) => [ctx.resource(resourceId)?.name, config.baskets[index]?.label].map((name) => pickText(name, lang));
      const [en, fr, ar] = [names('en'), names('fr'), names('ar')];
      const message = text(`Does “${en[0]}” belong in “${en[1]}”?`, `Est-ce que « ${fr[0]} » va dans « ${fr[1]} » ?`, `هل مكان «${ar[0]}» في «${ar[1]}»؟`);
      issues.push({ level: 'warning', slotId: 'items', resourceId, message });
    }
    return issues;
  },
  plan: (config, ctx) => {
    const { rng, rules, difficulty } = ctx;
    const items = present(config, ctx);
    const baskets = config.baskets.filter((basket) => items.some((item) => item.basketId === basket.id));
    if (baskets.length < 2) return [];
    const level = forLevel(config.levels, difficulty);
    const count = clamp(level.count, baskets.length, items.length);
    // Dealt basket by basket, so every round has something for each of them. The next round goes on where the last one ended.
    let turn = 0;
    const piles = new Map(baskets.map((basket) => [basket.id, rng.shuffle(items.filter((item) => item.basketId === basket.id))]));
    const take = (basketId: string, not: string[]) => {
      const pile = piles.get(basketId)!;
      const index = pile.findIndex((item) => !not.includes(item.resourceId));
      if (index < 0) return undefined;
      const [item] = pile.splice(index, 1);
      pile.push(item);
      return item;
    };
    return Array.from({ length: rules.rounds ?? level.rounds }, (): SortingRound => {
      const chosen: SortingConfig['items'] = [];
      for (const last = turn + count * baskets.length; chosen.length < count && turn < last; turn++) {
        const item = take(baskets[turn % baskets.length].id, chosen.map((entry) => entry.resourceId));
        if (item) chosen.push(item);
      }
      const pieces = rules.shuffle ? rng.shuffle(chosen) : chosen;
      return { question: config.question, baskets, pieces: pieces.map((item) => ({ id: `p:${item.resourceId}`, ...item })) };
    });
  },

  suggest: ({ resources, catalog }) => {
    const pictures = resources.filter(isPicture);
    const fits = sortableBy(pictures, catalog);
    const title = (attribute: Attribute) => attribute.question;
    return {
      ideas: fits.slice(0, 4).map(({ attribute, groups, score }) => ({
        id: `sorting:${attribute.id}`,
        templateId: groups === 2 ? 'two-groups' : 'sort-baskets',
        engineId: 'sorting' as const,
        title: title(attribute),
        reason: text(`They make ${groups} groups.`, `Vos images forment ${groups} groupes.`, `عدد المجموعات: ${groups}.`),
        config: sorting.createConfig({ resources: pictures, catalog, preset: { attributeId: attribute.id } }) as unknown as Record<string, unknown>,
        score: 0.55 + score * 0.4,
      })),
      // Ask for a fact only when most of the pictures have it already, so filling the
      // gap makes sense and nobody is asked for the number of wheels of a cat.
      missing: fits.flatMap(({ attribute, known, unknown }): MissingInfo[] =>
        unknown.length > 0 && known.length >= unknown.length
          ? unknown.map((resource) => ({ resourceId: resource.id, field: { kind: 'attribute', attributeId: attribute.id }, unlocks: attribute.question }))
          : [],
      ),
    };
  },
};

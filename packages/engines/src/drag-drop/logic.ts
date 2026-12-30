import { forLevel, pickText, zId, type ConfigIssue, type EngineLogic, type Lang, type PlanContext, type Resource } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zIds, zLevels } from '../kit/config.ts';
import { allNamed, available, clamp, isPicture, missingNames, nameIssues, nameKey, text, tooFew, uniqueByName } from '../kit/pictures.ts';

/** How many pairs an activity can have. */
export const MAX_PAIRS = 60;

export const zDragConfig = z.object({
  /** Drag onto its shadow, onto the thing it belongs to, or onto its word. */
  mode: z.enum(['shadow', 'pairs', 'words']).default('shadow'),
  /** For shadows and words. */
  items: zIds(),
  /** For things that belong together: bee and honey, key and padlock. `a` is dragged onto `b`. */
  pairs: z.array(z.object({ a: zId, b: zId })).max(MAX_PAIRS).default([]),
  levels: zLevels(
    {
      count: z.number().int().min(2).max(8),
      rounds: z.number().int().min(1).max(12),
      /** Pieces that fit nowhere. */
      extra: z.number().int().min(0).max(3),
    },
    { 1: { count: 3, rounds: 2, extra: 0 }, 2: { count: 4, rounds: 3, extra: 0 }, 3: { count: 5, rounds: 3, extra: 1 } },
  ),
});
export type DragConfig = z.output<typeof zDragConfig>;

export interface DragRound {
  mode: DragConfig['mode'];
  /** Where pieces go. Shows a shadow, a picture or a word of `resourceId`. */
  targets: { id: string; resourceId: string }[];
  /** `targetId` is null for a piece that fits nowhere. */
  pieces: { id: string; resourceId: string; targetId: string | null }[];
}

type Match = { piece: Resource; target: Resource };

function matches(config: DragConfig, ctx: Pick<PlanContext, 'resource' | 'lang'>): Match[] {
  if (config.mode === 'pairs') {
    return config.pairs.flatMap(({ a, b }) => {
      const [piece, target] = [ctx.resource(a), ctx.resource(b)];
      return piece && target ? [{ piece, target }] : [];
    });
  }
  const pictures = available(config.items, ctx);
  return (config.mode === 'words' ? uniqueByName(allNamed(pictures, ctx.lang), ctx.lang) : pictures).map((picture) => ({ piece: picture, target: picture }));
}

const picturesOf = ({ piece, target }: Match) => [piece.id, target.id];
const shareNothing = (one: Match, other: Match) => !picturesOf(other).some((id) => picturesOf(one).includes(id));

/** A teacher may use one picture in several pairs. In the same round it would have two right places, so every pair needs another one with which it shares nothing. */
const playable = (all: Match[]) => all.filter((one) => all.some((other) => shareNothing(one, other)));

/** The library knows that hay is for horses and for cows. Next to a cow it would have two right places as well. */
const goTogether = (one: Resource, other: Resource) => one.related.includes(other.id) || other.related.includes(one.id);
const isFair = (one: Match, other: Match) => shareNothing(one, other) && !goTogether(one.piece, other.target) && !goTogether(other.piece, one.target);

/** Two stars can only be told apart by those who see them. */
const sameName = (one: Match, other: Match, lang: Lang) => (['piece', 'target'] as const).some((side) => nameKey(one[side], lang) !== '' && nameKey(one[side], lang) === nameKey(other[side], lang));

const PAIR_MESSAGES = {
  tooFew: text('Make at least two pairs of things that belong together.', 'Formez au moins deux paires de choses qui vont ensemble.', 'كوّن زوجين على الأقل من الأشياء المتناسبة.'),
  allShare: text('All these pairs share a picture. Add a pair with two other pictures.', 'Toutes ces paires ont une image en commun. Ajoutez une paire avec deux autres images.', 'تشترك كل هذه الأزواج في صورة. أضف زوجًا من صورتين أخريين.'),
};

/** Says when there are not enough pairs to play with. */
export function pairIssues(config: DragConfig, ctx: Pick<PlanContext, 'resource' | 'lang'>): ConfigIssue[] {
  const all = matches(config, ctx);
  return playable(all).length > 0 ? [] : [{ level: 'error', slotId: 'pairs', message: all.length < 2 ? PAIR_MESSAGES.tooFew : PAIR_MESSAGES.allShare }];
}

export const idsIn = (pairs: DragConfig['pairs']) => [...new Set(pairs.flatMap(({ a, b }) => [a, b]))];

/** Pictures that a teacher has chosen, but nobody will see them. */
function lonelyIssues({ items, pairs }: DragConfig, ctx: Pick<PlanContext, 'resource'>): ConfigIssue[] {
  const paired = idsIn(pairs);
  const name = (resource: Resource, lang: Lang) => pickText(resource.name, lang) || resource.id;
  return available(items.filter((id) => !paired.includes(id)), ctx).map((resource) => ({
    level: 'warning',
    slotId: 'items',
    resourceId: resource.id,
    message: text(
      `“${name(resource, 'en')}” has no partner yet, so it does not appear in the game.`,
      `« ${name(resource, 'fr')} » n’a pas encore de partenaire et n’apparaît pas dans le jeu.`,
      `الصورة «${name(resource, 'ar')}» بلا رفيق بعد، فلن تظهر في اللعبة.`,
    ),
  }));
}

/** Pairs the library already knows about, through the `related` list of each resource. */
export function relatedPairs(resources: Resource[]): DragConfig['pairs'] {
  const ids = new Set(resources.map((resource) => resource.id));
  const used = new Set<string>();
  const pairs: DragConfig['pairs'] = [];
  for (const resource of resources) {
    const partner = resource.related.find((id) => ids.has(id) && !used.has(id) && id !== resource.id);
    if (!partner || used.has(resource.id)) continue;
    used.add(resource.id).add(partner);
    pairs.push({ a: resource.id, b: partner });
  }
  return pairs;
}

export const dragDrop: EngineLogic<DragConfig, DragRound> = {
  id: 'drag-drop',
  version: '1.0.0',
  name: text('Drag and match', 'Glisser et associer', 'السَّحْبُ وَالْمُطَابَقَة'),
  description: text('Drag each picture to where it belongs.', 'Glisser chaque image à sa place.', 'اسحب كل صورة إلى مكانها.'),
  schema: zDragConfig,

  createConfig: ({ resources, catalog, preset }) => {
    const pictures = resources.filter(isPicture);
    return zDragConfig.parse({ pairs: relatedPairs(pictures), ...startingConfig('drag-drop', catalog, preset), items: pictures.map((resource) => resource.id) });
  },
  instructions: ({ mode }) =>
    ({
      shadow: text('Put each picture on its shadow.', 'Pose chaque image sur son ombre.', 'نَضَعُ كُلَّ صُورَةٍ عَلَى ظِلِّهَا.'),
      pairs: text('What belongs together? Put them together.', 'Qu’est-ce qui va ensemble ? Forme les paires.', 'نَضَعُ كُلَّ شَيْءٍ مَعَ رَفِيقِه.'),
      words: text('Put each picture on its word.', 'Pose chaque image sur son mot.', 'نَضَعُ كُلَّ صُورَةٍ عَلَى كَلِمَتِهَا.'),
    })[mode],
  resourceIds: ({ mode, items, pairs }) => (mode === 'pairs' ? [...new Set([...items, ...idsIn(pairs)])] : items),

  slots: [
    {
      id: 'items',
      label: text('Pictures', 'Images', 'الصور'),
      help: text('Children match these pictures.', 'Les enfants associent ces images.', 'يطابق الأطفال هذه الصور.'),
      kinds: ['object', 'animal', 'character', 'shape', 'number', 'letter', 'flag', 'symbol'],
      min: 2,
      max: 60,
      get: (config) => config.items,
      set: (config, items, resource) => {
        const pairs = config.pairs.filter(({ a, b }) => items.includes(a) && items.includes(b));
        const paired = idsIn(pairs);
        // Whoever adds honey to a bee has a new pair.
        const others = items.flatMap((id) => (paired.includes(id) ? [] : (resource(id) ?? [])));
        return { ...config, items, pairs: [...pairs, ...relatedPairs(others)].slice(0, MAX_PAIRS) };
      },
    },
  ],
  settings: [
    {
      id: 'mode',
      type: 'choice',
      label: text('Children match', 'Les enfants associent', 'يطابق الأطفال'),
      options: [
        { value: 'shadow', label: text('Picture and shadow', 'Image et ombre', 'صورة وظلها') },
        { value: 'pairs', label: text('Things that belong together', 'Choses qui vont ensemble', 'أشياء متناسبة') },
        { value: 'words', label: text('Picture and word', 'Image et mot', 'صورة وكلمة') },
      ],
      get: (config) => config.mode,
      set: (config, value) => ({ ...config, mode: value as DragConfig['mode'] }),
    },
    {
      id: 'count',
      type: 'number',
      level: true,
      label: text('Pictures in each round', 'Images par manche', 'الصور في كل جولة'),
      min: 2,
      max: 8,
      get: (config, level) => config.levels[level].count,
      set: (config, count, level) => setLevel(config, level, { count }),
    },
    {
      id: 'rounds',
      type: 'number',
      level: true,
      label: text('Rounds', 'Manches', 'الجولات'),
      min: 1,
      max: 12,
      get: (config, level) => config.levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
    {
      id: 'extra',
      type: 'number',
      level: true,
      advanced: true,
      label: text('Pictures that fit nowhere', 'Images en trop', 'صور بلا مكان'),
      min: 0,
      max: 3,
      get: (config, level) => config.levels[level].extra,
      set: (config, extra, level) => setLevel(config, level, { extra }),
    },
  ],

  validate: (config, ctx) => {
    if (config.mode === 'pairs') return [...pairIssues(config, ctx), ...lonelyIssues(config, ctx)];
    return [...tooFew(config.items, ctx, 2), ...(config.mode === 'words' ? nameIssues(config.items, ctx) : [])];
  },
  plan: (config, ctx) => {
    const { rng, rules, difficulty, lang } = ctx;
    const all = playable(matches(config, ctx));
    if (all.length === 0) return [];
    const level = forLevel(config.levels, difficulty);
    const count = clamp(level.count, 2, all.length);
    const rightOnce = config.mode === 'pairs' ? isFair : shareNothing;
    const clear = (one: Match, other: Match) => rightOnce(one, other) && !sameName(one, other, lang);
    const order = () => (rules.shuffle ? rng.shuffle(all) : all);
    /** Everything comes up once before anything comes up twice. */
    let waiting: Match[] = [];
    return Array.from({ length: rules.rounds ?? level.rounds }, (): DragRound => {
      if (waiting.length < count) waiting = [...waiting, ...order().filter((match) => !waiting.includes(match))];
      const shown: Match[] = [];
      const fill = (most: number, from: Match[], fits: typeof clear) => {
        for (const match of from) if (shown.length < most && shown.every((other) => fits(match, other))) shown.push(match);
      };
      const from = [...waiting, ...order()];
      fill(count, from, clear);
      // The same name twice only when there is nothing else, and two right places only when there would be no game at all.
      fill(count, from, rightOnce);
      fill(2, from, shareNothing);
      const chosen = [...shown];
      waiting = waiting.filter((match) => !chosen.includes(match));
      fill(chosen.length + level.extra, rng.shuffle(all), clear);
      const strangers = shown.slice(chosen.length);
      return {
        mode: config.mode,
        targets: rng.shuffle(chosen).map(({ target }) => ({ id: `t:${target.id}`, resourceId: target.id })),
        pieces: rng.shuffle([
          ...chosen.map(({ piece, target }) => ({ id: `p:${piece.id}`, resourceId: piece.id, targetId: `t:${target.id}` })),
          ...strangers.map(({ piece }) => ({ id: `p:${piece.id}`, resourceId: piece.id, targetId: null })),
        ]),
      };
    });
  },

  suggest: ({ resources, catalog, lang }) => {
    const pictures = resources.filter(isPicture);
    const pairs = relatedPairs(pictures);
    const paired = pictures.filter(({ id }) => idsIn(pairs).includes(id));
    const named = allNamed(pictures, lang);
    const config = (mode: DragConfig['mode'], items: Resource[]) => dragDrop.createConfig({ resources: items, catalog, preset: { mode } }) as unknown as Record<string, unknown>;
    // Letters, numbers and flags have shadows that teach nothing new or cannot be told apart.
    const shadows = pictures.filter((resource) => resource.kind !== 'flag');
    return {
      ideas: [
        ...(shadows.length >= 3
          ? [{ id: 'drag-drop:shadow', templateId: 'match-shadows', engineId: 'drag-drop' as const, title: text('Find the shadow', 'Trouve l’ombre', 'لِنَبْحَثْ عَنِ الظِّلّ'), reason: text('The shadows are made from your pictures.', 'Les ombres sont créées à partir de vos images.', 'تُصنع الظلال من صورك.'), config: config('shadow', shadows), score: 0.9 }]
          : []),
        ...(pairs.length >= 2
          ? [{ id: 'drag-drop:pairs', templateId: 'match-related', engineId: 'drag-drop' as const, title: text('What belongs together?', 'Qu’est-ce qui va ensemble ?', 'لِكُلِّ شَيْءٍ رَفِيقُه'), reason: text(`${pairs.length} pairs belong together.`, `Vos images forment ${pairs.length} paires.`, `عدد الأزواج المتناسبة: ${pairs.length}.`), config: config('pairs', paired), score: 0.85 }]
          : []),
        ...(named.length >= 3
          ? [{ id: 'drag-drop:words', templateId: 'match-words-drag', engineId: 'drag-drop' as const, title: text('Picture on word', 'L’image sur le mot', 'لِكُلِّ صُورَةٍ كَلِمَتُهَا'), reason: text('Every picture has a name.', 'Chaque image a un nom.', 'لكل صورة اسم.'), config: config('words', named), score: 0.5 }]
          : []),
      ],
      missing: missingNames(pictures, text('Picture on word', 'L’image sur le mot', 'لكل صورة كلمتها')),
    };
  },
};

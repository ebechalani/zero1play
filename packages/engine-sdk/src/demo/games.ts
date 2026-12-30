// The logic of three very small games, just enough to show the parts at work. Real
// engines have more to say: see packages/engines and docs/ENGINES.md.
import { z } from 'zod';
import type { EngineLogic, LocalizedText, PlanContext, Resource } from '@zero1/core';
import { text } from '../harness/demoContent.ts';

type SmallLogic<Config, Round> = Pick<EngineLogic<Config, Round>, 'schema' | 'plan' | 'instructions' | 'name'>;

const ROUNDS = 3;
const zPictures = z.object({ resourceIds: z.array(z.string()) });
const pictures = (ids: readonly string[], { resource }: PlanContext): Resource[] => ids.flatMap((id) => resource(id) ?? []);

/* ---------- Sorting ---------- */

const zSort = zPictures.extend({ attribute: z.string() });
type SortConfig = z.output<typeof zSort>;

export interface SortRound {
  baskets: { id: string; name: LocalizedText }[];
  pieces: { id: string; resourceId: string; basketId: string }[];
}

export const sortLogic: SmallLogic<SortConfig, SortRound> = {
  name: text('Sorting', 'Tri', 'فَرْزٌ'),
  schema: zSort,
  instructions: () => text('Put each animal where it lives.', 'Mets chaque animal là où il vit.', 'نَضَعُ كُلَّ حَيَوَانٍ فِي مَكَانِهِ.'),
  plan({ resourceIds, attribute }, context) {
    const { catalog, difficulty, rng } = context;
    const values = catalog.attributes.find(({ id }) => id === attribute)?.values ?? [];
    const all = pictures(resourceIds, context);
    const groups = values
      .map(({ id, name }) => ({ id, name, members: all.filter((resource) => resource.attributes[attribute] === id) }))
      .filter(({ members }) => members.length > 1)
      .slice(0, difficulty + 1);
    return Array.from({ length: ROUNDS }, () => ({
      baskets: groups.map(({ id, name }) => ({ id, name })),
      pieces: rng.shuffle(groups.flatMap(({ id: basketId, members }) => rng.sample(members, 3).map(({ id }) => ({ id, resourceId: id, basketId })))),
    }));
  },
};

/* ---------- Pairs: a picture and its shadow, or a picture and its word ---------- */

type PairsConfig = z.output<typeof zPictures>;

export interface PairsRound {
  /** The same resources in two orders. */
  left: string[];
  right: string[];
}

const planPairs = ({ resourceIds }: PairsConfig, context: PlanContext): PairsRound[] => {
  const { rng, difficulty } = context;
  const count = difficulty + 2;
  const things = rng.shuffle(pictures(resourceIds, context)).map(({ id }) => id);
  return Array.from({ length: ROUNDS }, (_, round) => {
    const left = things.slice(round * count, (round + 1) * count);
    return { left, right: rng.shuffle(left) };
  });
};

export const shadowLogic: SmallLogic<PairsConfig, PairsRound> = {
  name: text('Shadows', 'Ombres', 'ظِلَالٌ'),
  schema: zPictures,
  instructions: () => text('Find the shadow of each picture.', 'Trouve l’ombre de chaque image.', 'نَبْحَثُ عَنْ ظِلِّ كُلِّ صُورَةٍ.'),
  plan: planPairs,
};

export const wordsLogic: SmallLogic<PairsConfig, PairsRound> = {
  name: text('Pictures and words', 'Images et mots', 'صُوَرٌ وَكَلِمَاتٌ'),
  schema: zPictures,
  instructions: () => text('Connect each picture with its word.', 'Relie chaque image à son mot.', 'نَصِلُ كُلَّ صُورَةٍ بِكَلِمَتِهَا.'),
  plan: planPairs,
};

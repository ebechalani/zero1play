// What a fact knows about the library: how many things have which answer, and where answers are missing.
import type { AdminItem, Attribute, Resource } from '@zero1/core';

type Thing = Pick<AdminItem<'resource'>, 'id' | 'data'>;

/** The answer of a thing. One that the fact no longer has is none. */
export const answerOf = ({ id, values }: Attribute, { attributes }: Pick<Resource, 'attributes'>): string | null => values.find((value) => value.id === attributes[id])?.id ?? null;

export function countAnswers(fact: Attribute, things: readonly Thing[]): ReadonlyMap<string, number> {
  const counts = new Map(fact.values.map(({ id }) => [id, 0]));
  for (const { data } of things) {
    const answer = answerOf(fact, data);
    if (answer) counts.set(answer, counts.get(answer)! + 1);
  }
  return counts;
}

/** From this share on, a category is one whose things usually have the fact. */
const USUAL = 0.25;

/** Categories in which the fact is usual. A wing does not need "What does it taste like?", but a new fruit does. */
export function usualCategories(fact: Attribute, things: readonly Thing[]): ReadonlySet<string> {
  const all = new Map<string, { size: number; answered: number }>();
  for (const { data } of things) {
    const entry = all.get(data.category) ?? { size: 0, answered: 0 };
    all.set(data.category, { size: entry.size + 1, answered: entry.answered + (answerOf(fact, data) ? 1 : 0) });
  }
  return new Set([...all].filter(([, { size, answered }]) => answered > 0 && answered >= size * USUAL).map(([category]) => category));
}

/** Things that should have an answer and have none. */
export function missingAnswers<T extends Thing>(fact: Attribute, things: readonly T[]): T[] {
  const usual = usualCategories(fact, things);
  return things.filter(({ data }) => usual.has(data.category) && !answerOf(fact, data));
}

export function withAnswer(data: Resource, factId: string, answer: string | null): Resource {
  const { [factId]: _, ...others } = data.attributes;
  return { ...data, attributes: answer ? { ...data.attributes, [factId]: answer } : others };
}

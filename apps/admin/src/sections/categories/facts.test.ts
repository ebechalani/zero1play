import { describe, expect, it } from 'vitest';
import type { AdminItem, Attribute } from '@zero1/core';
import { picture, words } from '../../test-kit.tsx';
import { answerOf, countAnswers, missingAnswers, usualCategories, withAnswer } from './facts.ts';

const legs: Attribute = { id: 'legs', name: words('Legs'), question: words('How many legs?'), values: [{ id: 'two', name: words('Two') }, { id: 'four', name: words('Four') }] };
const thing = (id: string, category: string, answer?: string) => ({ id, data: { ...picture(id, { category }).data, attributes: answer ? { legs: answer, color: 'red' } : {} } }) as AdminItem<'resource'>;
const things = [thing('duck', 'animals', 'two'), thing('dog', 'animals', 'four'), thing('cat', 'animals'), thing('table', 'house', 'four'), ...Array.from({ length: 9 }, (_, i) => thing(`cup-${i}`, 'house'))];

describe('the answers of a fact', () => {
  it('counts every answer, and an answer that no longer exists as none', () => {
    const all = [...things, thing('crab', 'animals', 'ten')];
    expect(Object.fromEntries(countAnswers(legs, all))).toEqual({ two: 1, four: 2 });
    expect(answerOf(legs, all.at(-1)!.data)).toBeNull();
  });
  it('misses answers only where they are usual', () => {
    expect([...usualCategories(legs, things)]).toEqual(['animals']);
    expect(missingAnswers(legs, things).map(({ id }) => id)).toEqual(['cat']);
  });
  it('gives an answer and takes it back without touching other facts', () => {
    const { data } = things[0];
    expect(withAnswer(data, 'legs', 'four').attributes).toEqual({ legs: 'four', color: 'red' });
    expect(withAnswer(data, 'legs', null).attributes).toEqual({ color: 'red' });
  });
});

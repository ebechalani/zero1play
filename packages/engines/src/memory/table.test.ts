import { describe, expect, it } from 'vitest';
import type { MemoryCard } from './logic.ts';
import { adviceFor, askForHelp, canTurn, closeCards, compare, EMPTY_TABLE, exchangeShadows, turnOver, type Table } from './table.ts';

const card = (key: string): MemoryCard => ({ key, resourceId: key.split(':')[0], face: 'picture' });
const CARDS = ['cow:a', 'sun:a', 'cow:b', 'owl:a', 'sun:b', 'owl:b'].map(card);
const at = (key: string) => CARDS.find((other) => other.key === key)!;
const turned = (table: Table, ...keys: string[]) => keys.reduce((before, key) => turnOver(before, at(key)), table);
/** Turns two cards, compares them and turns them back. */
const tried = (table: Table, ...keys: string[]) => closeCards(compare(turned(table, ...keys))!.table);
const keysOf = (cards: readonly MemoryCard[]) => cards.map(({ key }) => key).sort();

describe('memory: the table', () => {
  it('finds a pair and leaves it open', () => {
    const { table, outcome } = compare(turned(EMPTY_TABLE, 'cow:a', 'cow:b'))!;
    expect(outcome).toBe('pair');
    expect(table).toMatchObject({ open: [], found: ['cow'] });
    expect(canTurn(table, at('cow:a'))).toBe(false);
  });

  it('compares two cards only once', () => {
    const { table } = compare(turned(EMPTY_TABLE, 'cow:a', 'sun:a'))!;
    expect(compare(table)).toBeNull();
    expect(compare(turned(EMPTY_TABLE, 'cow:a'))).toBeNull();
  });

  it('does not turn an open card again', () => {
    const table = turned(EMPTY_TABLE, 'cow:a');
    expect(turnOver(table, at('cow:a'))).toBe(table);
  });

  it('makes room for a third card', () => {
    expect(keysOf(turned(compare(turned(EMPTY_TABLE, 'cow:a', 'sun:a'))!.table, 'owl:a').open)).toEqual(['owl:a']);
  });

  it('takes nothing amiss that nobody could know', () => {
    expect(compare(turned(EMPTY_TABLE, 'cow:a', 'sun:a'))!.outcome).toBe('explored');
    const table = tried(EMPTY_TABLE, 'cow:a', 'sun:a');
    // The partner of the owl is still unknown, that of the second cow is not.
    expect(compare(turned(table, 'owl:a', 'cow:a'))!.outcome).toBe('explored');
    expect(compare(turned(table, 'cow:b', 'sun:b'))!.outcome).toBe('missed');
  });
});

describe('memory: things with the same shadow', () => {
  const shadow = (key: string): MemoryCard => ({ ...card(key), face: 'shadow' });
  const FLAGS = [card('france:a'), shadow('italy:b'), card('italy:a'), shadow('france:b'), card('sun:a'), shadow('sun:b')];
  const open = (...keys: string[]) => keys.reduce((table, key) => turnOver(table, FLAGS.find((other) => other.key === key)!), EMPTY_TABLE);

  it('make a pair, and what is left makes the other one', () => {
    for (const both of [['france:a', 'italy:b'], ['italy:b', 'france:a']]) {
      const { table, cards } = exchangeShadows(open(...both), FLAGS);
      const { table: after, outcome } = compare(table)!;
      expect(outcome).toBe('pair');
      expect(after.found).toEqual(['france']);
      const rest = cards.filter((other) => canTurn(after, other));
      expect(keysOf(rest)).toEqual(['france:b', 'italy:a', 'sun:a', 'sun:b']);
      expect(compare(rest.filter(({ resourceId }) => resourceId === 'italy').reduce(turnOver, after))!.outcome).toBe('pair');
    }
  });

  it('stay what they are when two pictures or two shadows lie open', () => {
    for (const both of [['france:a', 'italy:a'], ['france:b', 'italy:b']]) {
      const table = open(...both);
      expect(exchangeShadows(table, FLAGS)).toEqual({ table, cards: FLAGS });
    }
  });
});

describe('memory: hints', () => {
  it('begins with a pair of which one card is known', () => {
    const { help } = askForHelp(tried(EMPTY_TABLE, 'owl:a', 'sun:a'), CARDS, 1);
    expect(['owl', 'sun']).toContain(help!.resourceId);
  });

  it('is about the open card', () => {
    const table = askForHelp(turned(EMPTY_TABLE, 'sun:a'), CARDS, 2);
    expect(keysOf(adviceFor(table, CARDS)!.wanted)).toEqual(['sun:b']);
    expect(adviceFor(table, CARDS)!.lively).toHaveLength(1);
  });

  it('narrows down, and at least one card steps back', () => {
    for (const cards of [CARDS, CARDS.filter(({ resourceId }) => resourceId !== 'owl')]) {
      const { wanted, lively } = adviceFor(askForHelp(EMPTY_TABLE, cards, 1), cards)!;
      expect(wanted).toHaveLength(2);
      expect(lively).toEqual(expect.arrayContaining([...wanted]));
      expect(lively.length).toBeGreaterThan(2);
      expect(lively.length).toBeLessThan(cards.length);
    }
  });

  it('ends when a pair is found', () => {
    const table = askForHelp(turned(EMPTY_TABLE, 'sun:a'), CARDS, 2);
    expect(compare(turnOver(table, at('sun:b')))!.table.help).toBeNull();
  });
});

// What a round says in a few words becomes cards on the table: for the stage, and for the worksheet.
import { createRng, type Lang, type Numerals } from '@zero1/core';
import { ALPHABETS, wordsOf, type OrderRound } from './logic.ts';
import { SENTENCES } from './sentences.ts';
import { picturesOf } from './tales.ts';
import { nameOfLetter, WORDS } from './words.ts';

export interface Card {
  id: string;
  /** What is written on it. Pictures have none. */
  text: string;
  /** What a voice reads. */
  spoken: string;
  /** For numbers: so many dots. For pictures: which one of the story. */
  value: number;
}

export interface Deal {
  /** In a right order. */
  cards: Card[];
  /** All right orders, as places in `cards`. Only sentences have more than one. */
  orders: number[][];
  /** How the cards lie on the table, as places in `cards`. */
  tray: number[];
}

const ARABIC = '٠١٢٣٤٥٦٧٨٩';
/** A number as people write it. The minus sign stands on the left in every language. */
export function writeNumber(value: number, lang: Lang, numerals: Numerals): string {
  const isArabic = lang === 'ar' && numerals === 'arabic';
  const digits = String(Math.abs(value)).replace('.', isArabic ? '٫' : lang === 'fr' ? ',' : '.');
  const text = isArabic ? digits.replace(/\d/g, (digit) => ARABIC[Number(digit)]) : digits;
  return value < 0 ? `−${text}` : text;
}

/** Mixes the cards, but never into the right order. */
function mixed(count: number, seed: number, given: number, isRight: (order: number[]) => boolean): number[] {
  const rng = createRng(seed);
  const places = Array.from({ length: count - given }, (_, i) => i + given);
  for (let i = 0; i < 20; i++) {
    const order = rng.shuffle(places);
    if (!isRight(order)) return order;
  }
  return places.reverse();
}

/** Finds the places of the cards for another right order of the same words. Equal words can take each other's place. */
function placesOf(words: string[], order: string[]): number[] {
  const free = words.map((word, index) => ({ word, index }));
  return order.map((word) => {
    const at = free.findIndex((card) => card.word === word);
    if (at < 0) throw new Error(`"${order.join(' ')}" has other words than "${words.join(' ')}"`);
    return free.splice(at, 1)[0].index;
  });
}

/** Words for one row: from a part of the alphabet, in its order. */
function drawWords(lang: Lang, count: number, seed: number): string[] {
  const all = WORDS[lang].map((_, index) => index);
  return createRng(seed).sample(all, count).sort((a, b) => a - b).map((index) => WORDS[lang][index]);
}

export function deal(round: OrderRound, lang: Lang, numerals: Numerals): Deal {
  const card = (text: string, spoken = text, value = 0): Omit<Card, 'id'> => ({ text, spoken, value });
  let cards: Omit<Card, 'id'>[];
  let others: number[][] = [];
  switch (round.mode) {
    case 'numbers':
      cards = round.values.map((value) => card(writeNumber(value, lang, numerals), String(value).replace('.', lang === 'fr' ? ',' : '.'), value));
      break;
    case 'letters': {
      const alphabet = ALPHABETS[lang];
      cards = round.values.map((letter) => card(letter, nameOfLetter(letter, alphabet, lang)));
      break;
    }
    case 'words':
      cards = drawWords(lang, round.count, round.seed).map((word) => card(word));
      break;
    case 'sentence': {
      const [first, ...more] = 'own' in round ? [round.own] : SENTENCES[lang][round.level][round.index];
      const words = wordsOf(first);
      cards = words.map((word) => card(word, word.replace(/[.,!?;:،؛؟]+$/u, '')));
      others = more.map((sentence) => placesOf(words, wordsOf(sentence)));
      break;
    }
    default:
      cards = picturesOf(round.id, round.count).map((picture) => card('', '', picture));
  }
  const orders = [cards.map((_, i) => i), ...others];
  const reads = (order: number[]) => order.map((index) => cards[index].text || index).join(' ');
  const right = new Set(orders.map((order) => reads(order.slice(round.given))));
  return {
    cards: cards.map((card, index) => ({ id: `card-${index}`, ...card })),
    orders,
    tray: mixed(cards.length, round.seed + 1, round.given, (order) => right.has(reads(order))),
  };
}

/** Whether a card may come next, after those that lie in the row already. */
export function mayFollow({ cards, orders }: Deal, row: readonly number[], next: number): boolean {
  const text = (index: number) => cards[index].text;
  return orders.some((order) => [...row, next].every((index, place) => text(index) === text(order[place])));
}

/** A card that is right after those in the row. */
export const nextOf = (deal: Deal, row: readonly number[]): number => deal.cards.findIndex((_, index) => !row.includes(index) && mayFollow(deal, row, index));

/** The cards that are still missing, in an order that is right after those in the row. */
export function restOf(deal: Deal, row: readonly number[]): number[] {
  const all = [...row];
  while (all.length < deal.cards.length) all.push(nextOf(deal, all));
  return all.slice(row.length);
}

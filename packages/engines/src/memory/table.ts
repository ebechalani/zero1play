// The rules of one round: which cards lie open, which pairs are found, what the child has
// seen and how to help. No React and no DOM, so every rule can be tested.
import type { MemoryCard } from './logic.ts';

export interface Table {
  /** The cards of this try: none, one or two. */
  open: readonly MemoryCard[];
  /** The two open cards were compared. They are different and stay open to be looked at. */
  isCompared: boolean;
  /** Resource ids of the pairs that were found. */
  found: readonly string[];
  /** Every card that the child turned over in this round. Looking at all of them at the start does not count. */
  seen: readonly MemoryCard[];
  /** The hint that was asked for last. It helps until a pair is found. */
  help: Help | null;
}

interface Help {
  /** 1 narrows down, 2 points at the answer. */
  level: number;
  /** The pair to look for as long as no card is open. */
  resourceId: string;
}

export const EMPTY_TABLE: Table = { open: [], isCompared: false, found: [], seen: [], help: null };

const isPartner = (a: MemoryCard, b: MemoryCard) => a.resourceId === b.resourceId && a.key !== b.key;

/** Open and found cards stay as they are. */
export const canTurn = ({ open, found }: Table, card: MemoryCard) => !open.includes(card) && !found.includes(card.resourceId);

/** Turns a card over. Two cards that were compared make room for it. */
export function turnOver(table: Table, card: MemoryCard): Table {
  if (!canTurn(table, card)) return table;
  const open = table.open.length === 2 ? [] : table.open;
  return { ...table, open: [...open, card], isCompared: false, seen: table.seen.includes(card) ? table.seen : [...table.seen, card] };
}

/**
 * - `pair`: the two cards belong together
 * - `missed`: they do not, and the partner of the first one had been seen before
 * - `explored`: they do not, but nobody could have known. That is a discovery and no mistake.
 */
export type Outcome = 'pair' | 'missed' | 'explored';

/** Compares the two open cards, once. Null when there is nothing to compare. A found pair leaves the try. */
export function compare(table: Table): { table: Table; outcome: Outcome } | null {
  const [first, second] = table.open;
  if (!second || table.isCompared) return null;
  if (isPartner(first, second)) return { table: { ...table, open: [], found: [...table.found, first.resourceId], help: null }, outcome: 'pair' };
  return { table: { ...table, isCompared: true }, outcome: table.seen.some((card) => isPartner(card, first)) ? 'missed' : 'explored' };
}

/**
 * A picture and a shadow lie open that nobody can tell apart from its own. The two shadows
 * change their owners, so that the open cards are a pair and the others can become one.
 */
export function exchangeShadows(table: Table, cards: readonly MemoryCard[]): { table: Table; cards: readonly MemoryCard[] } {
  const shadow = table.open.find(({ face }) => face === 'shadow');
  const picture = table.open.find(({ face }) => face === 'picture');
  const meant = cards.find((card) => card.face === 'shadow' && card.resourceId === picture?.resourceId);
  if (!shadow || !picture || !meant) return { table, cards };
  const after = (card: MemoryCard) => (card === shadow ? { ...shadow, resourceId: picture.resourceId } : card === meant ? { ...meant, resourceId: shadow.resourceId } : card);
  const changed = new Map(cards.map((card) => [card, after(card)]));
  const now = (card: MemoryCard) => changed.get(card)!;
  return { cards: cards.map(now), table: { ...table, open: table.open.map(now), seen: table.seen.map(now) } };
}

/** Turns two different cards back. */
export const closeCards = (table: Table): Table => (table.isCompared ? { ...table, open: [], isCompared: false } : table);

/**
 * Somebody asks for a hint. It is about the open card. Without one it is about a pair of which
 * the child knows something already, because remembering is more fun than being told.
 */
export function askForHelp(table: Table, cards: readonly MemoryCard[], level: number): Table {
  if (table.help?.level === level) return table;
  const cleared = closeCards(table);
  const known = ({ resourceId }: MemoryCard) => cleared.seen.filter((card) => card.resourceId === resourceId).length;
  const waiting = cards.filter((card) => canTurn(cleared, card));
  const target = cleared.open[0] ?? table.help ?? [...waiting].sort((a, b) => known(b) - known(a))[0];
  return target ? { ...cleared, help: { level, resourceId: target.resourceId } } : table;
}

export interface Advice {
  /** The pair that the hint is about. */
  resourceId: string;
  /** What to touch: the partner of the open card, or both cards of a pair. */
  wanted: readonly MemoryCard[];
  /** All the cards that still matter. The others step back. */
  lively: readonly MemoryCard[];
}

/** What the hint means now. Null without one. It follows the card that the child has turned over. */
export function adviceFor(table: Table, cards: readonly MemoryCard[]): Advice | null {
  const { open, help } = table;
  if (!help) return null;
  const resourceId = open[0]?.resourceId ?? help.resourceId;
  const waiting = cards.filter((card) => canTurn(table, card));
  const wanted = waiting.filter((card) => card.resourceId === resourceId);
  if (help.level > 1) return { resourceId, wanted, lively: wanted };
  // A second pair keeps the wanted one company. It stays the same when the child begins with one of its cards.
  const others = waiting.filter((card) => card.resourceId !== resourceId);
  const friend = help.resourceId === resourceId ? others[0]?.resourceId : help.resourceId;
  const company = others.filter((card) => card.resourceId === friend);
  // At least one card has to step back, or it would be no hint.
  return { resourceId, wanted, lively: [...wanted, ...(company.length === others.length ? company.slice(1) : company)] };
}

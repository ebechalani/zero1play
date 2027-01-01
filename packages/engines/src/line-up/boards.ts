import type { Size, StageApi } from '@zero1/engine-sdk';
import type { Match } from '../kit/match/useMatch.ts';
import type { LineRules, LineState, Shape } from './board.ts';

export interface BoardProps {
  match: Match<LineState, number>;
  rules: LineRules;
  shape: Shape;
  size: Size;
  /** A menu lies above the game: a falling piece stays where it is, and nothing makes a sound. */
  isHeld: boolean;
  /** A place or a column in words. */
  placeName(move: number): string;
  api: StageApi;
}

/** Milliseconds a piece needs to fall into a row and to come to rest there. Row 0 is the uppermost. */
export const fallTime = (row: number) => Math.round(230 + 190 * Math.sqrt(row + 1));
/** The part of it after which the piece has landed for the first time, as in `lu-fall`. */
export const LANDED = 0.62;

/** Milliseconds. A second tap on the same column that comes this soon is an accident: with two children it would play the piece of the other one. */
export const ECHO = 300;

/** What does not fit shakes its head. */
export function refuse(element: Element, api: StageApi) {
  api.sfx('bump');
  if (document.documentElement.dataset.motion === 'reduced') return;
  element.animate([0, -5, 5, -3, 3, 0].map((x) => ({ transform: `translateX(${x}%)` })), { duration: 360, easing: 'ease-out' });
}

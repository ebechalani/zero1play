import type { Size, StageApi } from '@zero1/engine-sdk';
import type { Match } from '../kit/match/useMatch.ts';
import type { LineRules, LineState, Shape } from './board.ts';

export interface BoardProps {
  match: Match<LineState, number>;
  rules: LineRules;
  shape: Shape;
  size: Size;
  /** A place or a column in words. */
  placeName(move: number): string;
  api: StageApi;
}

/** What does not fit shakes its head. */
export function refuse(element: Element, api: StageApi) {
  api.sfx('bump');
  if (document.documentElement.dataset.motion === 'reduced') return;
  element.animate([0, -5, 5, -3, 3, 0].map((x) => ({ transform: `translateX(${x}%)` })), { duration: 360, easing: 'ease-out' });
}

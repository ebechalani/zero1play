import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import type { BoardName } from './board.ts';
import { mill } from './logic.ts';
import { view } from './view.ts';

const levels = (board: BoardName) => ({ 1: { board }, 2: { board }, 3: { board } });

export const Game = () => <StageHarness view={view} logic={mill} config={{}} background="bg-games" />;
export const Three = () => <StageHarness view={view} logic={mill} config={{ levels: levels('three') }} background="bg-games" />;
/** One short match, and then the sentence about the past. */
export const Past = () => <StageHarness view={view} logic={mill} config={{ levels: { 1: { board: 'three', rounds: 1 } }, history: true }} background="bg-games" />;
export const Six = () => <StageHarness view={view} logic={mill} config={{ levels: levels('six'), history: true }} background="bg-games" />;
export const Nine = () => <StageHarness view={view} logic={mill} config={{ levels: levels('nine') }} background="bg-games" />;

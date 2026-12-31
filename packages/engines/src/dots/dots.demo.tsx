import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { dots } from './logic.ts';
import { view } from './view.ts';

const query = new URLSearchParams(location.search);
/** `&picture=cat` shows one picture, in any demo. */
const pictures = query.has('picture') ? [query.get('picture')] : [];

export const Game = () => <StageHarness view={view} logic={dots} config={{ pictures }} />;
export const Next = () => <StageHarness view={view} logic={dots} config={{ pictures, mode: 'next', first: 'star' }} background="bg-space" />;
export const Letters = () => <StageHarness view={view} logic={dots} config={{ pictures, mode: 'letters' }} background="bg-forest" />;
export const Steps = () => <StageHarness view={view} logic={dots} config={{ pictures, mode: 'steps' }} />;

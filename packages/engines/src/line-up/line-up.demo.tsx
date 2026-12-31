import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { Piece, PlaceMark, type PieceLook } from '../kit/match/Piece.tsx';
import type { Side } from '../kit/match/rules.ts';
import { lineUp } from './logic.ts';
import { view } from './view.ts';

const SIDES: Side[] = [0, 1];
const LOOKS: PieceLook[] = ['idle', 'movable', 'chosen', 'last', 'winning'];

export const Game = () => <StageHarness view={view} logic={lineUp} config={{}} background="bg-forest" />;
export const Four = () => <StageHarness view={view} logic={lineUp} config={{ mode: 'four' }} background="bg-forest" />;

/** The parts of the match kit: every look of a piece on wood, on paper and in the dark, and the marks. */
export const Pieces = () => (
  <main className="grid gap-6 p-8">
    {['bg-wood-light', 'bg-paper', 'bg-ink'].map((ground) => (
      <div key={ground} className={`flex flex-wrap gap-10 rounded-3xl p-8 ${ground}`}>
        {SIDES.flatMap((side) => LOOKS.map((look) => <Piece key={`${side}${look}`} side={side} look={look} size={80} />))}
        <Piece side={0} ghost size={80} />
        {(['possible', 'last', 'tip'] as const).map((kind) => (
          <span key={kind} className="relative size-20 rounded-2xl bg-wood-deep">
            <PlaceMark kind={kind} />
          </span>
        ))}
      </div>
    ))}
  </main>
);

import { Drawing } from '@zero1/art';
import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { PIECES, ROCK, STAR } from './drawings.ts';
import { chess } from './logic.ts';
import { view } from './view.ts';

const demo = (config: object) => () => <StageHarness view={view} logic={chess} config={config} background="bg-games" />;
export const Meet = demo({ mode: 'meet' });
export const Pawns = demo({ mode: 'pawns' });
export const Mate = demo({ mode: 'mate' });
export const Game = demo({ mode: 'game' });
export const Letters = demo({ mode: 'game', letters: true });

/** The whole set in the sizes it is seen in, on both squares. */
export const Pieces = () => (
  <main className="grid gap-4 bg-paper p-6">
    {[120, 64, 40, 30].map((size) => (
      <div key={size} className="flex">
        {[...Object.values(PIECES), STAR, ROCK].map((svg, i) => (
          <span key={svg.slice(0, 200)} style={{ background: i % 2 === 0 ? '#D9EFC4' : '#7DB86A' }}>
            <Drawing svg={svg} style={{ width: size, height: size }} />
          </span>
        ))}
      </div>
    ))}
  </main>
);

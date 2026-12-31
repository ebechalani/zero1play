import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { Figure } from './BoardParts.tsx';
import { draughts } from './logic.ts';
import { view } from './view.ts';

const demo = (config: object) => () => <StageHarness view={view} logic={draughts} config={config} background="bg-games" />;
export const Game = demo({ mode: 'game' });
export const Flying = demo({ mode: 'game', rules: 'flying' });
export const Puzzle = demo({ mode: 'puzzle' });

/** Men and kings in the sizes they are seen in, on both squares and on paper. */
export const Pieces = () => (
  <main className="grid gap-4 bg-paper p-6">
    {[140, 70, 40, 30].map((size) => (
      <div key={size} className="flex">
        {['#5A4FA3', '#FFFAF0', '#C3CBDA'].flatMap((ground) =>
          [...'oiOI'].map((letter) => (
            <span key={ground + letter} className="dr-token" style={{ position: 'relative', left: 0, top: 0, width: size, height: size, background: ground }}>
              <span className="dr-body">
                <Figure letter={letter} />
              </span>
            </span>
          )),
        )}
      </div>
    ))}
  </main>
);

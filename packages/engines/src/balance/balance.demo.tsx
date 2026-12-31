import type { CSSProperties } from 'react';
import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { LocaleProvider } from '@zero1/i18n';
import { readBoard } from './board.ts';
import { NUMBER_BOARDS, ROLL_BOARDS } from './boards.ts';
import { Flag } from './drawings.tsx';
import { Floor, Walls } from './Floor.tsx';
import { FRAME, type View } from './layout.ts';
import { balance, type BalanceRound } from './logic.ts';
import { at, Gate, Things } from './Things.tsx';
import { view } from './view.ts';

export const Game = () => <StageHarness view={view} logic={balance} config={{}} background="bg-valley" />;
export const Numbers = () => <StageHarness view={view} logic={balance} config={{ mode: 'numbers' }} background="bg-valley" />;

/** Exactly one round, for a certain board: `&board=12`, and `&mirrored=1` for the other way round. */
const query = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
const only = (round: BalanceRound) => ({ schema: balance.schema, instructions: balance.instructions, help: balance.help, plan: () => [round] });
const board = only({ board: Number(query.get('board')) || 0, mirrored: query.has('mirrored'), row: [], spots: [] });
const two = only({ board: 0, mirrored: false, row: [1, 2], spots: [2, 3] });
export const Board = () => <StageHarness view={view} logic={board} config={{}} background="bg-valley" />;
export const Two = () => <StageHarness view={view} logic={two} config={{ mode: 'numbers' }} background="bg-valley" />;

/** All boards at once, for whoever draws a new one. */
export const Boards = () => (
  <LocaleProvider lang="en">
    <main className="flex flex-wrap items-center gap-4 bg-leaf-light p-6" dir="ltr">
      {[...ROLL_BOARDS, ...NUMBER_BOARDS].map((lines, i) => {
        const board = readBoard(lines);
        const { cols, rows, spots } = board;
        const seen: View = { cols, rows, mirrored: false, turned: false };
        const paint = (['leaf', 'turquoise', 'purple'] as const)[Math.floor((i < ROLL_BOARDS.length ? i / ROLL_BOARDS.length : i / NUMBER_BOARDS.length - 2) * 3)]!;
        return (
          <div key={i} className="bl-seat" style={{ '--c': '34px', '--cols': cols, '--rows': rows, '--frame': FRAME } as CSSProperties}>
            <div className="bl-tray">
              <div className="bl-frame" />
              <div className="bl-land">
                <Floor board={board} view={seen} />
                <Things board={board} view={seen} row={spots.map((_, k) => k + 1)} spots={spots.map((_, k) => k)} found={0} flag={null} isOpen={false} bridges={null} numbers={null} way={[]} />
              </div>
              <div className="bl-land bl-high">
                {board.gate && <Gate gate={board.gate} view={seen} isOpen={false} />}
                <Walls board={board} view={seen} paint={paint} />
              </div>
              <div className="bl-land bl-higher">
                <i className="bl-flag bl-goal" style={at(seen, board.goal)}>
                  <Flag big />
                </i>
              </div>
            </div>
          </div>
        );
      })}
    </main>
  </LocaleProvider>
);

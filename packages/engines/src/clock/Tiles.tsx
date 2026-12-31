import { FitPieces, FitText, Tile, type Choices } from '@zero1/engine-sdk';
import { Digits, useDigits } from './Digits.tsx';
import type { Desk } from './room.ts';
import type { Look } from './rounds.ts';
import { digitsOf } from './times.ts';

interface TilesProps {
  times: readonly number[];
  look: Look;
  isDay: boolean;
  choices: Choices;
  tray: Tray;
  write(time: number): string;
  /** Told after a time that was not the right one. */
  onMiss(time: number): void;
  answer: number;
}

/** Shape of the tiles: digits, words on two lines, or words on one line. */
const ASPECT = { digits: 1.75, words: 2.3, line: 5.2 };
type Tray = keyof typeof ASPECT;

/** Three times on a shelf, one below the other or side by side. */
export const TRAYS: Record<Look, Desk<Tray>[]> = {
  digits: [
    { name: 'digits', direction: 'row', width: 164, height: 280, button: 78 },
    { name: 'digits', direction: 'column', width: 164, height: 280, button: 78 },
    { name: 'digits', direction: 'column', width: 424, height: 100, button: 74 },
  ],
  words: [
    { name: 'words', direction: 'row', width: 214, height: 292, button: 74 },
    { name: 'words', direction: 'column', width: 214, height: 292, button: 74 },
    { name: 'line', direction: 'column', width: 324, height: 216, button: 58 },
  ],
};

/** Three times to choose from, in digits or in words. */
export function Tiles({ times, look, tray, isDay, choices, write, answer, onMiss }: TilesProps) {
  const digits = useDigits();
  return (
    <div className="z1-stage-tray ck-tray">
      <FitPieces count={times.length} gap={10} aspect={ASPECT[tray]} cols={tray === 'line' ? 1 : undefined}>
        {times.map((time) => (
          <Tile
            key={time}
            state={choices.stateOf(String(time))}
            className={look === 'words' ? 'z1-tile-word ck-tile' : 'ck-tile'}
            label={look === 'words' ? undefined : digitsOf(time, isDay).map(digits).join(':')}
            onPress={(tile) => {
              const isOpen = !choices.isSolved;
              choices.choose(String(time), tile);
              if (isOpen && time !== answer) onMiss(time);
            }}
          >
            {look === 'words' ? <FitText>{write(time)}</FitText> : <span className="ck-tile-digits"><Digits time={time} isDay={isDay} /></span>}
          </Tile>
        ))}
      </FitPieces>
    </div>
  );
}

import { useRef, useState } from 'react';
import { DragArea, DragPiece, DropTarget, usePress, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { splitTenths } from './amounts.ts';
import { Bar, barLength, PileView } from './Bars.tsx';
import type { FractionsConfig } from './logic.ts';
import { Decimal, Frac, Goal } from './Numbers.tsx';
import type { TenthsRound } from './rounds.ts';
import { pileOf, rowsOf } from './steps.ts';
import { S } from './strings.ts';
import { Table } from './Table.tsx';
import { pitchOf, useSaidEnding, useSaidTask } from './useRound.ts';
import { DecimalWheels, useDecimalWheels } from './DecimalWheels.tsx';
import { fractionWords, isNamed, tenthsWords } from './words.ts';

type Props = StageProps<FractionsConfig, TenthsRound>;

export const TenthsStage = (props: Props) => (props.round.way === 'lay' ? <Lay {...props} /> : <Read {...props} />);

const TRAY = 'tray';
const WORTH = { whole: 10, slice: 1 } as const;
type Piece = keyof typeof WORTH;
const TEN = Array.from({ length: 10 }, () => 'a' as const);

/** Lays whole bars and slices until they are the number. */
function Lay({ round: { tenths, asFraction, room }, env, api }: Props) {
  const { t, n, spoken } = useLocale();
  const [laid, setLaid] = useState(0);
  const [misses, setMisses] = useState(0);
  const [isSolved, setSolved] = useState(false);
  const board = useRef<HTMLDivElement>(null);
  const isOver = isSolved || env.reveal;
  const shown = env.reveal ? tenths : laid;
  const help = Math.max(env.hint, Math.min(misses, 1));
  const asksInTenths = asFraction && isNamed({ above: tenths, below: 10 });

  const nameIn = (say: typeof t) => (asksInTenths ? fractionWords(say, { above: tenths, below: 10 }) : tenthsWords(say, tenths));
  const say = () => api.say(nameIn(spoken));
  useSaidTask(say, env);
  useSaidEnding(isSolved, tenthsWords(t, tenths), () => (asksInTenths ? api.say(spoken(S.sameAs, { one: nameIn(spoken), other: tenthsWords(spoken, tenths) })) : say()), env, api);

  const tell = (value: number) => {
    const { wholes, slices } = splitTenths(value);
    api.announce(t(S.bars, { n: n(wholes), count: n(slices) }));
  };
  const lay = (piece: Piece) => {
    const next = laid + WORTH[piece];
    if (isOver || env.paused || next > room * 10) return false;
    setLaid(next);
    tell(next);
    if (piece === 'slice' && next % 10 === 0) {
      // Ten slices are one whole. That is the moment of this game.
      api.sfx('collect');
      api.sparkle(board.current!.querySelector('.fx-pile'));
    } else api.note(piece === 'whole' ? 60 : pitchOf(next % 10), { instrument: 'marimba', seconds: 0.4 });
    return true;
  };
  const isOnBar = useRef(false);
  const takeBack = usePress<HTMLButtonElement>(() => {
    if (isOver || env.paused || laid === 0) return;
    // Whoever touches a bar takes the bar, and otherwise one slice comes back.
    const next = laid - (isOnBar.current || laid % 10 === 0 ? 10 : 1);
    isOnBar.current = false;
    setLaid(next);
    api.sfx('drop');
    tell(next);
  });
  const check = () => {
    if (laid === 0) return api.sfx('bump');
    const correct = laid === tenths;
    api.attempt({ question: 'number', correct });
    if (!correct) return setMisses(misses + 1);
    setSolved(true);
    api.sparkle(board.current!.querySelector('.fx-pile'));
  };

  const pieces: Piece[] = room > 1 ? ['whole', 'slice'] : ['slice'];
  const { width, height } = useStageSize(board);
  const supply = Math.min(130, Math.max(58, height * 0.25));
  const length = barLength(room, { width: width - 40, height: height - supply - 44 });
  /** What the second hint points at: a whole bar as long as one fits, then slices, and the tray when there is too much on it. */
  const missing = laid + WORTH.whole <= tenths ? 'whole' : laid < tenths ? 'slice' : laid > tenths ? 'back' : null;
  const calling = isOver || env.paused ? null : env.hint > 1 ? missing : env.difficulty === 1 && laid === 0 ? 'slice' : null;
  return (
    <DragArea env={env} api={{ sfx: api.sfx, announce: () => {} }} onDrop={({ pieceId }) => lay(pieceId as Piece)} placeFor={() => TRAY} help={t(S.howToLay)} className="fx-area">
      <Table
        env={env} kind="lay" isOver={isOver} isReady={laid > 0} onReady={check}
        side={
          <Goal label={t(S.sayNumber, { name: nameIn(t) })} words={nameIn(t)} onHear={say}>
            {asksInTenths ? <Frac above={tenths} below={10} /> : <Decimal tenths={tenths} />}
            {(isOver ? asksInTenths : help > 0 && laid > 0) && (
              <span className="fx-made" data-right={isOver || undefined} key={misses}>
                {isOver && <i>=</i>}
                <Decimal tenths={shown} />
              </span>
            )}
          </Goal>
        }
      >
        <div ref={board} className="fx-lay">
          <DropTarget id={TRAY} label={t(S.tray)} className="fx-tray" waitAt={0.9}>
            {length > 0 && (
              <button type="button" className="fx-pile-button" data-calling={calling === 'back' || undefined} aria-label={t(S.takeBack)} disabled={isOver || laid === 0} {...takeBack} onPointerDownCapture={({ target }) => (isOnBar.current = (target as Element).closest('[data-whole]') !== null)}>
                <PileView pile={pileOf(shown)} length={length} hasTray={!isOver && shown < room * 10} isCounted={help > 0} />
              </button>
            )}
          </DropTarget>
          <div className="fx-supply" style={{ height: supply }} data-over={isOver || undefined}>
            {pieces.map((piece) => (
              <DragPiece key={piece} id={piece} copy label={t(piece === 'whole' ? S.addWhole : S.addSlice)} disabled={isOver} className="fx-supply-piece">
                <span className="fx-plinth" data-piece-kind={piece} data-calling={calling === piece || undefined}>
                  {piece === 'whole' ? <Bar tones={TEN} /> : <span className="fx-slice" data-tone="a" />}
                </span>
              </DragPiece>
            ))}
          </div>
        </div>
      </Table>
    </DragArea>
  );
}

/** Looks at the bars and turns the wheels until they say how much it is. */
function Read({ config, round, env, api }: Props) {
  const { t, n, spoken } = useLocale();
  const { tenths, room } = round;
  const board = useRef<HTMLDivElement>(null);
  const wheels = useDecimalWheels({ answer: tenths, env, api, onRight: () => api.sparkle(board.current!.querySelector('.fx-pile')) });
  const { isSolved, isOver } = wheels;
  useSaidEnding(isSolved, tenthsWords(t, tenths), () => api.say(tenthsWords(spoken, tenths)), env, api);

  const { width, height } = useStageSize(board);
  const pile = pileOf(tenths);
  const length = barLength(Math.max(rowsOf([pile]), Math.min(3, room)), { width: width - 40, height: height - 56 });
  const { wholes, slices } = splitTenths(tenths);
  return (
    <Table env={env} kind="read" isAnswer isOver={isOver} isReady={wheels.isTouched} onReady={wheels.check} side={<DecimalWheels wheels={wheels} most={config.levels[env.difficulty].wholes} env={env} />}>
      <div ref={board} className="fx-lay" role="img" aria-label={t(S.bars, { n: n(wholes), count: n(slices) })}>
        <div className="fx-tray">{length > 0 && <PileView pile={pile} length={length} hasTray isCounted={wheels.isHelped || isOver} />}</div>
      </div>
    </Table>
  );
}

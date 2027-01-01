import { useState, type CSSProperties } from 'react';
import { DragArea, DragPiece, DropTarget, StageLayout, Tile, useMarks, type Drop, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { CodesConfig, CodesRound } from './logic.ts';
import { ExplainedNumeral, Numeral, RomanClock, StickPile } from './numerals.tsx';
import { Panel } from './Panel.tsx';
import { partsOf, reasonAgainst, toRoman, WORTH, worthOf, type Reason, type Stone } from './roman.ts';
import { S } from './strings.ts';
import { useSums } from './sums.ts';
import { useHintFor, useKeys, useSaidEnding, useSaidHint, useSaidTask, useSolution } from './useRound.ts';

type Props = Omit<StageProps<CodesConfig>, 'round'> & { round: Extract<CodesRound, { kind: 'write-roman' }> };

const ROW = 'row';

/** Puts stones in a row until they are the number, the way the Romans did. */
export function WriteRoman({ round: { value, stones, look, counts }, env, api }: Props) {
  const { t, n, listOf, spoken } = useLocale();
  const numeral = toRoman(value);
  const [row, setRow] = useState('');
  const [reason, setReason] = useState<Reason | null>(null);
  const marks = useMarks(env.speed);
  const isSolved = row === numeral;
  const isOver = isSolved || env.reveal;

  const sums = useSums();
  useSaidTask(() => api.say(spoken(S.goal, { n: value })), env);
  useSaidEnding(isSolved, () => api.say(String(value)), env, api);
  useSaidHint(numeral.length > 1 ? sums.tell('roman', value) : listOf([numeral, n(value)]), env, api);
  const steps = useSolution({ steps: numeral.length - row.length, onStep: () => api.sfx('drop'), say: () => api.say(sums.tell('roman', value)), text: t(S.shown, { name: numeral }) }, env, api);

  const textOf = (reason: Reason, say = t) =>
    reason.kind === 'before' ? say(S.before, { small: reason.part[0], big: reason.part[1], n: n(reason.value) }) : reason.kind === 'bigFirst' ? say(S.bigFirst) : say(S.tooMuch, { n: n(reason.worth) });

  const put = (stone: Stone, element: Element | null) => {
    if (isOver || env.paused) return false;
    const next = row + stone;
    if (!numeral.startsWith(next)) {
      api.attempt({ question: 'numeral', correct: false });
      const why = reasonAgainst(value, row.length, stone);
      setReason(why);
      api.announce(textOf(why));
      void api.say(textOf(why, spoken));
      return false;
    }
    setReason(null);
    setRow(next);
    api.announce(counts ? `${next}. ${t(S.soFar, { n: n(worthOf(next)) })}` : next);
    if (next !== numeral) return true;
    api.attempt({ question: 'numeral', correct: true });
    api.sparkle(element);
    return true;
  };
  const drop = ({ pieceId, target }: Drop) => put(pieceId as Stone, target);
  useKeys(!isOver && !env.paused, ({ key }) => {
    const stone = stones.find((stone) => stone === key.toUpperCase());
    if (!stone) return false;
    if (!put(stone, document.querySelector(`[data-target="${ROW}"]`))) marks.flash(stone, 'retry');
    return true;
  });

  const shown = numeral.slice(0, row.length + steps);
  const rows = numeral.length > 9 ? 2 : 1;
  const next = useHintFor(row.length, env) > 1 && !isOver ? numeral[row.length] : undefined;
  return (
    <DragArea env={env} api={{ sfx: api.sfx, announce: () => {} }} onDrop={drop} placeFor={() => ROW} help={t(S.howToStones)} className="codes-area" dir="ltr">
      <StageLayout
        env={env}
        question={{
          count: 1,
          aspect: look === 'plain' ? 1.55 : 1.35,
          max: 640,
          children: (
            <Panel look="build">
              <div className="codes-build-top">
                {look === 'clock' && <RomanClock hour={value} isMissing={!isOver} className="codes-clock" />}
                <span className="codes-goal">
                  <b>{n(value)}</b>
                  {look === 'sticks' && <StickPile value={value} className="codes-pile" />}
                </span>
              </div>
              <DropTarget id={ROW} label={t(S.row)} className="codes-row" dir="ltr" data-solved={isOver || undefined} style={{ '--rows': rows, '--per-row': Math.ceil(numeral.length / rows) } as CSSProperties}>
                {/* Sized for the finished numeral, so that no stone changes its size on the way. */}
                {[...shown].map((stone, i) => (
                  <span key={i} className="codes-stone">
                    <Numeral text={stone} />
                  </span>
                ))}
                {shown !== numeral && <i className="codes-place" />}
              </DropTarget>
              <span className="codes-why" aria-hidden>
                {reason ? (
                  <Why reason={reason} text={textOf(reason)} />
                ) : env.hint > 0 || isOver ? (
                  <Sum value={value} />
                ) : (
                  counts && row !== '' && <b dir="ltr">= {n(worthOf(row))}</b>
                )}
              </span>
            </Panel>
          ),
        }}
        tray={{
          count: stones.length,
          max: stones.length > 3 ? 96 : 130,
          children: stones.map((stone) => (
            <DragPiece key={stone} id={stone} label={listOf([stone, n(WORTH[stone])])} copy disabled={isOver}>
              <Tile paint="#f2c078" className="codes-stone-tile" state={stone === next ? 'hint' : marks.of(stone)}>
                <Numeral text={stone} />
                {counts && <small>{n(WORTH[stone])}</small>}
              </Tile>
            </DragPiece>
          )),
        }}
      />
    </DragArea>
  );
}

/** What the number is made of, in the order of the stones: 47 = 40 + 7. A single part is explained by its stones: 40 = 50 − 10. */
function Sum({ value }: { value: number }) {
  const { n } = useLocale();
  const digits = [...String(value)].map((digit, i, all) => Number(digit) * 10 ** (all.length - 1 - i)).filter((part) => part > 0);
  const [first, ...others] = partsOf(value);
  const isTakenAway = others.length === 0 && first.text.length === 2;
  const sum =
    digits.length > 1 ? digits.map(n).join(' + ')
    : isTakenAway ? `${n(WORTH[first.text[1] as Stone])} − ${n(WORTH[first.text[0] as Stone])}`
    : partsOf(value).map((part) => n(part.value)).join(' + ');
  return (
    <b dir="ltr">
      {n(value)}
      {sum !== n(value) && ` = ${sum}`}
    </b>
  );
}

/** Why a stone does not come next, as a picture and in words. */
function Why({ reason, text }: { reason: Reason; text: string }) {
  return (
    <span className="codes-reason">
      {reason.kind === 'before' && <ExplainedNumeral value={reason.value} below={reason.value < 10 ? 'sticks' : null} className="codes-reason-picture" />}
      <span>{text}</span>
    </span>
  );
}

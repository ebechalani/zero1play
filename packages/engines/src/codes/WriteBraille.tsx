import { useEffect, useEffectEvent, useState } from 'react';
import { StageLayout, useMarks, usePress, type PieceState, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { CodesConfig, CodesRound } from './logic.ts';
import { nameOfLetter, written } from './names.ts';
import { LetterRow, Meaning, Panel, Table, TableButton } from './Panel.tsx';
import { wordAspect } from './ReadSigns.tsx';
import { Cell, PLACES } from './signs.tsx';
import { S } from './strings.ts';
import { signOf } from './tables.ts';
import { useKeys, useSaidEnding, useToldSolution } from './useRound.ts';

type Props = Omit<StageProps<CodesConfig>, 'round'> & { round: Extract<CodesRound, { kind: 'write' }> };

/** The places of the fingers on a braille typewriter, on every keyboard of the world. */
const KEYS: Record<string, string> = { KeyF: '1', KeyD: '2', KeyS: '3', KeyJ: '4', KeyK: '5', KeyL: '6' };
/** So long a letter can be looked at before the next one begins. */
const MOMENT = 700;

/** Raises the dots of a letter, one letter after the other. */
export function WriteBraille({ round: { word, model, pictureId }, roundIndex, env, api }: Props) {
  const { t, lang, n } = useLocale();
  const letters = [...word];
  const isWord = letters.length > 1;
  const [at, setAt] = useState(0);
  const [raised, setRaised] = useState('');
  const [isTableOpen, setTableOpen] = useState(false);
  const marks = useMarks(env.speed);
  const isSolved = at === letters.length;
  const isOver = isSolved || env.reveal;
  const letter = letters[Math.min(at, letters.length - 1)];
  const sign = signOf('braille', lang, letter);
  const isComplete = raised.length === sign.length;
  const picture = pictureId ? env.resource(pictureId) : undefined;

  useSaidEnding(isSolved, () => (picture ? api.sayResource(picture) : api.say(isWord ? word : nameOfLetter(word, lang))), env, api);
  useToldSolution(env.reveal, `${t(S.shown, { name: nameOfLetter(letter, lang) })} ${t(S.dots, { list: [...sign].map((dot) => n(Number(dot))).join(' ') })}`, api);

  const goOn = useEffectEvent(() => {
    setAt(at + 1);
    if (at + 1 < letters.length) setRaised('');
  });
  useEffect(() => {
    if (!isComplete || isSolved) return;
    // The last one is ready at once, so that nobody loses it who leaves now.
    const timer = setTimeout(goOn, at === letters.length - 1 ? 0 : MOMENT / env.speed);
    return () => clearTimeout(timer);
  }, [isComplete, isSolved, at, letters.length, env.speed]);

  const press = (dot: string, button?: Element | null) => {
    if (isOver || env.paused || isComplete || raised.includes(dot)) return;
    if (!sign.includes(dot)) {
      api.attempt({ question: String(at), correct: false, resourceId: pictureId });
      marks.flash(dot, 'retry');
      return api.announce(t(S.notThis, { name: t(S.dot, { n: n(Number(dot)) }) }));
    }
    const next = raised + dot;
    api.note([60, 64, 67, 72, 76, 79][next.length - 1], { instrument: 'marimba' });
    api.announce(t(S.raised, { name: t(S.dot, { n: n(Number(dot)) }) }));
    setRaised(next);
    if (next.length < sign.length) return;
    api.attempt({ question: String(at), correct: true, resourceId: pictureId });
    api.sparkle(button?.closest('.codes-pad') ?? null);
  };
  useKeys(!isOver && !env.paused && !isTableOpen, ({ code }) => {
    const dot = KEYS[code] ?? /^(?:Digit|Numpad)([1-6])$/.exec(code)?.[1];
    if (dot) press(dot, document.querySelector('.codes-pad > button'));
    return dot !== undefined;
  });

  const shown = env.reveal || isSolved ? sign : raised;
  const stateOf = (dot: string): PieceState => (!isOver && env.hint > 1 && sign.includes(dot) && !raised.includes(dot) ? 'hint' : marks.of(dot));

  return (
    <>
      <StageLayout
        env={env}
        className="codes-bare"
        question={{
          count: 1,
          aspect: isWord ? wordAspect(letters.length) : 1.45,
          max: isWord ? 560 : 440,
          children: (
            <Panel look={isWord ? 'word' : 'write'}>
              {isWord ? (
                <>
                  <div className="codes-word-top">
                    <TableButton code="braille" isCalling={at === 0 && raised === '' && !isOver} onPress={() => setTableOpen(true)} />
                    <span className="codes-purpose">{t(S.fingers)}</span>
                    <Meaning word={word} pictureId={pictureId} isKnown env={env} />
                  </div>
                  <LetterRow code="braille" word={word} at={at} given="letters" partly={<Cell dots={env.hint > 0 ? sign : raised} />} env={env} />
                </>
              ) : (
                <>
                  <b className="codes-big-letter">{written(word, lang)}</b>
                  {model || env.hint > 0 || isOver ? <Cell dots={sign} className="codes-model" /> : <TableButton code="braille" isCalling={raised === ''} onPress={() => setTableOpen(true)} />}
                </>
              )}
            </Panel>
          ),
        }}
        tray={{
          count: 1,
          aspect: 0.76,
          max: 420,
          children: (
            <div className="codes-pad" dir="ltr" data-solved={isSolved || isComplete || undefined}>
              {PLACES.map((dot) => (
                <Key key={dot} dot={dot} label={t(S.dot, { n: n(Number(dot)) })} isRaised={shown.includes(dot)} state={stateOf(dot)} isCalling={roundIndex === 0 && model && raised === '' && dot === sign[0] && !isOver} isOff={isOver || env.paused} onPress={(button) => press(dot, button)}>
                  {n(Number(dot))}
                </Key>
              ))}
            </div>
          ),
        }}
      />
      {isTableOpen && <Table code="braille" at={env.hint > 0 ? letter : undefined} onClose={() => setTableOpen(false)} />}
    </>
  );
}

interface KeyProps {
  dot: string;
  label: string;
  isRaised: boolean;
  isCalling: boolean;
  isOff: boolean;
  state: PieceState;
  children: string;
  onPress(button: HTMLButtonElement): void;
}

function Key({ dot, label, isRaised, isCalling, isOff, state, children, onPress }: KeyProps) {
  const press = usePress<HTMLButtonElement>(onPress);
  return (
    <button type="button" className="codes-dot-key" data-key={dot} data-raised={isRaised || undefined} data-state={state} data-calling={isCalling || undefined} aria-label={label} aria-pressed={isRaised} aria-disabled={isOff || undefined} {...press}>
      <i aria-hidden>
        <span>{children}</span>
      </i>
    </button>
  );
}

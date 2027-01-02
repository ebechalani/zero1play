import { useEffect, useEffectEvent, useState } from 'react';
import { StageLayout, useLater, useMarks, usePress, type PieceState, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { CodesConfig, CodesRound } from './logic.ts';
import { nameOfLetter, written } from './names.ts';
import { LetterRow, Meaning, Panel, Purpose, Table, TableButton } from './Panel.tsx';
import { wordAspect } from './ReadSigns.tsx';
import { Cell, PLACES } from './signs.tsx';
import { S } from './strings.ts';
import { saidWord, signOf } from './tables.ts';
import { useHintFor, useKeys, useSaidEnding, useSaidHint, useSaidTask, useSolution } from './useRound.ts';

type Props = Omit<StageProps<CodesConfig>, 'round'> & { round: Extract<CodesRound, { kind: 'write' }> };

/** The places of the fingers on a braille typewriter, on every keyboard of the world. */
const KEYS: Record<string, string> = { KeyF: '1', KeyD: '2', KeyS: '3', KeyJ: '4', KeyK: '5', KeyL: '6' };
/** So long a letter can be looked at before the next one begins. */
const MOMENT = 700;

/** Raises the dots of a letter, one letter after the other. */
export function WriteBraille({ round: { word, model, pictureId }, roundIndex, env, api }: Props) {
  const { t, lang, n, spoken } = useLocale();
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

  const { later } = useLater(env.held);
  const hint = useHintFor(at, env);
  const say = () => (picture ? api.sayResource(picture) : api.say(isWord ? saidWord(lang, word) : nameOfLetter(word, lang)));
  /** "L. Dots 1 2 3": the same numbers stand on the keys. */
  const explained = `${nameOfLetter(letter, lang)}. ${spoken(S.dots, { list: [...sign].join(' ') })}`;
  useSaidTask(say, env);
  useSaidHint(explained, env, api);
  useSaidEnding(isSolved, say, env, api);
  // A letter appears dot by dot, a word letter by letter.
  const missing = [...sign].filter((dot) => !raised.includes(dot));
  const steps = useSolution(
    { steps: isWord ? letters.length - at : missing.length, onStep: (step) => tone(isWord ? step : raised.length + step), say: isWord ? say : () => api.say(explained), text: `${t(S.shown, { name: word })} ${isWord ? '' : explained}` },
    env,
    api,
  );

  const goOn = useEffectEvent(() => {
    setAt(at + 1);
    if (at + 1 < letters.length) setRaised('');
  });
  useEffect(() => {
    if (!isComplete || isOver) return;
    // The last one is ready at once, so that nobody loses it who leaves now.
    return later(goOn, at === letters.length - 1 ? 0 : MOMENT / env.speed);
  }, [isComplete, isOver, at, letters.length, env.speed, later]);

  const tone = (at: number) => api.note([60, 64, 67, 72, 76, 79][at % 6], { instrument: 'marimba' });
  const press = (dot: string, button?: Element | null) => {
    if (isOver || env.paused) return;
    if (isComplete) {
      // Quick children begin the next letter before this one has left. A dot that is tapped twice is not meant for it.
      const next = signOf('braille', lang, letters[at + 1] ?? letter);
      if (at + 1 === letters.length || raised.endsWith(dot) || !next.includes(dot)) return;
      setAt(at + 1);
      return raise(dot, '', next, at + 1, button);
    }
    if (raised.includes(dot)) return;
    if (!sign.includes(dot)) {
      api.attempt({ question: String(at), correct: false, resourceId: pictureId });
      marks.flash(dot, 'retry');
      return api.announce(t(S.notThis, { name: t(S.dot, { n: n(Number(dot)) }) }));
    }
    raise(dot, raised, sign, at, button);
  };
  const raise = (dot: string, before: string, sign: string, at: number, button?: Element | null) => {
    const next = before + dot;
    tone(next.length - 1);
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

  const shown =
    isSolved ? sign
    : !env.reveal ? raised
    : isWord ? (steps > 0 ? signOf('braille', lang, letters[at + steps - 1]) : raised)
    : raised + missing.slice(0, steps).join('');
  /** Where the dots can be seen anyway, the first hint shows where to begin. */
  const hinted = hint > 1 ? missing : hint > 0 && model ? missing.slice(0, 1) : [];
  const stateOf = (dot: string): PieceState => (!isOver && hinted.includes(dot) ? 'hint' : marks.of(dot));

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
                    <Purpose />
                    <Meaning word={word} pictureId={pictureId} isKnown env={env} />
                  </div>
                  <LetterRow code="braille" word={word} at={at + (isWord ? steps : 0)} given="letters" partly={!env.reveal && <Cell dots={hint > 0 ? sign : raised} />} isShown={env.reveal} />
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
      {isTableOpen && !env.reveal && <Table code="braille" at={hint > 0 ? letter : undefined} onClose={() => setTableOpen(false)} />}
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

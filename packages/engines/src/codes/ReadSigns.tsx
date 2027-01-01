import { useRef, useState } from 'react';
import { StageLayout, Tile, useMarks, usePress, useStageSize, type PieceState, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { CodesConfig, CodesRound } from './logic.ts';
import { Bulb } from './machines.tsx';
import { nameOfLetter, written } from './names.ts';
import { LetterRow, Meaning, Panel, Purpose, Table, TableButton } from './Panel.tsx';
import { Beats, Cell, Sign } from './signs.tsx';
import { S } from './strings.ts';
import { saidWord, signOf } from './tables.ts';
import { useHintFor, useSaidEnding, useSolution } from './useRound.ts';
import { useSignal } from './useSignal.ts';

type Props = Omit<StageProps<CodesConfig>, 'round'> & { round: Extract<CodesRound, { kind: 'read' }> };

/** Somebody wrote this in signs. Which letter is it, or which word? */
export function ReadSigns({ round: { code, word, choices, signs, pictureId }, env, api }: Props) {
  const { t, lang, n } = useLocale();
  const letters = [...word];
  const isWord = letters.length > 1;
  const [at, setAt] = useState(0);
  const [tried, setTried] = useState<readonly string[]>([]);
  const [isTableOpen, setTableOpen] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const marks = useMarks(env.speed);
  // On a phone lying on its side the card needs all the width it can get, and on one standing upright a letter lies above its choices.
  const { width, height } = useStageSize(stage);
  const isFlat = height < 360 && width > height;
  const isTall = height > width;
  const isSolved = at === letters.length;
  const isOver = isSolved || env.reveal;
  const answer = letters[Math.min(at, letters.length - 1)];
  const sign = signOf(code, lang, answer);
  const signal = useSignal(code === 'morse' ? sign : '', at, !isOver && !env.paused, env, api);
  const picture = pictureId ? env.resource(pictureId) : undefined;

  const say = () => (picture ? api.sayResource(picture) : api.say(isWord ? saidWord(lang, word) : nameOfLetter(word, lang)));
  useSaidEnding(isSolved, say, env, api);
  const steps = useSolution({ steps: isWord ? letters.length - at : 0, onStep: (step) => api.note(64 + 2 * step, { instrument: 'marimba' }), say, text: t(S.shown, { name: word }) }, env, api);
  const known = at + steps;

  const choose = (letter: string, tile: HTMLElement) => {
    if (isOver || env.paused) return;
    const correct = letter === answer;
    // A small hand often taps twice. The second tap was not meant for the next letter.
    if (!correct && marks.of(letter) === 'correct') return;
    api.attempt({ question: String(at), correct, resourceId: pictureId });
    if (!correct) {
      marks.flash(letter, 'retry');
      setTried([...tried, letter]);
      return api.announce(t(S.notThis, { name: nameOfLetter(letter, lang) }));
    }
    if (isWord) marks.flash(letter, 'correct');
    api.sparkle(tile);
    api.announce(t(S.right, { name: nameOfLetter(letter, lang) }));
    setTried([]);
    setAt(at + 1);
  };

  // The first hint leaves two letters, the second only the right one.
  const hint = useHintFor(at, env);
  const decoy = choices.find((letter) => letter !== answer && !tried.includes(letter));
  const stateOf = (letter: string): PieceState => {
    if (isOver) return !isWord && letter === word ? 'correct' : isWord && !env.reveal ? 'idle' : 'disabled';
    const mark = marks.of(letter);
    if (mark !== 'idle' || hint === 0) return mark;
    return letter === answer || (hint === 1 && letter === decoy) ? 'hint' : 'idle';
  };
  const described = code === 'braille' ? t(S.dots, { list: [...sign].map((dot) => n(Number(dot))).join(' ') }) : [...sign].map((beat) => t(beat === '-' ? S.long : S.short)).join(' ');

  return (
    <div ref={stage} className="codes-area">
      <StageLayout
        env={env}
        direction={isTall ? 'column' : undefined}
        question={{
          count: 1,
          aspect: isWord ? wordAspect(letters.length) : code === 'morse' ? 1.6 : isTall ? 1.5 : 0.74,
          max: isWord ? 620 : code === 'braille' ? 400 : 560,
          children: (
            <Panel look={isWord ? 'word' : code === 'braille' && isTall ? 'write' : code}>
              <span className="sr-only" aria-live="polite">
                {t(isWord ? S.whichWord : S.whichLetter)} {described}
              </span>
              {isWord ? (
                <>
                  <div className="codes-word-top">
                    <TableButton code={code} isCalling={hint > 0 && !isOver} onPress={() => setTableOpen(true)} />
                    {code === 'morse' && <SignalButton signal={signal} label={t(S.replay)} sign={sign} />}
                    {code === 'braille' && <Purpose />}
                    <Meaning word={word} pictureId={pictureId} isKnown={known === letters.length} env={env} />
                  </div>
                  <LetterRow code={code} word={word} at={known} given="signs" isShown={env.reveal} />
                </>
              ) : code === 'braille' ? (
                <>
                  <FeelCell dots={sign} onFeel={(isRaised) => !env.paused && api.note(isRaised ? 72 : 48, { instrument: isRaised ? 'marimba' : 'tok', volume: isRaised ? 0.8 : 0.25 })} />
                  <span className="codes-purpose">{t(S.fingers)}</span>
                </>
              ) : (
                <SignalButton signal={signal} label={t(S.replay)} sign={sign} />
              )}
            </Panel>
          ),
        }}
        tray={{
          count: choices.length,
          aspect: signs ? (code === 'morse' ? 1.05 : isTall ? 0.77 : 0.72) : 1,
          cols: (isWord && isFlat) || (signs && isTall && choices.length > 4) ? 3 : undefined,
          max: signs ? 190 : 96,
          children: choices.map((letter) => (
            <Tile key={letter} state={stateOf(letter)} label={nameOfLetter(letter, lang)} className="codes-letter-tile" onPress={(tile) => choose(letter, tile)}>
              <b>{written(letter, lang)}</b>
              {signs && <Sign code={code} sign={signOf(code, lang, letter)} />}
            </Tile>
          )),
        }}
      />
      {isTableOpen && !env.reveal && <Table code={code} at={hint > 1 ? answer : undefined} onClose={() => setTableOpen(false)} />}
    </div>
  );
}

/** The shape of the card for a word: a line for its meaning above, and all letters below. */
export const wordAspect = (letters: number) => Math.max(1.25, (letters * 0.62 + 0.3) / 1.62);

/** The bulb that shines while a signal is heard, and the strip of paper beside it. A touch plays it again. */
export function SignalButton({ signal, sign, label, done }: { signal: { isLit: boolean; at: number; play(): void }; sign: string; label: string; done?: number }) {
  const press = usePress<HTMLButtonElement>(() => signal.play());
  return (
    <button type="button" className="codes-signal" dir="ltr" aria-label={label} {...press}>
      <Bulb isOn={signal.isLit} className="codes-bulb" />
      <span className="codes-tape">
        <Beats sign={sign} at={signal.at} done={done} />
      </span>
    </button>
  );
}

/** Fingers feel their way over the cell, and every dot answers. */
function FeelCell({ dots, onFeel }: { dots: string; onFeel(isRaised: boolean): void }) {
  const last = useRef<Element | null>(null);
  const feel = (x: number, y: number) => {
    const dot = document.elementFromPoint(x, y)?.closest<HTMLElement>('.codes-feel [data-dot]') ?? null;
    if (dot === last.current) return;
    last.current = dot;
    if (!dot) return;
    onFeel(dot.dataset.raised !== undefined);
    dot.animate([{ transform: 'none' }, { transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 260 });
  };
  return (
    <span
      className="codes-feel"
      onPointerDown={(event) => feel(event.clientX, event.clientY)}
      onPointerMove={(event) => event.buttons > 0 && feel(event.clientX, event.clientY)}
      onPointerUp={() => void (last.current = null)}
    >
      <Cell dots={dots} />
    </span>
  );
}

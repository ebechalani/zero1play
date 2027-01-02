import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { useAudio } from '@zero1/audio';
import { Keyboard, PadStage, useKeys, useLetters, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { RoundButton, ToyButton } from '@zero1/ui';
import type { TypingConfig, WriteRound } from './logic.ts';
import { S } from './strings.ts';

/** Signs on one page. */
const FULL = 600;
/** Heights of the letters in pixels. A long text gets smaller by itself. */
const SIZES = [16, 20, 26, 34, 44, 58, 76, 96, 120];

/** Colours of the ink. All of them can be read on white. */
const INKS = ['#1e2a5a', '#d92f4b', '#1f56d6', '#1d7d45', '#7440dc', '#b9520b'];
/** Five notes that sound well in any order, two octaves of them. Every letter has its own. */
const TUNE = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81];
/** Pixels between the buttons. */
const GAP = 6;

/** Where the buttons lie, and how large they can be: beside the page when there is room, so that the page can be high. */
function toolsIn({ width, height }: { width: number; height: number }) {
  const size = (room: number, count: number) => Math.max(40, Math.min(64, (room - 12 - (count - 1) * GAP) / count));
  if (width > 480 && height < 400) return { place: 'block', tool: size(height, 3) };
  if (height > 260 && (width > 480 || height > width)) return { place: 'column', tool: size(height, 5) };
  return { place: 'row', tool: size(width, 5) };
}

/** A sheet of paper. A child writes what it likes, and nobody corrects it. */
export function Write({ config, env, api }: StageProps<TypingConfig, WriteRound>) {
  const { t, n, lang, dir, spoken } = useLocale();
  const audio = useAudio();
  const [text, setText] = useState('');
  const [letterCase, setLetterCase] = useState<'lower' | 'upper'>('lower');
  const [ink, setInk] = useState(0);
  const [wish, setWish] = useState(5);
  /** What fits, when it is less than the wish. */
  const [size, setSize] = useState(wish);
  const isFinished = useRef(false);
  const game = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(game);
  const letters = useLetters();

  useLayoutEffect(() => {
    const sheet = paper.current!;
    let next = wish;
    const fits = () => {
      sheet.style.fontSize = `${SIZES[next]}px`;
      return sheet.scrollHeight <= sheet.clientHeight + 1 && sheet.scrollWidth <= sheet.clientWidth + 1;
    };
    while (!fits() && next > 0) next--;
    setSize(next);
    // On a very full page the last line matters most.
    sheet.scrollTop = sheet.scrollHeight;
  }, [text, wish, width, height, letters]);

  const canWrite = !env.paused;
  const add = (sign: string): void | false => {
    if (!canWrite) return;
    if ([...text].length >= FULL) return false;
    setText(text + sign);
    // A page is also a little tune.
    if (sign.trim() === '') api.note(48, { instrument: 'woodblock', volume: 0.5 });
    else api.note(TUNE[sign.toLowerCase().codePointAt(0)! % TUNE.length], { instrument: 'marimba', volume: 0.5 });
  };
  const erase = () => {
    if (!canWrite || text === '') return;
    setText([...text].slice(0, -1).join(''));
    api.sfx('flip');
  };
  const newLine = () => void add('\n');
  useKeys({ lang, paused: env.paused, onSign: add, onDelete: erase, onEnter: newLine });

  // The page may hold the name of a child. Only a voice that lives in this device may read it.
  const reading = useRef<Promise<unknown>>(null);
  const read = () => {
    const saying = audio.say(text, lang, { toStrangers: spoken(S.lovely) });
    reading.current = saying;
    void saying.then(() => {
      if (reading.current === saying) reading.current = null;
    });
  };
  // A full page takes a minute. Nobody wants to hear it behind a menu.
  useEffect(() => {
    if (!env.held || !reading.current) return;
    reading.current = null;
    audio.stopVoice();
  }, [env.held, audio]);
  const finish = () => {
    if (!canWrite || isFinished.current) return;
    isFinished.current = true;
    // The sound of the finished round follows at once. One is enough.
    api.attempt({ question: 'made', correct: true, quiet: true });
    api.sparkle(paper.current);
    api.complete();
  };

  const { place, tool } = toolsIn({ width, height });
  const isEmpty = text.trim() === '';
  const letter = lang === 'ar' ? 'أ' : 'A';
  return (
    <PadStage
      kind="keyboard"
      share={0.56}
      pad={<Keyboard layout={config.layout} digits space marks letterCase={letterCase} paused={env.paused} silent glow={text === '' ? (lang === 'ar' ? 'م' : 'm') : undefined} onKey={add} onDelete={erase} onEnter={newLine} enter="line" onCase={setLetterCase} />}
    >
      <div ref={game} className="ty-write" data-tools={place} style={{ '--ink': INKS[ink], '--tool': `${tool}px`, '--between': `${GAP}px` } as CSSProperties}>
        <div className="ty-sheet">
          <div ref={paper} className="ty-paper" dir={dir} lang={lang} role="textbox" aria-multiline aria-label={t(S.paper)} tabIndex={0}>
            {text.replace(/\d/g, (digit) => n(Number(digit)))}
            <i className="ty-caret" />
          </div>
        </div>
        <div className="ty-tools">
          <ToyButton color="white" className="ty-tool" aria-label={t(S.smaller)} aria-disabled={size === 0 || undefined} onClick={() => setWish(Math.max(0, size - 1))}>
            <small>{letter}</small>
          </ToyButton>
          <ToyButton color="white" className="ty-tool" aria-label={t(S.bigger)} aria-disabled={size < wish || wish === SIZES.length - 1 || undefined} onClick={() => size === wish && setWish(Math.min(SIZES.length - 1, wish + 1))}>
            <big>{letter}</big>
          </ToyButton>
          <ToyButton color="white" className="ty-tool" aria-label={t(S.ink)} onClick={() => setInk((ink + 1) % INKS.length)}>
            <InkDrop />
          </ToyButton>
          <RoundButton icon="sound" color="yellow" label={t(S.read)} sound={null} disabled={isEmpty} onClick={read} />
          <RoundButton icon="check" color="leaf" label={t(S.done)} sound={null} disabled={isEmpty} onClick={finish} />
        </div>
      </div>
    </PadStage>
  );
}

const InkDrop = () => (
  <svg viewBox="0 0 48 48" aria-hidden>
    <path d="M24 3c2.5 7 15 15 15 27a15 15 0 0 1-30 0C9 18 21.5 10 24 3Z" fill="var(--ink)" />
    <path d="M16.5 27c.5-3.5 2.5-6 4.5-8" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.75" />
  </svg>
);

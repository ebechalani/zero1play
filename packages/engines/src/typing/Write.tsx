import { useLayoutEffect, useRef, useState } from 'react';
import { useAudio } from '@zero1/audio';
import { Keyboard, PadStage, useKeys, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { RoundButton, ToyButton } from '@zero1/ui';
import type { TypingConfig, WriteRound } from './logic.ts';
import { S } from './strings.ts';

/** Signs on one page. */
const FULL = 600;
/** Heights of the letters in pixels. A long text gets smaller by itself. */
const SIZES = [16, 20, 26, 34, 44, 58, 76, 96, 120];

/** A sheet of paper. A child writes what it likes, and nobody corrects it. */
export function Write({ config, env, api }: StageProps<TypingConfig, WriteRound>) {
  const { t, n, lang, dir } = useLocale();
  const audio = useAudio();
  const [text, setText] = useState('');
  const [letterCase, setLetterCase] = useState<'lower' | 'upper'>('lower');
  const [wish, setWish] = useState(5);
  /** What fits, when it is less than the wish. */
  const [size, setSize] = useState(wish);
  const isFinished = useRef(false);
  const game = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(game);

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
  }, [text, wish, width, height]);

  const canWrite = !env.paused;
  const add = (sign: string): void | false => {
    if (!canWrite) return;
    if ([...text].length >= FULL) return false;
    setText(text + sign);
  };
  const erase = () => canWrite && setText([...text].slice(0, -1).join(''));
  const newLine = () => void add('\n');
  useKeys({ lang, paused: env.paused, onSign: add, onDelete: erase, onEnter: newLine });

  // The page may hold the name of a child. Only a voice that lives in this device may read it.
  const read = () => void audio.say(text, lang, { toStrangers: t(S.lovely) });
  const finish = () => {
    if (!canWrite || isFinished.current) return;
    isFinished.current = true;
    api.attempt({ question: 'made', correct: true });
    api.sparkle(paper.current);
    api.complete();
  };

  // Beside the page when there is room for them, so that the page can be high.
  const tools = height >= 300 && width > 300 ? 'column' : width > 480 ? 'block' : 'row';
  const isEmpty = text.trim() === '';
  const letter = lang === 'ar' ? 'أ' : 'A';
  return (
    <PadStage
      kind="keyboard"
      share={0.56}
      pad={<Keyboard layout={config.layout} digits space marks letterCase={letterCase} paused={env.paused} glow={text === '' ? (lang === 'ar' ? 'م' : 'm') : undefined} onKey={add} onDelete={erase} onEnter={newLine} enter="line" onCase={setLetterCase} />}
    >
      <div ref={game} className="ty-write" data-tools={tools}>
        <div className="ty-sheet">
          <div ref={paper} className="ty-paper" dir={dir} lang={lang} role="textbox" aria-multiline aria-label={t(S.paper)} tabIndex={0}>
            {text.replace(/\d/g, (digit) => n(Number(digit)))}
            <i className="ty-caret" />
          </div>
        </div>
        <div className="ty-tools">
          <ToyButton color="white" className="ty-size" aria-label={t(S.smaller)} aria-disabled={size === 0 || undefined} onClick={() => setWish(Math.max(0, size - 1))}>
            <small>{letter}</small>
          </ToyButton>
          <ToyButton color="white" className="ty-size" aria-label={t(S.bigger)} aria-disabled={size < wish || wish === SIZES.length - 1 || undefined} onClick={() => size === wish && setWish(Math.min(SIZES.length - 1, wish + 1))}>
            <big>{letter}</big>
          </ToyButton>
          <RoundButton icon="sound" color="yellow" label={t(S.read)} sound={null} disabled={isEmpty} onClick={read} />
          <RoundButton icon="check" color="leaf" label={t(S.done)} sound={null} disabled={isEmpty} onClick={finish} />
        </div>
      </div>
    </PadStage>
  );
}

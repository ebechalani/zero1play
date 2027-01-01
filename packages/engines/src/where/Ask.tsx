import { useCallback, useEffect, useEffectEvent, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Icon } from '@zero1/art';
import { FitText, usePress, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useT } from '@zero1/i18n';
import { S } from './strings.ts';

/** Milliseconds until the question is heard: long enough to look at the picture first. */
const BEGINNING = 500;

interface VoiceOptions {
  /** With all vowel marks. */
  spoken: string;
  /** Answers that are only written. They are read out after the question, for everybody who cannot read yet. */
  answers?: readonly string[];
  /** The question is still open. */
  isOpen: boolean;
  env: Pick<StageEnv, 'paused' | 'speed'>;
  api: Pick<StageApi, 'say'>;
}
/**
 * Asks when a question begins, and again after a pause. `ask` asks once more, and `stop` is for whoever says
 * something else: the rest is not read any more. `isHeard` belongs to the question, `answer` is the number of the
 * answer that is being read.
 */
export function useQuestion({ spoken, answers = [], isOpen, env: { paused, speed }, api }: VoiceOptions) {
  /** The line that is heard now: first the question, then the answers. */
  const [line, setLine] = useState<number | null>(null);
  const reading = useRef(0);
  const stop = useCallback(() => {
    reading.current++;
    setLine(null);
  }, []);
  const ask = async () => {
    const mine = ++reading.current;
    for (const [i, text] of [spoken, ...answers].entries()) {
      setLine(i);
      const by = await api.say(text);
      if (mine !== reading.current) return;
      // Without a voice nobody has to watch the lines light up.
      if (by === 'none') break;
    }
    setLine(null);
  };
  const begin = useEffectEvent(() => void ask());
  const isAsking = isOpen && !paused;
  useEffect(() => {
    if (!isAsking) return;
    const timer = setTimeout(begin, BEGINNING / speed);
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [isAsking, spoken, speed, stop]);
  return { ask: () => isAsking && void ask(), stop, isHeard: line === 0, answer: line === null ? -1 : line - 1 };
}

export interface AskProps {
  text: string;
  /** What it is about, at the beginning of the line. */
  children?: ReactNode;
  isHeard: boolean;
  style?: CSSProperties;
  onPress(): void;
}
/** The question on a big capsule. Touching it reads it aloud. */
export function Ask({ text, children, isHeard, style, onPress }: AskProps) {
  const t = useT();
  return (
    <button type="button" className="wh-ask" style={style} aria-label={t(S.listen, { text })} data-heard={isHeard || undefined} {...usePress(onPress)}>
      {children}
      <FitText className="wh-ask-text">{text}</FitText>
      <span className="wh-ask-voice">
        <Icon name="sound" />
      </span>
    </button>
  );
}

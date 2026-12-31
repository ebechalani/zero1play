import { useEffect, useEffectEvent, useState, type CSSProperties, type ReactNode } from 'react';
import { Icon } from '@zero1/art';
import { FitText, usePress, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useT } from '@zero1/i18n';
import { S } from './strings.ts';

/** Milliseconds until the question is heard: long enough to look at the picture first. */
const BEGINNING = 500;

interface VoiceOptions {
  /** With all vowel marks. */
  spoken: string;
  /** The question is still open. */
  isOpen: boolean;
  env: Pick<StageEnv, 'paused' | 'speed'>;
  api: Pick<StageApi, 'say'>;
}
/** Asks when a question begins, and again after a pause. Returns what asks once more, and whether it is being asked right now. */
export function useQuestion({ spoken, isOpen, env: { paused, speed }, api }: VoiceOptions) {
  const [isHeard, setHeard] = useState(false);
  const ask = async () => {
    setHeard(true);
    await api.say(spoken);
    setHeard(false);
  };
  const begin = useEffectEvent(() => void ask());
  const isAsking = isOpen && !paused;
  useEffect(() => {
    if (!isAsking) return;
    const timer = setTimeout(begin, BEGINNING / speed);
    return () => clearTimeout(timer);
  }, [isAsking, spoken, speed]);
  return { ask: () => isAsking && void ask(), isHeard: isHeard && isAsking };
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

import { Children, type ReactNode } from 'react';
import { useLocale } from '@zero1/i18n';
import { cx } from '../lib/cx.ts';
import { Words } from '../lib/Words.tsx';
import { K } from '../strings.ts';
import { RoundButton } from './ToyButton.tsx';

export interface SpeechBubbleProps {
  children: ReactNode;
  /** Where the speaker stands. The tail points there. */
  tail?: 'start' | 'end' | 'top' | 'bottom' | 'none';
  /** Reads the text aloud. Adds a listen button. */
  onListen?(): void;
  /** True while the voice is speaking. */
  speaking?: boolean;
  size?: 'md' | 'lg';
  /** Read the text aloud to screen readers when it changes. */
  live?: boolean;
  /** Many words flow around the button, and scroll when there is no room for all of them. */
  wordy?: boolean;
  /** What belongs to many words and stays in sight below them, for example a button. */
  foot?: ReactNode;
  className?: string;
}

/** Children read "a-t-il" as one word, so it stays on one line: U+2060 forbids the break behind a hyphen. */
const joined = (words: ReactNode) => Children.map(words, (part) => (typeof part === 'string' ? part.replace(/(?<=\p{L})-(?=\p{L})/gu, '-\u2060') : part));

/** What a character says. Grows with its text. */
export function SpeechBubble({ children, tail = 'start', onListen, speaking = false, size = 'md', live = false, wordy = false, foot, className }: SpeechBubbleProps) {
  const { t, dir } = useLocale();
  const text = (
    <div className="z1-bubble-text" aria-live={live ? 'polite' : undefined}>
      <Words>{joined(children)}</Words>
    </div>
  );
  const listen = onListen && (
    // `float: inline-end` is younger than the oldest browsers that we support.
    <span className="z1-bubble-listen" data-speaking={speaking || undefined} style={wordy ? { float: dir === 'rtl' ? 'left' : 'right' } : undefined}>
      <RoundButton icon="sound" label={t(K.listen)} color="yellow" sound={null} onClick={onListen} />
    </span>
  );
  return (
    <div className={cx('z1-bubble', className)} data-tail={tail} data-size={size} data-wordy={wordy || undefined}>
      {wordy ? (
        <>
          <div className="z1-bubble-flow">
            {listen}
            {text}
          </div>
          {foot && <div className="z1-bubble-foot">{foot}</div>}
        </>
      ) : (
        <>
          {text}
          {listen}
        </>
      )}
    </div>
  );
}

import type { CSSProperties, ReactNode } from 'react';
import { Icon } from '@zero1/art';
import { FitText, usePress } from '@zero1/engine-sdk';
import { useT } from '@zero1/i18n';
import { S } from './strings.ts';

/** The question, or what there is to tell, on a big capsule above the map. Touching it reads it aloud. */
export function Ask({ text, children, isTale = false, isHeard = false, isDone = false, style, onPress }: { text: string; children?: ReactNode; isTale?: boolean; isHeard?: boolean; isDone?: boolean; style: CSSProperties; onPress(): void }) {
  const t = useT();
  return (
    <button type="button" className="mp-ask" style={style} data-tale={isTale || undefined} data-heard={isHeard || undefined} aria-label={`${text} ${t(S.again)}`} {...usePress(onPress)}>
      {children}
      <FitText key={text} className="mp-ask-text">{text}</FitText>
      <span className="mp-ask-voice" data-done={isDone || undefined}>
        <Icon name={isDone ? 'check' : 'sound'} />
      </span>
    </button>
  );
}

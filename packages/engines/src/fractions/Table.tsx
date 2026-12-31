// How every game lies on the stage: what is asked and the button that says "ready" on one side, the things on the other.
import { useRef, type ReactNode } from 'react';
import { RoundButton } from '@zero1/ui';
import { useLocale } from '@zero1/i18n';
import { useKeys, useStageSize, type StageEnv } from '@zero1/engine-sdk';
import { Paints } from './Paints.tsx';
import { S } from './strings.ts';

export interface TableProps {
  env: StageEnv;
  /** What is asked, or the wheels. */
  side: ReactNode;
  /** The side comes after the things: first look, then answer. */
  isAnswer?: boolean;
  onReady(): void;
  isOver: boolean;
  /** Something was done, so the button may be interesting now. */
  isReady: boolean;
  kind: string;
  children: ReactNode;
}

export function Table({ env, side, isAnswer = false, onReady, isOver, isReady, kind, children }: TableProps) {
  const { t } = useLocale();
  const isStill = isOver || env.paused;
  const table = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(table);
  useKeys({ lang: env.lang, paused: isStill, signs: 'digits', onSign: () => {}, onEnter: onReady });
  return (
    <div ref={table} className="fx" data-kind={kind} data-answer={isAnswer || undefined}>
      <Paints />
      <div className="fx-side">
        {side}
        <span className="fx-ready" data-calling={(isReady && !isStill) || undefined} data-over={isOver || undefined}>
          <RoundButton icon="check" color="leaf" size={Math.min(width, height) > 440 ? 'xl' : 'lg'} label={t(S.ready)} disabled={isOver} onClick={() => !isStill && onReady()} />
        </span>
      </div>
      <div className="fx-board" dir="ltr">
        {children}
      </div>
    </div>
  );
}

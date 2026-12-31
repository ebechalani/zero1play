// Beside the park: how many moves were made, one move back, and from the beginning.
import type { CSSProperties, Ref } from 'react';
import { Icon } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { RoundButton } from '@zero1/ui';
import { LIP, type Table } from './layout.ts';
import { S } from './strings.ts';

interface ToolsProps {
  table: Table;
  /** Null when nobody counts. */
  count: { moves: number; best: number; isBest: boolean } | null;
  canUndo: boolean;
  canRestart: boolean;
  signRef: Ref<HTMLSpanElement>;
  onUndo(): void;
  onRestart(): void;
}

export function Tools({ table: { tools, isWide }, count, canUndo, canRestart, signRef, onUndo, onRestart }: ToolsProps) {
  const { t, n, dir } = useLocale();
  const { x, y, width, height, cap } = tools;
  const style = { left: x, top: y, width, height, '--size': `${cap}px`, '--cap': `${cap}px`, '--lip': `${cap * LIP}px` } as CSSProperties;
  const button = { fontSize: cap * 0.42, '--cap': `${cap}px`, '--lip': `${cap * LIP}px` } as CSSProperties;
  return (
    <div className="tf-tools" dir={dir} data-column={isWide || undefined} style={style}>
      {count && (
        <span ref={signRef} className="tf-sign" role="img" aria-label={t(S.count, { moves: n(count.moves), best: n(count.best) })}>
          <b key={count.moves}>{n(count.moves)}</b>
          <span data-best={count.isBest || undefined}><Icon name="star" />{n(count.best)}</span>
        </span>
      )}
      <RoundButton icon="undo" label={t(S.undo)} color="yellow" sound="tap" data-tool="undo" data-off={!canUndo || undefined} style={button} onClick={onUndo} />
      <RoundButton icon="restart" label={t(S.restart)} color="white" sound="tap" data-tool="restart" data-off={!canRestart || undefined} style={button} onClick={onRestart} />
    </div>
  );
}

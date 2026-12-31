import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { useStageSize, type Size, type StageEnv } from '@zero1/engine-sdk';
import { useT } from '@zero1/i18n';
import { RoundButton, ToyButton } from '@zero1/ui';
import { arrangeTable } from './layout.ts';
import './table.css';
import { PartnerSwitch } from './PartnerSwitch.tsx';
import { other, type Side } from './rules.ts';
import { Seat } from './Seat.tsx';
import { S } from './strings.ts';
import type { TableMatch } from './useMatch.ts';

export interface MatchTableProps {
  match: TableMatch;
  env: StageEnv;
  /** Width of the board divided by its height. */
  aspect: number;
  /** Something of a side that belongs on its plate, such as captured pieces or a score. Keep it small: on a phone there is room for one short line. */
  extra?(side: Side): ReactNode;
  /** What a plate shows as the sign of a side. Default: its ring or its bar. */
  sign?(side: Side): ReactNode;
  /** The board. It gets its size in pixels, as big as the stage allows. */
  children(size: Size): ReactNode;
}

/** The table of a game for two: the board, both players, taking back, starting again, and the end of a match. */
export function MatchTable({ match, env, aspect, extra, sign, children }: MatchTableProps) {
  const t = useT();
  const stage = useRef<HTMLDivElement>(null);
  const size = useStageSize(stage);
  const { child, partner, ending } = match;
  const friendSide = other(child);
  const table = arrangeTable(size, aspect);
  const isLocked = env.paused || env.reveal;

  // Whoever plays with keys lands on the board again when the big button has gone.
  const isChoice = ending?.isChoice ?? false;
  const wasChoice = useRef(false);
  useEffect(() => {
    if (wasChoice.current && !isChoice) stage.current?.querySelector<HTMLElement>('.mt-board [tabindex="0"]')?.focus({ preventScroll: true });
    wasChoice.current = isChoice;
  }, [isChoice]);

  const seat = (side: Side) => <Seat side={side} match={match} env={env} sign={sign?.(side)} extra={extra?.(side)} />;
  return (
    <div
      ref={stage}
      className="mt-table"
      data-mode={table.mode}
      data-ended={ending ? '' : undefined}
      style={{ '--z1-speed': env.speed, '--seat': `${table.seat}px`, '--gap': `${table.gap}px`, '--board-w': `${table.board.width}px`, '--board-h': `${table.board.height}px` } as CSSProperties}
    >
      {size.width > 0 && (
        <>
          <div className="mt-side mt-side-child">
            {seat(child)}
            {isChoice && !env.reveal ? (
              <div className="mt-choice">
                <ToyButton color="leaf" size="lg" icon="restart" autoFocus aria-label={t(S.another)} disabled={isLocked} onClick={match.again} className="mt-another">
                  {t(S.another)}
                </ToyButton>
                <RoundButton color="white" icon="forward" label={t(S.goOn)} disabled={isLocked} onClick={match.goOn} className="mt-tool" />
              </div>
            ) : (
              !ending && (
                <div className="mt-tools">
                  {match.undo && <RoundButton color="white" icon="undo" label={t(S.undo)} sound={null} disabled={!match.canUndo} onClick={match.undo} className="mt-tool" />}
                  <RoundButton color="white" icon="restart" label={t(S.again)} disabled={isLocked} onClick={match.again} className="mt-tool" />
                </div>
              )
            )}
          </div>
          {/* A board looks the same in every language. */}
          <div className="mt-board" dir="ltr">
            {children(table.board)}
          </div>
          <div className="mt-side mt-side-friend">
            {seat(friendSide)}
            {ending ? <p className="mt-says">{ending.text}</p> : <PartnerSwitch partner={partner} friend={env.friend} disabled={isLocked} onChange={match.setPartner} />}
          </div>
        </>
      )}
    </div>
  );
}

import { useEffect, useEffectEvent, useRef, type CSSProperties, type MouseEvent } from 'react';
import { DragArea, DragPiece, DropTarget, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Controls } from './Controls.tsx';
import { Friend } from './Friend.tsx';
import { buttonsOf, planStones } from './layout.ts';
import type { ReachConfig } from './logic.ts';
import { Machine } from './Machine.tsx';
import type { StonesRound } from './plan.ts';
import './reach.css';
import './stones.css';
import { StoneToy } from './StoneToy.tsx';
import { S } from './strings.ts';
import { bowlOf, isFull, type Stone } from './table.ts';
import { useMelting } from './useMelting.ts';
import { Way } from './Way.tsx';

/** Stones melt together until one of them fits into the belly of the stone friend. */
export function Stones({ round, roundIndex, env, api }: StageProps<ReachConfig, StonesRound>) {
  const { t, n } = useLocale();
  const box = useRef<HTMLDivElement>(null);
  const size = useStageSize(box);
  const { table, phase, note, refused, mayPlay, advice, isStuck, canGoBack, speed, ...play } = useMelting(round, env, api);
  const { stones, goal, signs, mode } = round;
  const plan = size.width > 0 ? planStones(size, { count: stones.length, signs: signs.length, scale: env.scale }) : null;
  const made = phase === 'made' || phase === 'reached' ? table.stones.at(-1)! : null;
  const isKing = mode === 'twenty-four';

  /* ---------- Whoever plays with keys goes on where it makes sense ---------- */

  const waitsForSign = phase === 'open' && isFull(table) && table.sign === null;
  const newest = table.steps.length > 0 ? table.stones.at(-1)!.id : null;
  const guide = useEffectEvent((selector: string) => {
    const now = document.activeElement;
    const isLost = now === document.body || now?.classList.contains('rc-area') || (now?.closest('.rc-area') && now.matches('.rc-sign, .rc-bowl *'));
    if (isLost) box.current?.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });
  });
  useEffect(() => {
    if (waitsForSign) guide('.rc-sign');
  }, [waitsForSign]);
  useEffect(() => {
    if (phase === 'open' && newest) guide(`[data-piece="${newest}"]`);
  }, [phase, newest]);

  const pieceOf = (stone: Stone) => (
    <DragPiece key={stone.id} id={stone.id} label={t(S.stone, { n: n(stone.value) })} disabled={!mayPlay}>
      <StoneToy stone={stone} glow={advice?.next?.ids.includes(stone.id)} wobbles={isStuck} />
    </DragPiece>
  );
  const inBowl = (i: 0 | 1) => {
    const stone = table.stones.find(({ id }) => id === table.bowls[i]);
    return stone ? pieceOf(stone) : null;
  };
  const nudge = ({ target }: MouseEvent) => {
    if ((target as Element).closest('.rc-machine, .rc-tray') && !(target as Element).closest('button, [data-piece]')) play.nudge();
  };
  const controls = <Controls size={buttonsOf(size)} api={api} isPaused={!mayPlay} canGoBack={canGoBack} glows={isStuck || (advice !== null && !advice.next)} onBack={play.goBack} onAgain={play.goToStart} />;

  return (
    // What a `DragArea` announces is meant for two steps. This game has its own words for one.
    <DragArea env={env} api={{ sfx: api.sfx, announce: () => {} }} onDrop={({ pieceId, targetId }) => play.drop(pieceId, targetId)} placeFor={play.placeFor} help={t(S.help)} className="rc-area" data-nudged={refused === 'stones' || undefined} onClick={nudge}>
      <div
        ref={box}
        className="rc-table"
        data-shape={plan?.shape}
        data-still={env.reducedMotion || undefined}
        style={plan ? ({ '--z1-speed': speed, '--stone': `${plan.stone}px`, '--sign': `${plan.sign}px`, '--friend': `${plan.friend}px`, '--way': `${plan.way}px`, '--gap': `${plan.gap}px` } as CSSProperties) : undefined}
      >
        {plan && (
          <>
            <div className="rc-side">
              <Friend goal={goal} isKing={isKing} isHappy={phase === 'reached'} onPress={play.ask}>{phase === 'reached' && made && pieceOf(made)}</Friend>
              {controls}
            </div>
            <div className="rc-work">
              <Machine
                signs={signs}
                chosen={table.sign}
                hinted={env.hint > 1 ? (advice?.next?.sign ?? null) : null}
                refused={refused === 'stones' ? null : refused}
                phase={phase === 'reached' ? 'open' : phase}
                bowls={[inBowl(0), inBowl(1)]}
                middle={phase === 'made' && made && pieceOf(made)}
                onSign={play.chooseSign}
              />
              <div className="rc-tray" data-invites={(roundIndex === 0 && mayPlay && !canGoBack && env.hint === 0) || undefined} role="group" aria-label={t(S.stones)} dir="ltr">
                {stones.map((_, i) => {
                  const stone = table.stones.find(({ home, id }) => home === i && bowlOf(table, id) < 0 && id !== made?.id);
                  return (
                    <DropTarget key={i} style={{ '--nth': i } as CSSProperties} id={`dent-${i}`} label={stone ? t(S.stone, { n: n(stone.value) }) : t(S.dent, { n: n(i + 1) })} accepts={(id) => id !== stone?.id} className="rc-dent">
                      {stone && pieceOf(stone)}
                    </DropTarget>
                  );
                })}
              </div>
              <Way steps={table.steps} count={stones.length - 1} columns={plan.columns} note={note} />
            </div>
          </>
        )}
      </div>
    </DragArea>
  );
}

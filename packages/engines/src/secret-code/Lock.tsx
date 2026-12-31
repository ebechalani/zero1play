import { useEffect, useEffectEvent, useRef, type CSSProperties } from 'react';
import { DragArea, DragPiece, DropTarget, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Door } from './Door.tsx';
import './lock.css';
import type { LockRound, SecretCodeConfig } from './logic.ts';
import { Notes } from './Notes.tsx';
import { Peg } from './pegs.tsx';
import { lockRoom } from './room.ts';
import { S } from './strings.ts';
import { signId, TRAY, useLock } from './useLock.ts';

/** A lock with hidden signs: put pegs into the door, turn the key, and think about what it says. */
export function Lock(props: StageProps<SecretCodeConfig, LockRound>) {
  const { round, env, api } = props;
  const { t } = useLocale();
  const table = useRef<HTMLDivElement>(null);
  const size = useStageSize(table);
  const game = useLock(props);
  const { row, isFull, mayPlay, tries, tip, asleep, nameOf } = game;

  // Whoever plays with keys goes from the last peg to the key, and from there back to the signs.
  const hasKeys = useRef(false);
  const focus = useEffectEvent((selector: string) => {
    if (hasKeys.current) table.current?.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });
  });
  const next = !mayPlay ? null : isFull ? '.sc-key' : '.sc-tray [data-piece]';
  useEffect(() => {
    if (!next) return;
    // The table moves the focus itself after a peg found its place. This comes after that.
    const timer = setTimeout(focus, 0, next);
    return () => clearTimeout(timer);
  }, [next, tries.length]);

  const room = size.width > 0 ? lockRoom(size, round.places, round.signs, round.tells === 'count', env.scale) : null;
  const inDoor = new Set(row.map((peg) => peg?.sign));
  return (
    // What a `DragArea` announces is meant for two steps. Here one is enough.
    <DragArea
      env={{ ...env, paused: !mayPlay }} api={{ sfx: api.sfx, announce: () => {} }}
      onDrop={game.drop} placeFor={game.placeFor} help={t(S.howTo)}
      onKeyDownCapture={() => (hasKeys.current = true)} onPointerDownCapture={() => (hasKeys.current = false)}
    >
      <div ref={table} className="sc-lock" data-wide={room?.isWide || undefined} style={{ gap: room?.gap }}>
        {room && (
          <>
            <Notes game={game} room={room} places={round.places} isCount={round.tells === 'count'} />
            <div className="sc-main" style={{ gap: room.gap }}>
              <Door game={game} room={room} item={env.resource(round.item ?? '')} env={env} />
              <DropTarget
                id={TRAY} label={t(S.tray)} accepts={(id) => row.some((peg) => peg?.id === id)} role="group" aria-label={t(S.tray)}
                className="z1-stage-tray sc-tray" data-new={game.isNew || undefined}
                style={{ width: room.tray.width, height: room.tray.height, '--p': `${room.peg}px`, '--per': room.perShelf } as CSSProperties}
              >
                {Array.from({ length: round.signs }, (_, sign) => {
                  const isOut = asleep.includes(sign);
                  const isMeant = tip?.kind === 'out' && tip.sign === sign;
                  return (
                    <span key={sign} className="sc-home" style={{ '--i': sign } as CSSProperties} data-asleep={isOut || undefined} data-meant={isMeant || undefined}>
                      {(round.repeats || !inDoor.has(sign)) && (
                        <DragPiece id={signId(sign)} label={isOut ? t(S.asleep, { name: nameOf(sign) }) : nameOf(sign)} copy={round.repeats} disabled={!mayPlay}>
                          <Peg sign={sign} />
                        </DragPiece>
                      )}
                    </span>
                  );
                })}
              </DropTarget>
            </div>
          </>
        )}
      </div>
    </DragArea>
  );
}

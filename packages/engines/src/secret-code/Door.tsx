import { useEffect, useEffectEvent, useRef, type CSSProperties } from 'react';
import { draw, Drawing, Icon, ellipse } from '@zero1/art';
import type { Resource } from '@zero1/core';
import { DragPiece, DropTarget, Picture, usePress, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import './door.css';
import { MarkSign, Peg } from './pegs.tsx';
import type { LockRoom } from './room.ts';
import { S } from './strings.ts';
import { placeId, type LockGame } from './useLock.ts';

const GOLD = { light: '#FFF3B8', base: '#FFC93A', deep: '#E48E12', shade: '#A35A06' };

/** A key as it is seen in a lock: its bow, and the first bit of its shaft. */
const KEY = draw('sc-key', (a) => {
  a.pill(41, 44, 18, 54, GOLD, { gloss: false });
  a.pill(54, 74, 22, 9, GOLD, { gloss: false }).pill(54, 87, 16, 9, GOLD, { gloss: false });
  a.ring(50, 28, 27, 26, 15, GOLD);
}, 100, 100);

const COINS: [number, number][] = [[28, 82], [50, 86], [72, 82], [38, 70], [61, 70], [50, 60]];
/** What is there when nobody chose a picture: a heap of gold with a crown on it. */
const TREASURE = draw('sc-treasure', (a) => {
  for (const [x, y] of COINS) {
    a.ball(x, y, 15, 10, GOLD, { shade: 0.16, gloss: false });
    a.raw(`<path d="${ellipse(x, y - 1.500, 9, 5)}" fill="none" stroke="#E48E12" stroke-width="1.800"/>`);
  }
  a.solid('M26 54L20 24Q20 21 23 22.500L36 33L47.500 14Q50 11 52.500 14L64 33L77 22.500Q80 21 80 24L74 54Q50 61 26 54Z', GOLD, { shade: 0.08 });
  a.ball(20, 21, 4.500, 4.500, 'red', {}).ball(50, 11, 5, 5, 'red', {}).ball(80, 21, 4.500, 4.500, 'red', {});
  a.ball(50, 45, 6, 7, 'blue', {}).ball(34, 44, 4, 5, 'leaf', {}).ball(66, 44, 4, 5, 'leaf', {});
}, 100, 100);

interface DoorProps {
  game: LockGame;
  room: LockRoom;
  item: Resource | undefined;
  env: Pick<StageEnv, 'reducedMotion' | 'speed'>;
}

const SHAKE: Keyframe[] = [0, -7, 6, -4, 3, 0].map((x) => ({ transform: `translateX(${x}%)` }));

/** A strong box. The code is on its door, and something waits behind it. */
export function Door({ game, room, item, env }: DoorProps) {
  const { t, n, listOf } = useLocale();
  const door = useRef<HTMLDivElement>(null);
  const { row, wanted, refusal, isFull, isUnlocked, isTurning, mayPlay, lampAt, counts, ghostAt, nameOf, tip } = game;
  const press = usePress<HTMLButtonElement>(() => game.turn());

  // The key cannot turn: it shakes its head, and so do the places that are still empty.
  const shake = useEffectEvent(() => {
    if (env.reducedMotion) return;
    for (const element of door.current!.querySelectorAll('.sc-key-toy, .sc-choose')) element.animate?.(SHAKE, { duration: 460 / env.speed, easing: 'ease-out' });
  });
  useEffect(() => {
    if (refusal.count > 0) shake();
  }, [refusal.count]);
  return (
    <div className="sc-vault" data-low={room.isLow || undefined} data-open={isUnlocked || undefined} style={{ width: room.door.width, height: room.door.height, '--s': `${room.spot}px` } as CSSProperties}>
      <div className="sc-inside" aria-hidden={!isUnlocked}>
        <span className="sc-glow" />
        <span className="sc-item">{item ? <Picture resource={item} /> : <Drawing svg={TREASURE} alt={isUnlocked ? t(S.treasure) : ''} />}</span>
      </div>
      <div ref={door} className="sc-door">
        <i className="sc-hinge" /><i className="sc-hinge" />
        <div className="sc-row">
          {row.map((peg, place) => {
            const lamp = lampAt(place);
            const ghost = ghostAt(place);
            return (
              <div key={place} className="sc-place" data-wanted={place === wanted || undefined} data-sure={(tip?.kind === 'sure' && tip.place === place) || undefined}>
                <DropTarget id={placeId(place)} label={t(S.place, { n: n(place + 1) })} accepts={(id) => peg?.id !== id} className="sc-well">
                  {!peg && ghost !== undefined && <Peg sign={ghost} className="sc-ghost" />}
                  {peg ? (
                    <DragPiece id={peg.id} label={listOf([t(S.place, { n: n(place + 1) }), nameOf(peg.sign)])} disabled={!mayPlay}>
                      <Peg sign={peg.sign} />
                    </DragPiece>
                  ) : (
                    <button type="button" className="sc-choose" tabIndex={-1} aria-label={t(S.empty, { n: n(place + 1) })} aria-current={place === wanted || undefined} onClick={() => game.choose(place)} />
                  )}
                </DropTarget>
                {!counts && <span className="sc-lamp" data-lit={lamp ?? undefined}>{lamp && <MarkSign mark={lamp} />}</span>}
              </div>
            );
          })}
          {counts && (
            <div className="sc-tally" style={{ '--places': row.length } as CSSProperties} data-lit={counts.isLit || undefined}>
              {(['here', 'near'] as const).map((mark) => (
                <span key={mark}>
                  <MarkSign mark={mark} />
                  <b key={counts[mark]}>{counts.isLit ? n(counts[mark]) : '–'}</b>
                </span>
              ))}
            </div>
          )}
        </div>
        <button type="button" className="sc-key" aria-label={t(S.key)} data-ready={(isFull && mayPlay) || undefined} data-turning={isTurning || isUnlocked || undefined} {...press}>
          <span className="sc-key-toy"><Drawing svg={KEY} /></span>
          {isFull && mayPlay && <Icon name="turn-right" className="sc-key-sign" />}
        </button>
      </div>
    </div>
  );
}

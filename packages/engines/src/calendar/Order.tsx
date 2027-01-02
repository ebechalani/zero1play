import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { Icon } from '@zero1/art';
import { DragArea, DragPiece, DropTarget, FitPieces, PieceGap, UNKNOWN, useEnding, usePress, useStageSize, useTargetView, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { weekFrom } from './dates.ts';
import type { CalendarConfig } from './logic.ts';
import { Paints } from './Paints.tsx';
import { hubUnit, PIECE_SHAPE, planRingRoom } from './ring.ts';
import { RingBoard, RingButton, RingPiece } from './Ring.tsx';
import { RING_SIZE, trayAfter, type OrderRound } from './rounds.ts';
import { S, WHOLE } from './strings.ts';
import { useHops } from './useHops.ts';
import { useSpokenSolution, useVoice } from './useVoice.ts';
import { useWords } from './useWords.ts';

/** So many names are said before the gap. */
const LEAD = 3;
const SCALE = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19];
/** Milliseconds from one piece to the next, when a full ring hops. */
const WAVE = 150;

/** A place needs another id than the piece that belongs there. */
const placeOf = (item: number) => `place ${item}`;

/** Days, seasons or months go around in a ring, and some of them are missing. */
export function Order({ round, config, env, api }: StageProps<CalendarConfig, OrderRound>) {
  const { ring, gaps, tray } = round;
  const { listOf } = useLocale();
  const words = useWords(env.lang, config.monthNames);
  const order = useMemo(() => (ring === 'week' ? weekFrom(config.firstDay) : Array.from({ length: RING_SIZE[ring] }, (_, i) => i)), [ring, config.firstDay]);
  const [placed, setPlaced] = useState<readonly number[]>([]);
  /** Pieces that somebody tried in the glowing place already. */
  const [tried, setTried] = useState<readonly number[]>([]);
  const box = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(box);
  const room = useMemo(() => (width > 0 ? planRingRoom(order.length, { width: width - 8, height: height - 8 }, tray.length) : null), [width, height, order.length, tray.length]);

  const waiting = gaps.filter((item) => !placed.includes(item));
  /** The first empty place glows: this is what comes next. */
  const next = waiting[0];
  const isFull = waiting.length === 0;
  const isOver = isFull || env.reveal;
  const name = (item: number) => words.itemName(ring, item);
  const before = next === undefined ? [] : order.slice(Math.max(0, order.indexOf(next) - LEAD), order.indexOf(next));
  const question = words.spoken(S.next, { names: listOf(before.map(name)) });
  const voice = useVoice(env, api, question);
  const finish = () => voice.end(words.spoken(WHOLE[ring]));
  // At the end everything hops once, from the top around. Then the whole ring gets its sentence.
  const wave = useHops({
    steps: order.length, isGoing: isFull, env, pace: WAVE,
    onStep(step) {
      api.note(60 + SCALE[step - 1], { instrument: 'marimba', seconds: 0.35 });
      if (step === order.length) finish();
    },
  });
  useEnding(isFull, voice.isHeard, env, api);
  useSpokenSolution(env.reveal, () => voice.say(words.spoken(WHOLE[ring])));

  const slots = trayAfter(round, placed);

  const put = (pieceId: string, targetId: string, target: HTMLElement) => {
    const piece = Number(pieceId);
    const correct = targetId === placeOf(piece);
    api.attempt({ question: targetId, correct });
    if (!correct) {
      if (targetId === placeOf(next)) setTried([...tried, piece]);
      return false;
    }
    api.sparkle(target);
    setPlaced([...placed, piece]);
    setTried([]);
    if (waiting.length === 1 && env.reducedMotion) finish();
    return true;
  };

  const help = isOver ? 0 : env.hint;
  // The first hint leaves two pieces to choose from, the second only one.
  const lying = slots.filter((item) => item !== undefined);
  const decoy = lying.find((item) => item !== next && !tried.includes(item));
  const isHinted = (item: number) => help > 0 && (item === next || (help === 1 && lying.length > 2 && item === decoy));

  return (
    <DragArea
      env={env} api={api} className="cal-ring-stage" help={words.t(S.tapHelp)} style={{ '--z1-speed': env.speed } as CSSProperties}
      placeFor={() => (next === undefined ? null : placeOf(next))}
      onPick={(id) => voice.say(name(Number(id)))}
      onDrop={({ pieceId, targetId, target }) => put(pieceId, targetId, target)}
    >
      <Paints />
      <div ref={box} className="cal-ring-room" data-direction={room?.direction}>
        {room && (
          <>
            <RingBoard ring={ring} order={order} plan={room.plan} size={room.ring} hub={<Hub size={hubUnit(room.plan, { width: 1, height: 1 }, 1.5)} label={words.t(S.listen, { text: words.t(question) })} isDone={isFull} onListen={isFull ? () => voice.say(words.spoken(WHOLE[ring])) : voice.ask} />}>
              {(item, place) => {
                const isGap = gaps.includes(item);
                const isIn = !isGap || placed.includes(item) || env.reveal;
                const isHopping = isFull && wave > place;
                const piece = <RingPiece ring={ring} item={item} name={words.capital(words.t(name(item)))} state={isOver && isGap ? 'correct' : 'idle'} />;
                if (!isGap) {
                  return (
                    <span className="cal-hopper" data-hop={isHopping || undefined}>
                      <RingButton label={words.t(name(item))} onPress={() => env.paused || voice.say(name(item))}>{piece}</RingButton>
                    </span>
                  );
                }
                return (
                  <DropTarget id={placeOf(item)} label={words.t(S.gap, { number: words.n(place + 1) })} accepts={!isIn} className="cal-gap">
                    <Hollow id={placeOf(item)} isNext={item === next && !isOver} mark={words.t(UNKNOWN)} />
                    {isIn && (
                      <span className="cal-hopper" data-hop={isHopping || undefined}><DragPiece id={String(item)} label={words.t(name(item))} disabled>{piece}</DragPiece></span>
                    )}
                  </DropTarget>
                );
              }}
            </RingBoard>
            <div className="z1-stage-tray cal-ring-tray" data-empty={isOver || undefined} style={{ width: room.tray.width, height: room.tray.height }}>
              <FitPieces count={tray.length} gap={6} aspect={PIECE_SHAPE}>
                {slots.map((item, slot) =>
                  item === undefined || env.reveal ? <PieceGap key={`gap ${slot}`} /> : (
                    <DragPiece key={item} id={String(item)} label={words.t(name(item))}>
                      <RingPiece ring={ring} item={item} name={words.capital(words.t(name(item)))} state={isHinted(item) ? 'hint' : 'idle'} />
                    </DragPiece>
                  ),
                )}
              </FitPieces>
            </div>
          </>
        )}
      </div>
    </DragArea>
  );
}

function Hollow({ id, isNext, mark }: { id: string; isNext: boolean; mark: string }) {
  const view = useTargetView(id);
  return <span className="cal-hollow" data-next={isNext || undefined} data-view={view} aria-hidden>{isNext && mark}</span>;
}

/** The middle of the ring says the names before the gap. */
function Hub({ size, label, isDone, onListen }: { size: number; label: string; isDone: boolean; onListen(): void }) {
  const press = usePress<HTMLButtonElement>(onListen);
  return (
    <button type="button" className="cal-hub-button" style={{ '--hub': `${size}px` } as CSSProperties} data-done={isDone || undefined} aria-label={label} {...press}>
      <svg viewBox="0 0 100 100" aria-hidden><path d="M50 10A40 40 0 1 1 11 41" fill="none" stroke="#FFF" strokeWidth="9" strokeLinecap="round" /><path d="M-1 45 11.500 24 24 46Z" fill="#FFF" stroke="#FFF" strokeWidth="5" strokeLinejoin="round" /></svg>
      <Icon name={isDone ? 'check' : 'sound'} />
    </button>
  );
}

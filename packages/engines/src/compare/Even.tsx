import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { DragArea, DragPiece, DropTarget, heard, useEnding, usePress, useStageSize, type Drop, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Crowd } from './Crowd.tsx';
import { DOORS, doorOf, type Door, type EvenRound } from './crowds.ts';
import { DoorToy } from './DoorToy.tsx';
import { DOOR_SHAPE, roomForDoors } from './layout.ts';
import type { CompareConfig } from './logic.ts';
import { march, marchTime } from './march.ts';
import { gulp, shake } from './moves.ts';
import { S } from './strings.ts';
import { Units } from './Units.tsx';
import { useMisses } from './useMisses.ts';
import { useSentences } from './useSentences.ts';
import { useTold } from './useTold.ts';

const WORDS = { even: S.even, odd: S.odd };
const LABELS = { even: S.evenDoor, odd: S.oddDoor };
const PIECE = 'number';

/** Everybody goes through a door: two by two through one, and through the other when somebody is left alone. */
export function Even({ round, env, api }: StageProps<CompareConfig, EvenRound>) {
  const { t, n, spoken } = useLocale();
  const words = useSentences();
  const stage = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(stage);
  /** How many numbers have gone in. */
  const [done, setDone] = useState(0);
  const [leaving, setLeaving] = useState<Door | null>(null);
  const [isHeard, setHeard] = useState(false);
  const { refused, misses, refuse, forget } = useMisses<Door>(env.speed);
  const { numbers, pictureIds, hasThings, seed } = round;
  const isDone = done === numbers.length;
  useEnding(isDone, isHeard, env, api);

  const number = numbers[Math.min(done, numbers.length - 1)];
  const right = doorOf(number);
  const help = Math.max(env.hint, misses > 0 ? 1 : 0);
  const unit = number % 10;
  const why = spoken(right === 'even' ? S.together : S.alone);
  useTold(isDone ? 0 : env.hint, env.hint === 1 && !hasThings ? spoken(S.lastDigit, { n: n(unit) }) : why, api);

  const doorAt = (door: Door) => stage.current?.querySelector(`[data-target="${door}"] .cmp-door`);
  const arrive = (door: Door) => {
    setLeaving(null);
    setDone(done + 1);
    forget();
    gulp(doorAt(door), env);
    api.sparkle(doorAt(door) ?? null);
  };
  const finishMarch = useEffectEvent(arrive);
  useEffect(() => {
    if (!leaving) return;
    const stop = march(stage.current!, doorAt(leaving)!, env.speed, (i) => api.note(72 + 2 * i, { instrument: 'marimba', seconds: 0.25, volume: 0.6 }));
    const timer = setTimeout(() => finishMarch(leaving), marchTime(hasThings ? number : 1) / env.speed);
    return () => {
      stop();
      clearTimeout(timer);
    };
  }, [leaving]);

  // Whoever plays with keys goes on with the next number, although the one before has gone.
  const focusNumber = () => stage.current?.querySelector<HTMLElement>('[data-piece]')?.focus({ preventScroll: true });
  useLayoutEffect(() => {
    if (done > 0 && document.activeElement === document.body) focusNumber();
  }, [done]);

  /** `walks`: they go there themselves. Otherwise a finger has carried them. */
  const send = (door: Door, walks: boolean): boolean => {
    if (env.paused || env.reveal || leaving || isDone) return false;
    const correct = door === right;
    api.attempt({ question: `${number}`, correct });
    if (!correct) {
      shake(doorAt(door), env);
      refuse(door);
      void api.say(hasThings ? why : spoken(S.lastDigit, { n: n(unit) }));
      return false;
    }
    const sentence = words.about(door === 'even' ? S.isEven : S.isOdd, number);
    api.announce(sentence.shown);
    const saying = api.say(sentence.spoken);
    if (done + 1 === numbers.length) void heard(saying, env.speed / 1.5).then(() => setHeard(true));
    if (walks && !env.reducedMotion) setLeaving(door);
    else arrive(door);
    return true;
  };

  const room = roomForDoors(width, height);
  const style = {
    '--z1-speed': env.speed, '--band': `${room.band}px`, '--gap': `${room.gap}px`, '--side-w': `${room.side.width}px`, '--side-h': `${room.side.width * DOOR_SHAPE}px`,
    '--chips': `${room.chips}px`, '--middle': `${room.middle.width}px`, '--middle-h': `${room.middle.height}px`,
  } as CSSProperties;
  const inside = env.reveal ? numbers : numbers.slice(0, done);
  const isShown = !isDone && !env.reveal;

  const gate = (door: Door) => (
    <DropTarget key={door} id={door} label={t(LABELS[door])} className="cmp-gate" data-side={door}>
      <DoorButton door={door} isOpen={leaving === door} look={refused === door ? 'refused' : isShown && help > 1 && door === right ? 'hint' : 'idle'} word={t(WORDS[door])} label={t(LABELS[door])} onTouch={() => send(door, true)} />
      <Chips numbers={inside.filter((each) => doorOf(each) === door)} width={room.side.width + room.gap} height={room.chips} />
    </DropTarget>
  );

  return (
    <div ref={stage} className="cmp-stage cmp-even" dir="ltr" data-wide={room.isWide || undefined} style={style}>
      {width > 0 && (
        <DragArea env={{ ...env, paused: env.paused || leaving !== null }} api={api} onDrop={({ targetId }: Drop) => send(targetId as Door, false)} onFocus={(event) => event.target === event.currentTarget && focusNumber()}>
          <div className="cmp-band">
            {isShown && help > 0 && !leaving && (hasThings ? env.hint > 1 && <span className="cmp-board" dir="auto">{t(right === 'even' ? S.together : S.alone)}</span> : <Units unit={unit} text={t(S.lastDigit, { n: n(unit) })} />)}
          </div>
          <div className="cmp-square">
            {gate(DOORS[0])}
            <div className="cmp-yard">
              {isShown && (
                <DragPiece key={done} id={PIECE} label={n(number)} disabled={leaving !== null} className="cmp-crowd-home">
                  <Crowd env={env} number={number} pictureId={pictureIds[done]} hasThings={hasThings} seed={seed + done} room={room.middle} isPaired={help > 0 || leaving !== null} isLeaving={leaving !== null} />
                </DragPiece>
              )}
              {isShown && done + 1 < numbers.length && (
                <div className="cmp-queue" aria-hidden>{numbers.slice(done + 1).map((each) => <i key={each} />)}</div>
              )}
            </div>
            {gate(DOORS[1])}
          </div>
        </DragArea>
      )}
    </div>
  );
}

/** What went in, in the order in which it came. */
function Chips({ numbers, width, height }: { numbers: readonly number[]; width: number; height: number }) {
  const { n } = useLocale();
  const texts = numbers.map(n);
  const wide = Math.max(0, ...texts.map(({ length }) => length * 0.62 + 0.75));
  /** Letters in one row or in two, whichever makes them larger. */
  const inRows = (rows: number) => Math.min((height / rows - 3) / 1.7, (width - 5 * texts.length) / (Math.ceil(texts.length / rows) * wide), 32);
  const letters = Math.max(inRows(1), inRows(2));
  return <div className="cmp-chips" style={{ '--letters': `${letters}px` } as CSSProperties}>{texts.map((text) => <b key={text}>{text}</b>)}</div>;
}

function DoorButton({ door, isOpen, look, word, label, onTouch }: { door: Door; isOpen: boolean; look: string; word: string; label: string; onTouch(): void }) {
  return (
    <button type="button" className="cmp-door" data-door={door} data-open={isOpen || undefined} data-look={look} aria-label={label} {...usePress(onTouch)}>
      <DoorToy door={door} />
      <b dir="auto">{word}</b>
    </button>
  );
}

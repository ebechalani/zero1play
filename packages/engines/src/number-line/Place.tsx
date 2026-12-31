import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Icon } from '@zero1/art';
import { heard, useEnding, usePress, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { flagStyle, turns } from './flag.ts';
import { FlagToy } from './FlagToy.tsx';
import { around, isWritten, lengthOf, marksOf, showsNumber } from './line.ts';
import { isRightPlace, type NumberLineConfig, type PlaceRound } from './logic.ts';
import { RulerBox } from './RulerBox.tsx';
import { RulerToy, Tags, type TagsProps } from './RulerToy.tsx';
import { pushFor, shapeOf, valueAt, xOf } from './shape.ts';
import { S } from './strings.ts';
import { noteAt } from './tune.ts';
import { useNumbers } from './useNumbers.ts';

/** Milliseconds that a flag stays where it does not belong, and from one mark to the next at the end of a cut ruler. */
const LOOK = 1300;
const WALK = 130;
/** Pixels at both ends of a cut ruler where it moves on under the finger. */
const END = 44;

/** The number is on the flag. Where does it belong? */
export function Place({ round, env, api }: StageProps<NumberLineConfig, PlaceRound>) {
  const { line, value, isOpen } = round;
  const { t, n } = useLocale();
  const { write } = useNumbers(line.per);
  /** Where the flag stands. Null: it still waits in the air. */
  const [at, setAt] = useState<number | null>(null);
  const [isHeld, setHeld] = useState(false);
  const [isWrong, setWrong] = useState(false);
  const [isPlanted, setPlanted] = useState(false);
  const [isHeard, setHeard] = useState(false);
  const [seen, setSeen] = useState<number | null>(null);
  const [misses, setMisses] = useState(0);
  const [pushed, setPushed] = useState(0);
  useEnding(isPlanted, isHeard, env, api);
  const isShown = isPlanted || env.reveal;
  const isClosed = isShown || env.paused;
  const help = Math.max(env.hint, misses >= 2 ? 1 : 0);

  const box = useRef<HTMLDivElement>(null);
  const flag = useRef<HTMLDivElement>(null);
  /** The finger: where it is, and how far beside the pole it took hold of the flag. */
  const finger = useRef<{ id: number; x: number; startX: number; grab: number; hasMoved: boolean } | null>(null);
  const size = useStageSize(box);
  const shows = (mark: number) => showsNumber({ ...round, mode: 'place' }, mark);
  const letters = Math.max(...marksOf(line).filter(shows).map((mark) => write(mark).length));
  const shape = size.width > 0 ? shapeOf(size, { line, minGap: isOpen ? 1 : 20, letters, apart: line.written / line.step }) : null;

  const wantedX = shape ? xOf(shape, line, value) : 0;
  // The answer has to be seen when it is shown.
  const push = shape ? (isShown || help >= 2 ? pushFor(shape, size.width, wantedX) : Math.min(pushed, Math.max(0, shape.length - size.width))) : 0;

  useEffect(() => {
    if (!isWrong || env.paused) return;
    const timer = setTimeout(() => {
      setWrong(false);
      setAt(null);
    }, LOOK / env.speed);
    return () => clearTimeout(timer);
  }, [isWrong, env.paused, env.speed]);

  const move = (next: number) => {
    if (next === at) return;
    if (!isOpen || at === null) api.note(noteAt((next - line.from) / lengthOf(line)), { instrument: 'woodblock', seconds: 0.2, volume: 0.5 });
    setAt(next);
  };
  /** The number below the finger, or below the pole that it holds. */
  const under = ({ x, grab }: { x: number; grab: number }) => valueAt(shape!, line, x - grab + push, isOpen);
  const follow = () => {
    if (shape && finger.current) move(under(finger.current));
  };
  const plant = (place: number) => {
    const correct = isRightPlace(round, place);
    api.attempt({ question: 'place', correct });
    if (correct) {
      setPlanted(true);
      setWrong(false);
      setAt(value);
      api.sparkle(flag.current);
      void heard(api.say(write(value)), env.speed).then(() => setHeard(true));
      return;
    }
    // A mistake is a discovery: now everybody knows which number lives here.
    const grain = isOpen ? Math.max(1, line.step / 2) : line.step;
    const here = line.from + Math.round((place - line.from) / grain) * grain;
    setSeen(here);
    setMisses(misses + 1);
    setAt(place);
    setWrong(true);
    api.announce(t(isOpen ? S.about : S.here, { n: write(here) }));
  };

  /** A finger that waits at the end of a cut ruler walks along it. */
  const [walk, setWalk] = useState(0);
  useEffect(() => {
    if (walk === 0 || !isHeld || !shape || env.paused) return;
    const timer = setInterval(() => setPushed((before) => Math.min(shape.length - size.width, Math.max(0, before + walk * shape.gap))), WALK / env.speed);
    return () => clearInterval(timer);
  });
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the flag follows when the ruler moves below the finger
  useEffect(() => { if (isHeld && finger.current?.hasMoved) follow(); }, [push]);

  const xIn = ({ clientX }: PointerEvent) => clientX - box.current!.getBoundingClientRect().left;
  const homeX = size.width / 2 + push - (shape ? shape.flag * 0.2 : 0);
  const flagX = shape ? (isShown ? wantedX : at === null ? homeX : xOf(shape, line, at)) : 0;
  const down = (event: PointerEvent<HTMLDivElement>) => {
    if (isClosed || !shape || finger.current || event.button !== 0 || (event.target as Element).closest('.nl-end')) return;
    const x = xIn(event);
    const isOnFlag = flag.current!.contains(event.target as Node);
    finger.current = { id: event.pointerId, x, startX: x, grab: isOnFlag ? x + push - flagX : 0, hasMoved: !isOnFlag };
    event.currentTarget.setPointerCapture(event.pointerId);
    setWrong(false);
    setHeld(true);
    if (isOnFlag) api.sfx('pick');
    else follow();
  };
  const drag = (event: PointerEvent<HTMLDivElement>) => {
    if (finger.current?.id !== event.pointerId || !shape || env.paused) return;
    finger.current.x = xIn(event);
    if (Math.abs(finger.current.x - finger.current.startX) > 5) finger.current.hasMoved = true;
    if (!finger.current.hasMoved) return;
    follow();
    setWalk(!shape.isCut ? 0 : finger.current.x < END ? -1 : finger.current.x > size.width - END ? 1 : 0);
  };
  /** Only the finger that holds the flag can let it go. */
  const lift = (event: PointerEvent, isDropped: boolean) => {
    const was = finger.current;
    if (was?.id !== event.pointerId) return;
    finger.current = null;
    setHeld(false);
    setWalk(0);
    // Not `at`: the last movement may not have been drawn yet.
    if (isDropped && was.hasMoved && !isClosed) plant(under(was));
    else if (!isShown) {
      setAt(null);
      // Only touched: it tells which number it carries.
      if (isDropped && !was.hasMoved && !isClosed) void api.say(write(value));
    }
  };

  const keys = (event: KeyboardEvent) => {
    if (isClosed || !shape || event.ctrlKey || event.altKey || event.metaKey) return;
    const small = isOpen ? lengthOf(line) / 50 : line.step;
    const now = at ?? line.from;
    const to: Record<string, number> = { ArrowRight: now + (at === null ? 0 : small), ArrowUp: now + (at === null ? 0 : small), ArrowLeft: now - small, ArrowDown: now - small, PageUp: now + small * 5, PageDown: now - small * 5, Home: line.from, End: line.to };
    if (event.key in to) {
      const next = Math.min(line.to, Math.max(line.from, to[event.key]));
      setWrong(false);
      move(next);
      setPushed(pushFor(shape, size.width, xOf(shape, line, next)));
    } else if ((event.key === 'Enter' || event.key === ' ') && at !== null && !isWrong) plant(at);
    else if (event.key === 'Escape' && at !== null) setAt(null);
    else if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    event.stopPropagation();
  };

  const place = isShown ? value : at;
  const written = marksOf({ ...line, step: line.written }).filter((mark) => shows(mark) && place !== null && mark <= place).at(-1) ?? line.from;
  const says = place === null ? t(S.putFlag, { n: write(value) }) : isShown ? t(S.here, { n: write(value) }) : isOpen ? t(S.atShare, { n: n(Math.round(((place - line.from) / lengthOf(line)) * 100)) }) : t(S.atMark, { count: n((place - written) / line.step), n: write(written) });

  const near = help > 0 || env.reveal ? around(line, value) : [];
  const tags: TagsProps['tags'] = [
    ...near.map((mark) => ({ value: mark, look: 'near' as const })),
    ...(isShown ? [{ value, look: 'right' as const }] : []),
    ...(seen !== null && !near.includes(seen) && !isShown ? [{ value: seen, look: 'seen' as const }] : []),
  ];
  return (
    <div className="nl-scene" dir="ltr">
      <RulerBox
        ref={box} env={env} shape={shape} push={push} width={size.width}
        friend={value - line.from > lengthOf(line) / 2 ? 'start' : 'end'} mood={isShown ? 'happy' : isWrong ? 'thinking' : 'idle'}
        data-free={!isClosed || undefined} data-held={isHeld || undefined}
        onPointerDown={down} onPointerMove={drag} onPointerUp={(event) => { drag(event); lift(event, true); }} onPointerCancel={(event) => lift(event, false)}
        ends={shape && !isShown && help < 2 && (
          <>
            <End top={shape.top + shape.thick * 0.45} side="start" label={t(S.back)} isOff={push < 1} onPress={() => setPushed(Math.max(0, push - size.width * 0.5))} />
            <End top={shape.top + shape.thick * 0.45} side="end" label={t(S.on)} isOff={push > shape.length - size.width - 1} onPress={() => setPushed(Math.min(shape.length - size.width, push + size.width * 0.5))} />
          </>
        )}
      >
        {shape && (
          <>
            <div className="nl-ruler-place" style={{ top: shape.top }} role="img" aria-label={t(S.ruler, { from: write(line.from), to: write(line.to) })}>
              <RulerToy line={line} shape={shape} write={write} shows={shows} hasMark={(mark) => !isOpen || isShown || isWritten(line, mark) || near.includes(mark)} lit={place} />
              {help >= 2 && !isShown && <i className="nl-spot" style={{ left: wantedX, width: shape.thick * 0.5 }} />}
            </div>
            <Tags line={line} shape={shape} tags={tags} write={write} />
            <div
              className="nl-flag"
              data-look={isShown ? 'right' : isWrong ? 'refused' : 'asked'}
              data-waits={(at === null && !isShown) || undefined}
              data-held={isHeld || undefined}
              style={flagStyle(shape.flag, flagX, shape.top - (at === null && !isShown ? Math.min(shape.flag * 0.12, 26) : 0))}
            >
              <div
                ref={flag} className="nl-flag-body" tabIndex={0} onKeyDown={keys}
                role="slider" aria-label={t(S.wanted, { n: write(value) })} aria-valuemin={line.from / line.per} aria-valuemax={line.to / line.per} aria-valuenow={(place ?? line.from) / line.per} aria-valuetext={says} aria-disabled={isClosed || undefined}
              >
                <FlagToy text={write(value)} look={isShown ? 'right' : isWrong ? 'refused' : 'asked'} isTurned={turns(flagX - push, shape.flag, size.width)} />
              </div>
            </div>
            {at === null && !isShown && <span className="nl-down" style={{ left: homeX, top: shape.top }} aria-hidden />}
          </>
        )}
      </RulerBox>
      <p className="sr-only">{t(S.keys)}</p>
    </div>
  );
}

/** The soft end of a cut ruler: a touch shows more of it. */
function End({ top, side, label, isOff, onPress }: { top: number; side: 'start' | 'end'; label: string; isOff: boolean; onPress(): void }) {
  return (
    <button type="button" className="nl-end" data-side={side} style={{ top }} aria-label={label} disabled={isOff} {...usePress(onPress)}>
      <Icon name={side === 'start' ? 'chevron-left' : 'chevron-right'} />
    </button>
  );
}

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { Drawing } from '@zero1/art';
import { useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { toolSvg } from './drawings.ts';
import { RADIUS, Ring, VIEW, Wheel } from './Gears.tsx';
import { Invitation } from './Guides.tsx';
import { pictureOfPaint } from './keep.ts';
import type { PaintConfig, WheelsRound } from './logic.ts';
import { noteOf } from './notes.ts';
import type { ColorId } from './palette.ts';
import { pixelsFor } from './sheet.ts';
import { S } from './strings.ts';
import { Table, type Command, type Thing } from './Table.tsx';
import { colorThings, trayKindFor } from './tray.ts';
import { useFinish } from './useFinish.ts';
import { useWheel } from './useWheel.ts';
import { FIRST, holesFor, petalsOf, wheelsFor } from './wheels.ts';

/** One leaf of a flower after the other makes a little melody. */
const TUNE = [60, 64, 67, 72, 69, 67, 64, 62];
/** A line shorter than this is only a dot. */
const SOMETHING = 0.2;

/** Drawing with toothed wheels. */
export function Wheels({ round, env, api }: StageProps<PaintConfig, WheelsRound>) {
  const { t, n } = useLocale();
  const { colors } = round;
  const wheels = wheelsFor(round.wheels);
  const holes = holesFor(env.difficulty);
  const [wheel, setWheel] = useState(wheels.includes(FIRST) ? FIRST : wheels[0]);
  const [hole, setHole] = useState(holes[0]);
  const [color, setColor] = useState<ColorId>(colors[0]);
  const [isNight, setNight] = useState(round.paper === 'night');
  const [isMade, setMade] = useState(false);
  const [hasBegun, setBegun] = useState(false);

  const place = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const gear = useRef<SVGSVGElement>(null);
  const pen = useRef<HTMLSpanElement>(null);

  const finish = useFinish({ env, api }, isMade, (framed) => pictureOfPaint(framed, { paper: isNight ? 'night' : 'white', isRound: true }));
  const isOff = env.paused || finish.isFramed;
  const machine = useWheel({
    canvas, gear, pen, wheel, hole, color, isOff,
    ring: RADIUS / (2 * VIEW),
    speed: env.speed,
    onPetal: (count) => api.note(TUNE[count % TUNE.length], { instrument: 'marimba', volume: 0.5, seconds: 0.5 }),
    onClosed() {
      api.sfx('collect');
      api.sparkle(pen.current?.firstElementChild ?? null);
      api.announce(t(S.closed));
    },
  });

  const look = () => {
    const strokes = machine.curves.current.flatMap((curve) => curve.strokes);
    setMade(strokes.some(({ from, to }) => to - from > SOMETHING));
    setBegun(hasBegun || strokes.length > 0);
  };
  useEffect(look, [machine.drawn]);
  // Another wheel or another hole lies in the ring at once.
  useLayoutEffect(machine.show);

  const begin = () => {
    setBegun(true);
    api.sfx('turn');
  };
  const undo = (take: () => void) => {
    machine.play(false);
    take();
    machine.redraw();
  };
  const hasLines = machine.curves.current.length > 0 && isMade;
  const commands: Command[] = [
    {
      id: 'play', label: t(machine.isPlaying ? S.stop : S.play), look: machine.isPlaying ? 'pause' : 'play', color: 'yellow', isOff,
      onPress() {
        if (!machine.isPlaying) begin();
        machine.play(!machine.isPlaying);
      },
    },
    {
      id: 'hole', label: t(S.hole, { n: n(holes.indexOf(hole) + 1), count: n(holes.length) }), isOff: isOff || machine.isPlaying,
      look: { art: <HoleLook place={holes.indexOf(hole)} count={holes.length} /> },
      onPress() {
        setHole(holes[(holes.indexOf(hole) + 1) % holes.length]);
        api.sfx('pick');
      },
    },
    ...(env.difficulty > 1
      ? [{
          id: 'paper', label: t(S.paper), look: 'image' as const, isOff,
          onPress() {
            setNight(!isNight);
            api.sfx('flip');
          },
        }]
      : []),
    {
      id: 'undo', label: t(S.undo), look: 'undo', isOff: !hasLines || isOff,
      onPress() {
        undo(machine.undo);
        api.sfx('whoosh');
      },
    },
    {
      id: 'fresh', label: t(S.fresh), look: 'file', isOff: !hasLines || isOff,
      onPress() {
        undo(machine.clear);
        api.sfx('flip');
      },
    },
  ];
  const tools = wheels.map((count, i): Thing => ({
    id: `wheel-${count}`,
    label: t(S.wheel, { n: n(count) }),
    look: <WheelLook count={count} order={i} />,
    isTaken: count === wheel,
    onTake() {
      if (count === wheel) return;
      machine.play(false);
      setWheel(count);
      api.sfx('pick');
    },
  }));

  return (
    <Table
      env={env}
      tray={colorThings(colors, color, env.difficulty, t, (id) => {
        setColor(id);
        api.note(noteOf(colors, id), { instrument: 'marimba', seconds: 0.4 });
      })}
      trayKind={trayKindFor(env.difficulty)}
      trayLabel={t(S.colors)}
      tools={tools}
      toolsLabel={t(S.wheels)}
      commands={commands}
      isMade={isMade}
      finish={finish}
      aspect={1}
      isRound
      paper={isNight ? 'night' : 'white'}
    >
      <canvas ref={canvas} className="pt-flowers" />
      <div className="pt-machine">
        <Ring />
        <svg ref={gear} className="pt-gear" viewBox={`${-VIEW} ${-VIEW} ${2 * VIEW} ${2 * VIEW}`} aria-hidden>
          <Wheel teethCount={wheel} order={wheels.indexOf(wheel)} holes={holes} hole={hole} isClear />
        </svg>
        <span ref={pen} className="pt-pen" aria-hidden>
          <Drawing svg={toolSvg('crayon', color, 'circle')} />
        </span>
      </div>
      <div
        ref={place} className="pt-turn" role="application" tabIndex={isOff ? -1 : 0} aria-label={t(S.ring)} data-curves={machine.curves.current.length}
        {...machine.handlers}
        onPointerDown={(event) => {
          if (!isOff && !hasBegun) begin();
          machine.handlers.onPointerDown(event);
        }}
      />
      {/* After the place that it measures. */}
      <CanvasSize place={place} canvas={canvas} onResize={machine.redraw} />
      {!hasBegun && <Invitation way="turn" color={color} isDark={isNight} />}
    </Table>
  );
}

/** Wheels are shown as large as they are next to each other, but the small ones not too small. */
function WheelLook({ count, order }: { count: number; order: number }) {
  const radius = (RADIUS * count) / 72;
  const room = radius + 6 + (52 - count) * 0.45;
  return (
    <svg viewBox={`${-room} ${-room} ${2 * room} ${2 * room}`} data-petals={petalsOf(count)} aria-hidden>
      <Wheel teethCount={count} order={order} holes={[]} hole={0} />
    </svg>
  );
}

/** A small wheel that shows how far outside the pen is. */
function HoleLook({ place, count }: { place: number; count: number }) {
  return (
    <svg className="pt-hole-look" viewBox="-32 -32 64 64" aria-hidden>
      <circle r="27" fill="none" stroke="currentColor" strokeWidth="5" />
      {Array.from({ length: count }, (_, i) => (
        <circle key={i} cx={19 - (i * 22) / count} cy={i % 2 ? 7 : -5} r={i === place ? 6.5 : 3.2} fill={i === place ? '#EF4343' : 'currentColor'} opacity={i === place ? 1 : 0.45} />
      ))}
    </svg>
  );
}

/** The canvas is as fine as the screen. The curves are drawn anew, so they stay sharp. */
function CanvasSize({ place, canvas, onResize }: { place: RefObject<HTMLElement | null>; canvas: RefObject<HTMLCanvasElement | null>; onResize(): void }) {
  const { width, height } = useStageSize(place);
  useLayoutEffect(() => {
    if (width === 0) return;
    const pixels = pixelsFor(width, height, devicePixelRatio || 1);
    canvas.current!.width = pixels.width;
    canvas.current!.height = pixels.height;
    onResize();
  }, [width, height]);
  return null;
}

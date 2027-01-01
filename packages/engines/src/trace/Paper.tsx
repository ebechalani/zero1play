// The third level: a small model, writing lines, and an empty sheet. What a child writes is judged
// by its shape. Whoever is not there yet sees the model through the paper.
import { useEffect, useEffectEvent, useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { usePress, type Size, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { RoundButton } from '@zero1/ui';
import { Board } from './Board.tsx';
import { useSameFocus } from './focus.ts';
import { isWritten } from './judge.ts';
import { nameOf, paintOf } from './name.ts';
import { Arrows, BookLines, Filling, Groove, Paint, Starts } from './parts.tsx';
import { frameOf } from './room.ts';
import { rivalsOf, signOf, type SignName } from './sign.ts';
import { widthOf } from './size.ts';
import { HINTS, S } from './strings.ts';
import { evenly, softened, trackOf, type Point } from './track.ts';
import { usePen } from './usePen.ts';

interface PaperProps {
  name: SignName;
  stage: Size;
  env: StageEnv;
  api: StageApi;
  reward?: ReactNode;
  onDone(): void;
  /** This child needs a groove. */
  onGiveUp(): void;
}

/** So often a child tries alone, the second time with the model shining through. */
const TRIES = 2;

/** The model and the buttons lie beside a wide sheet, and above a high one. */
function plan({ width, height }: Size) {
  const isWide = width > height * 1.05;
  // On a phone that lies on its side the two buttons stand next to each other. A small one that stands has no
  // width for that: there they stand below each other, or the model would be larger than the sheet.
  const least = width < 420 && height > 245 ? 88 : height < 340 ? 160 : 118;
  const strip = isWide ? Math.min(260, Math.max(least, width * 0.2)) : Math.min(210, Math.max(96, height * 0.21));
  const gap = Math.min(24, strip * 0.12);
  return { isWide, strip, gap, sheet: isWide ? { width: width - strip - gap, height } : { width, height: height - strip - gap } };
}

export function Paper({ name, stage, env, api, reward, onDone, onGiveUp }: PaperProps) {
  const { t, n } = useLocale();
  const touch = useSameFocus<HTMLDivElement>();
  const { paused, hint, speed } = env;
  const sign = useMemo(() => signOf(name), [name.alphabet, name.sign, name.form]);
  const { isWide, strip, gap, sheet } = plan(stage);
  const frame = frameOf(sign, name, 3, sheet);
  const { unit, view } = frame;
  const width = widthOf(sign, 3);
  const drawing = useRef<SVGSVGElement>(null);
  const [misses, setMisses] = useState(0);
  const [isDone, setDone] = useState(false);
  const label = t(nameOf(name));

  const check = (ink: Point[][], isSure: boolean) => {
    if (isDone || paused) return;
    if (isWritten(ink, sign.tracks, rivalsOf(name))) {
      setDone(true);
      api.attempt({ question: 'sign', correct: true });
      api.announce(t(S.done, { name: label }));
      onDone();
      return;
    }
    // A sign grows line by line. Only the big button says "this is all".
    if (!isSure) return;
    api.attempt({ question: 'sign', correct: false });
    api.announce(t(S.again));
    if (misses + 1 >= TRIES) return onGiveUp();
    setMisses(misses + 1);
    pen.wipe();
  };
  const pen = usePen({
    tracks: sign.tracks, isActive: !paused && !isDone, speed,
    toUnits: ({ clientX, clientY }: PointerEvent) => {
      const { left, top } = drawing.current!.getBoundingClientRect();
      return { x: view.left + (clientX - left) / unit, y: view.top + (clientY - top) / unit };
    },
    onDown: () => api.sfx('pick'),
    onFull: () => api.sfx('bump'),
    onLine: (ink) => {
      api.note([72, 76, 79, 84][Math.min(3, ink.length - 1)], { instrument: 'marimba', seconds: 0.25, volume: 0.4 });
      check(ink, false);
    },
  });

  const help = useEffectEvent(() => {
    if (hint === 0 || isDone || paused) return;
    // When the model shines through already, the next help is the groove. It says itself what to do.
    if (hint > 1 || misses > 0) return onGiveUp();
    void api.say(t(HINTS.model));
  });
  useEffect(help, [hint]);

  const wipe = usePress(() => {
    api.sfx('whoosh');
    pen.wipe();
  });
  const ready = usePress(() => (pen.ink.length > 0 ? check(pen.ink, true) : api.sfx('tap')));

  const isShining = misses > 0 || hint > 0;
  const lines = pen.ink.map((line) => (line.length === 1 ? trackOf(`M${line[0].x},${line[0].y}`) : evenly(softened(line), 2)));
  const paint = paintOf(name);
  const isBusy = isDone || paused;
  // All lines are there and the game has said nothing: now the big button is meant.
  const isAsking = !isBusy && pen.ink.length >= sign.tracks.length;
  return (
    <div className="tr-writing" data-wide={isWide || undefined} style={{ gap }}>
      <div className="tr-strip" style={isWide ? { width: strip } : { height: strip }}>
        <Model sign={sign} name={name} size={isWide ? { width: strip, height: Math.min(strip * 1.15, stage.height - (strip < 160 ? 190 : 108)) } : { width: Math.min(strip * 1.2, stage.width * 0.42), height: strip }} label={t(S.model, { name: label })} />
        <div className="tr-buttons">
          <RoundButton icon="undo" label={t(S.wipe)} color="white" size="lg" sound={null} disabled={isBusy} {...wipe} />
          <span className="tr-ready" data-asks={isAsking || undefined}>
            <RoundButton icon="check" label={t(S.ready)} color="leaf" size="lg" sound={null} disabled={isBusy} {...ready} />
          </span>
        </div>
      </div>
      <div ref={touch} className="tr-touch" role="application" tabIndex={0} aria-label={t(S.sign, { name: label })} {...pen.on}>
        <Board frame={frame} mat="board" paint={paint} drawing={drawing} reward={reward} isDone={isDone}>
          <BookLines sign={sign} left={view.left + 6} right={view.left + view.width - 6} />
          {isShining && !isDone && (
            <g>
              <Groove tracks={sign.tracks} width={width} />
              <Arrows track={sign.tracks[Math.min(pen.ink.length, sign.tracks.length - 1)]} width={width} />
              <Starts tracks={sign.tracks} from={-1} size={Math.max(width * 0.46, 8 / unit)} n={n} />
            </g>
          )}
          {!isShining && !isDone && pen.ink.length === 0 && <Beginning at={sign.tracks[0].points[0]} size={Math.max(width * 0.6, 9 / unit)} />}
          <g className="tr-sign" data-done={isDone || undefined}>
            {isDone && <Filling sign={sign} name={name.sign} />}
            {/* The finished sign is the child's own writing, and not a better one. */}
            <Paint tracks={isDone && name.alphabet === 'shapes' ? sign.tracks : lines} width={width} />
          </g>
          <g ref={pen.wet} className="tr-lines">
            <path stroke="var(--deep)" strokeWidth={width} />
            <path stroke="var(--base)" strokeWidth={width * 0.84} />
          </g>
        </Board>
      </div>
    </div>
  );
}

/** A quiet light where the pen goes down first. */
const Beginning = ({ at: { x, y }, size }: { at: Point; size: number }) => (
  <g transform={`translate(${x} ${y})`} className="tr-beginning">
    <circle r={size * 1.7} fill="var(--color-yellow)" opacity="0.35" />
    <circle r={size} fill="var(--color-yellow)" />
    <circle cx={-size * 0.3} cy={-size * 0.35} r={size * 0.26} fill="var(--color-yellow-soft)" />
  </g>
);

/** The sign as it should become, on a little card. */
function Model({ sign, name, size, label }: { sign: ReturnType<typeof signOf>; name: SignName; size: Size; label: string }) {
  const frame = frameOf(sign, name, 3, size);
  return (
    <div className="tr-model z1-paint" data-paint={paintOf(name)} style={size}>
      <svg role="img" aria-label={label} viewBox={`${frame.view.left} ${frame.view.top} ${frame.view.width} ${frame.view.height}`}>
        <BookLines sign={sign} left={frame.view.left + 8} right={frame.view.left + frame.view.width - 8} />
        <Paint tracks={sign.tracks} width={widthOf(sign, 3)} />
        <Starts tracks={sign.tracks.slice(0, 1)} from={-1} size={widthOf(sign, 3) * 0.55} n={() => ''} />
      </svg>
    </div>
  );
}

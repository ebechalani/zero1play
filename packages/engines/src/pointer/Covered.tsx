import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { Drawing } from '@zero1/art';
import { Caption, heard, Picture, useEnding, useLater, usePress, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { distanceTo, layBlanket, mayStay, type Blanket as Cover, type Patch, type Point } from './blanket.ts';
import './cover.css';
import { BLANKET_ART, DOOR_FRAME, SPONGE, WIPING } from './drawings.ts';
import { Invite, useInvite } from './Invite.tsx';
import { focusNear, noRepeat, useArrows } from './keys.ts';
import type { Blanket, PointerConfig } from './logic.ts';
import type { CoverRound } from './plan.ts';
import { S } from './strings.ts';

/** Milliseconds between the two clicks of a double click. There is more time where everything is slower. */
const TWICE = 600;
/** Milliseconds until the last patches have blown away. Then the picture is named. */
const BLOWN = 500;
/** The tune that uncovers a picture climbs from low to high. */
const SCALE = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84];
const VOICES = { leaves: 'kalimba', snow: 'celesta', bubbles: 'glock', doors: 'marimba' } as const;

/** A picture hides under a blanket. Wiping, one click or two quick ones take its patches away. */
export function Covered({ config, round, roundIndex, env, api }: Omit<StageProps<PointerConfig, CoverRound>, 'roundCount'>) {
  const { t, n } = useLocale();
  const { mode } = round;
  const { blanket } = config;
  const root = useRef<HTMLDivElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const tool = useRef<HTMLSpanElement>(null);
  const face = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(root);
  const ratio = Math.min(1.5, Math.max(0.85, width / Math.max(1, height)));
  /** Laid once. A phone that is turned stretches it a little. */
  const [cover, setCover] = useState<Cover | null>(null);
  if (!cover && width > 0) setCover(layBlanket(round.patches, round.thick, ratio, round.seed));
  const patches = cover?.patches ?? [];
  // Leaves reach over the edge of the board, by a part of their size. Doors do not.
  const over = blanket === 'doors' ? 0.12 : 0.62;
  const wide = Math.min(width / (1 + over / (cover?.cols ?? 1)), (height / (1 + over / (cover?.rows ?? 1))) * ratio) * 0.97;
  const high = wide / ratio;
  /** How many layers were taken from each patch, and which way they flew. Wiping is faster than React, so the ref knows first. */
  const taken = useRef(new Map<number, number>());
  const [flown, setFlown] = useState<Record<number, { count: number; dx: number; dy: number; late?: number }>>({});
  const [isOpen, setIsOpen] = useState(false);
  /** The same, but known at once: a quick hand wipes many patches between two pictures of the screen. */
  const isOver = useRef(false);
  const { later } = useLater(env.held);
  const [isHeard, setIsHeard] = useState(false);
  const [deeds, setDeeds] = useState(0);
  const isInviting = useInvite(env, roundIndex === 0, deeds) && !isOpen;
  const resource = env.resource(round.id);
  const isGone = (index: number) => (flown[index]?.count ?? 0) >= patches[index].layers;

  const cell = { width: wide / (cover?.cols ?? 1), height: high / (cover?.rows ?? 1) };
  const lastNote = useRef(0);
  const take = (index: number, dx = 0, dy = -1) => {
    if (env.paused || isOver.current || (taken.current.get(index) ?? 0) >= patches[index].layers) return false;
    taken.current.set(index, (taken.current.get(index) ?? 0) + 1);
    const left = patches.filter((patch, i) => (taken.current.get(i) ?? 0) < patch.layers).length;
    const isDone = left <= (mode === 'wipe' ? mayStay(patches.length, env.difficulty) : 0);
    const now = performance.now();
    // The last one is heard as praise.
    if (!isDone && now - lastNote.current > 55) {
      lastNote.current = now;
      api.note(SCALE[Math.round((1 - left / patches.length) * (SCALE.length - 1))], { instrument: VOICES[blanket], volume: 0.55 });
    }
    setFlown((before) => {
      const next = { ...before, [index]: { count: taken.current.get(index)!, dx, dy } };
      if (isDone) patches.forEach(({ layers, x, y }, i) => (next[i]?.count ?? 0) < layers && (next[i] = { count: layers, dx: x - 0.5, dy: y - 0.6, late: ((i * 7) % 9) * 40 }));
      return next;
    });
    if (isDone) open();
    return true;
  };

  const open = () => {
    isOver.current = true;
    setIsOpen(true);
    api.attempt({ question: 'picture', correct: true, resourceId: round.id });
    api.sparkle(face.current);
    const name = () => void heard(resource && api.sayResource(resource), env.speed).then(() => later(() => setIsHeard(true), 0));
    later(name, BLOWN / env.speed);
  };
  useEnding(isOpen, isHeard, env, api);

  /* ---------- Wiping ---------- */

  /** Every hand that wipes: where it was, and the patches below it. One that lies double has to be left and wiped again. */
  const hands = useRef(new Map<number, { last: Point; under: Set<number> }>());
  const wipe = (event: PointerEvent<HTMLElement>) => {
    if (mode !== 'wipe' || isOpen) return;
    // Whoever comes back from a menu wipes from there on, and not all the way from where they were before.
    if (env.paused) return hands.current.clear();
    const box = board.current!.getBoundingClientRect();
    const here = { x: event.clientX - box.x, y: event.clientY - box.y };
    // There is one glove, and it stays with the first hand.
    if (hands.current.size === 0 || hands.current.keys().next().value === event.pointerId) {
      tool.current!.style.transform = `translate(${here.x}px, ${here.y}px)`;
      tool.current!.dataset.shown = '';
    }
    const { last: from, under } = hands.current.get(event.pointerId) ?? { last: here, under: new Set<number>() };
    const reach = Math.max(28, Math.max(cell.width, cell.height) * 0.6);
    const way = Math.hypot(here.x - from.x, here.y - from.y) || 1;
    const now = new Set<number>();
    let deed = false;
    patches.forEach(({ x, y }, index) => {
      if (distanceTo({ x: x * wide, y: y * high }, from, here) > reach) return;
      if (distanceTo({ x: x * wide, y: y * high }, here, here) <= reach) now.add(index);
      if (!under.has(index)) deed = take(index, (here.x - from.x) / way, (here.y - from.y) / way) || deed;
    });
    hands.current.set(event.pointerId, { last: here, under: now });
    if (deed) setDeeds((before) => before + 1);
  };
  const leave = (event: PointerEvent<HTMLElement>) => {
    hands.current.delete(event.pointerId);
    if (tool.current && hands.current.size === 0) delete tool.current.dataset.shown;
  };

  /* ---------- Clicking ---------- */

  const [lifted, setLifted] = useState<{ index: number; at: number } | null>(null);
  /** Single knocks on a door. After a few of them the hand comes back. */
  const [slow, setSlow] = useState(0);
  useEffect(() => {
    if (!lifted) return;
    return later(() => {
      setLifted(null);
      setSlow((before) => before + 1);
    }, TWICE / Math.min(1, env.speed));
  }, [lifted, env.speed, later]);

  const lost = useRef<Point | null>(null);
  const press = (index: number, button: HTMLElement) => {
    if (env.paused || isOpen) return;
    setDeeds(deeds + 1);
    if (mode === 'double' && lifted?.index !== index) {
      api.note(blanket === 'doors' ? 67 : 74, { instrument: 'woodblock', volume: 0.8 });
      return setLifted({ index, at: deeds });
    }
    if (mode === 'double') {
      api.note(72, { instrument: 'woodblock', volume: 0.8 });
      setLifted(null);
      setSlow(0);
    }
    if (button.matches(':focus-visible')) {
      const { x, y, width: w, height: h } = button.getBoundingClientRect();
      lost.current = { x: x + w / 2, y: y + h / 2 };
    }
    const { x, y } = patches[index];
    take(index, (x - 0.5) * 1.6, y - 0.75);
  };
  useLayoutEffect(() => {
    if (lost.current) focusNear(board.current, lost.current.x, lost.current.y);
    lost.current = null;
  }, [flown]);
  useArrows(root, !env.paused);

  const isStuck = mode === 'double' && slow > 1 && !lifted && !isOpen;
  // The hand shows it where there is still something to do, as near to the middle as possible.
  const target = isInviting || isStuck ? patches.filter((_, i) => !isGone(i)).sort((a, b) => Math.hypot(a.x - 0.5, a.y - 0.5) - Math.hypot(b.x - 0.5, b.y - 0.5))[0] : undefined;
  return (
    <div className="ptr-covered" ref={root} style={{ '--speed': env.speed } as CSSProperties} {...noRepeat}>
      {cover && (
        <div
          className="ptr-board"
          ref={board}
          data-mode={mode}
          data-blanket={blanket}
          data-open={isOpen || undefined}
          data-tone={round.seed % 4}
          style={{ width: wide, height: high, '--cell': `${Math.max(cell.width, cell.height)}px`, '--face': `${Math.min(wide, high) * 0.76}px` } as CSSProperties}
          onPointerDown={(event) => {
            if (mode !== 'wipe') return;
            event.currentTarget.setPointerCapture?.(event.pointerId);
            hands.current.delete(event.pointerId);
            wipe(event);
          }}
          onPointerMove={wipe}
          onPointerUp={(event) => event.pointerType !== 'mouse' && leave(event)}
          onPointerCancel={leave}
          onPointerLeave={leave}
        >
          <div className="ptr-hidden" ref={face} role="img" aria-label={isOpen ? t(resource?.name) : t(S.hidden)}>
            <i />
            <Picture resource={resource} alt="" />
          </div>
          {patches.map((patch, index) => (
            <Piece
              key={index}
              patch={patch}
              blanket={blanket}
              flight={flown[index]}
              isLifted={lifted?.index === index}
              isWiped={mode === 'wipe'}
              label={t(blanket === 'doors' ? S.door : S.patch, { n: n(index + 1) })}
              style={{ left: patch.x * wide - cell.width / 2, top: patch.y * high - cell.height / 2, ...cell }}
              onPress={(button) => press(index, button)}
            />
          ))}
          {isOpen && <Caption size="lg">{t(resource?.name)}</Caption>}
          {target && <Invite gesture={mode} size={Math.min(170, Math.max(74, wide * 0.24))} style={{ left: target.x * wide, top: target.y * high }} />}
          <span className="ptr-tool" ref={tool}>
            <Drawing svg={blanket === 'bubbles' ? SPONGE : WIPING} />
          </span>
        </div>
      )}
    </div>
  );
}

interface PieceProps {
  patch: Patch;
  blanket: Blanket;
  flight: { count: number; dx: number; dy: number; late?: number } | undefined;
  isLifted: boolean;
  /** The board hears the hand that wipes. Only keys and screen readers press the patch itself. */
  isWiped: boolean;
  label: string;
  style: CSSProperties;
  onPress(button: HTMLElement): void;
}

function Piece({ patch, blanket, flight, isLifted, isWiped, label, style, onPress }: PieceProps) {
  const press = usePress(onPress);
  const drawings = BLANKET_ART[blanket];
  const taken = flight?.count ?? 0;
  const isGone = taken >= patch.layers;
  const isDoor = blanket === 'doors';
  const wind = { '--dx': flight?.dx ?? 0, '--dy': flight?.dy ?? 0, '--late': `${flight?.late ?? 0}ms` };
  return (
    <span
      className="ptr-patch"
      data-lifted={isLifted || undefined}
      style={{ ...style, ...wind, '--in-x': (0.5 - patch.x) * 0.3, '--in-y': (0.5 - patch.y) * 0.3, '--turn': `${isDoor ? 0 : patch.turn}deg`, '--grown': isDoor ? 1 : patch.grown } as CSSProperties}
    >
      {isDoor && <Drawing className="ptr-wall" svg={DOOR_FRAME} />}
      {Array.from({ length: patch.layers }, (_, layer) => (
        <span key={layer} className="ptr-layer" data-gone={patch.layers - layer <= taken || undefined} data-top={layer > 0 || undefined}>
          <Drawing svg={drawings[(patch.look + layer) % drawings.length]} />
        </span>
      ))}
      <button type="button" data-choice aria-label={label} disabled={isGone} {...(isWiped ? { onClick: (event) => event.detail === 0 && onPress(event.currentTarget) } : press)} />
    </span>
  );
}

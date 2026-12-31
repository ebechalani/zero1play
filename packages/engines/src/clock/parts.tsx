import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { Icon } from '@zero1/art';
import { FitText, useKeys, usePress, useStageSize, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { RoundButton } from '@zero1/ui';
import { CLOCK_SHAPE, planRoom, type Desk } from './room.ts';
import { TypingInto } from './Stepper.tsx';
import { S } from './strings.ts';
import { HOUR } from './times.ts';

export const units = (count: number) => `calc(${count} * var(--u))`;

export function DoneButton({ size, isStill, isCalling, onDone }: { size: number; isStill: boolean; isCalling: boolean; onDone(): void }) {
  const { t } = useLocale();
  const press = usePress(onDone);
  return (
    <RoundButton
      icon="check" color="leaf" label={t(S.done)} className="ck-done" data-calling={isCalling || undefined} aria-disabled={isStill || undefined}
      style={{ '--cap': units(size - 8), '--lip': units(8), fontSize: units(size * 0.36) } as CSSProperties} {...press}
    />
  );
}

interface PlateProps {
  /** `glass` is the screen of a digital clock, `paper` a white label for words. */
  look: 'glass' | 'paper';
  label: string;
  onListen(): void;
  children: ReactNode;
}
/** What is asked for. Whoever touches it hears it. */
export function Plate({ look, label, onListen, children }: PlateProps) {
  const { t } = useLocale();
  const press = usePress<HTMLButtonElement>(onListen);
  return (
    <button type="button" className="ck-plate" data-look={look} aria-label={t(S.listen, { text: label })} {...press}>
      <span className="ck-plate-text">{look === 'paper' ? <FitText>{children}</FitText> : children}</span>
      <Icon name="sound" />
    </button>
  );
}

/** Half an hour is half a cake, and an hour and a half are one and a half. */
export function Cake({ minutes }: { minutes: number }) {
  const parts = Array.from({ length: Math.ceil(minutes / HOUR) }, (_, i) => Math.min(HOUR, minutes - i * HOUR));
  return (
    <svg viewBox={`0 0 ${parts.length * 46} 46`} className="ck-cake" style={{ aspectRatio: `${parts.length} / 1` }} aria-hidden>
      {parts.map((part, i) => {
        const turn = (part / HOUR) * 2 * Math.PI;
        return (
          <g key={i} transform={`translate(${i * 46 + 23} 22)`}>
            <circle cy="1.8" r="20.5" fill="#47249E" opacity=".35" /><circle r="20.5" fill="#E2D6FF" />
            {part === HOUR ? <circle r="20.5" fill="#8453EE" /> : <path d={`M0 0V-20.5A20.5 20.5 0 ${part > 30 ? 1 : 0} 1 ${(Math.sin(turn) * 20.5).toFixed(2)} ${(-Math.cos(turn) * 20.5).toFixed(2)}Z`} fill="#8453EE" />}
            {Array.from({ length: 12 }, (_, tick) => <circle key={tick} cy="-16.5" r={tick % 3 === 0 ? 1.9 : 1} fill="#FFF" transform={`rotate(${tick * 30})`} />)}
            <circle r="20.5" fill="none" stroke="#6938D9" strokeWidth="2" opacity=".5" /><ellipse cx="-9" cy="-11" rx="4.5" ry="2.6" fill="#FFF" opacity=".7" transform="rotate(-35 -9 -11)" />
          </g>
        );
      })}
    </svg>
  );
}

/** Width divided by height, and how much of the height the clock itself takes. */
export interface Shape {
  ratio: number;
  clock: number;
}
const ONLY_CLOCK: Shape[] = [{ ratio: CLOCK_SHAPE, clock: 1 }];

interface TableProps<Name extends string> {
  env: StageEnv;
  desks: readonly Desk<Name>[];
  clock: ReactNode;
  /** Beside the clock, on a desk that has room for it. */
  aside?: ReactNode;
  children(desk: Name): ReactNode;
  /** What stands in the place of the clock can take these shapes. The one with the largest clock wins. */
  shapes?: readonly Shape[];
  /** Enter does the same as the green button. */
  onEnter?(): void;
}

/** The clock, and beside it or below it what children work with. */
export function Table<Name extends string>({ env, desks, clock, aside, children, shapes = ONLY_CLOCK, onEnter }: TableProps<Name>) {
  const ref = useRef<HTMLDivElement>(null);
  const typing = useRef<((digit: number) => void) | null>(null);
  const size = useStageSize(ref);
  const rooms = size.width > 0 ? shapes.map((shape, index) => ({ index, share: shape.clock, ...planRoom({ width: size.width - 8, height: size.height - 8 }, desks, env.scale, shape.ratio) })) : [];
  const room = rooms.toSorted((a, b) => b.clock * b.share - a.clock * a.share)[0];
  useKeys({ lang: env.lang, paused: !onEnter || env.paused || env.reveal, signs: 'digits', onSign: (sign) => (typing.current && /^\d$/.test(sign) ? typing.current(Number(sign)) : false), onEnter });
  // Whoever begins with an arrow key finds the first thing to turn.
  useEffect(() => {
    const begin = ({ key, target }: KeyboardEvent) => {
      if (key.startsWith('Arrow') && target === document.body) ref.current?.querySelector<HTMLElement>('[role="spinbutton"]')?.focus();
    };
    addEventListener('keydown', begin);
    return () => removeEventListener('keydown', begin);
  }, []);
  return (
    <div ref={ref} className="ck-table" data-direction={room?.desk.direction} style={{ '--z1-speed': env.speed, '--u': `${room?.unit ?? 1}px` } as CSSProperties}>
      {room && (
        <>
          <div className="ck-place" data-shape={room.index} style={{ '--clock': `${room.clock}px` } as CSSProperties}>
            {clock}
            {room.desk.aside && <div style={{ width: units(room.desk.aside) }}>{aside}</div>}
          </div>
          <div className="ck-desk" data-desk={room.desk.name} style={{ width: units(room.desk.width), height: units(room.desk.height) }}><TypingInto value={typing}>{children(room.desk.name)}</TypingInto></div>
        </>
      )}
    </div>
  );
}

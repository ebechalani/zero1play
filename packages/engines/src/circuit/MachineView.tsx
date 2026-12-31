// Switches, cables, doors and the lamp. Cables with current are bright, and dots run along them.
import type { CSSProperties, ReactNode } from 'react';
import { usePress } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { DoorDrawing, Token } from './DoorDrawing.tsx';
import { Body } from './Drawings.tsx';
import type { Node } from './gates.ts';
import { DOOR, type GatesPlan, type Machine } from './machine.ts';
import { DOORS, PARTS, S } from './strings.ts';

/** Tells the switches apart: as many dots as its number. */
export const COLORS = ['#2F6BF0', '#E66A1F', '#8B5CF6'] as const;

interface MachineViewProps {
  machine: Machine;
  plan: GatesPlan;
  nodes: readonly Node[];
  gap: number | null;
  switches: readonly boolean[];
  /** Which doors are open. */
  open: readonly boolean[];
  /** Switches that a hint wants to be touched. */
  wanted: readonly number[];
  /** Nobody has touched a switch yet: the first one asks for it. */
  invites: boolean;
  isActive: boolean;
  onSwitch(index: number): void;
  /** Stands where a door is missing. */
  place: ReactNode;
  /** The lamp, for the sparkle. */
  lampRef: React.Ref<HTMLDivElement>;
}

export function MachineView({ machine, plan, nodes, gap, switches, open, wanted, invites, isActive, onSwitch, place, lampRef }: MachineViewProps) {
  const { t, n } = useLocale();
  const { scale } = plan;
  const boxAt = ({ x, y }: { x: number; y: number }, width: number, height: number): CSSProperties => ({ left: (x - width / 2) * scale, top: (y - height / 2) * scale, width: width * scale, height: height * scale });
  const isLive = (source: Machine['cables'][number]['from']) => ('switch' in source ? switches[source.switch] : open[source.door]);
  const isLit = open.at(-1) === true;
  const signalsOf = ({ from }: Node) => from.map(isLive);
  return (
    <div className="ci-machine" style={{ left: plan.machine.x, top: plan.machine.y, width: plan.machine.width, height: plan.machine.height, '--u': `${scale}px` } as CSSProperties}>
      <svg viewBox={`0 0 ${machine.width} ${machine.height}`} aria-hidden="true">
        {machine.cables.map(({ points, from }, i) => {
          const way = `M${points.map((point) => point.join(' ')).join('L')}`;
          const live = isLive(from);
          return (
            <g key={i} fill="none" strokeLinejoin="round" strokeLinecap="round" className="ci-cable" data-live={live || undefined}>
              <path d={way} stroke={live ? '#D97A12' : '#1B2A78'} strokeWidth="15" transform="translate(0.6 1.4)" />
              <path d={way} stroke={live ? '#FBBF24' : '#4058B8'} strokeWidth="12.5" />
              <path d={way} stroke={live ? '#FFF0B8' : '#7E95E8'} strokeWidth="3.4" transform="translate(-1.8 -2.4)" />
              {live && points.slice(1).map((point, k) => <Stream key={k} from={points[k]} to={point} />)}
            </g>
          );
        })}
      </svg>
      {machine.switches.map((spot, i) => (
        <Toggle key={i} index={i} isOn={switches[i]} isWanted={wanted.includes(i)} invites={invites && i === 0} disabled={!isActive} style={boxAt(spot, 118, 78)} label={t(S.state, { part: t(S.marked, { part: t(PARTS.switch), mark: n(i + 1) }), state: t(switches[i] ? S.on : S.off) })} onPress={() => isActive && onSwitch(i)} />
      ))}
      {machine.doors.map((spot, i) =>
        i === gap ? (
          <div key={i} className="ci-gate" style={boxAt(spot, DOOR.width, DOOR.height)}>
            {place}
          </div>
        ) : (
          <div key={i} className="ci-gate" role="img" aria-label={t(S.gate, { name: t(DOORS[nodes[i].gate]) })} style={boxAt(spot, DOOR.width, DOOR.height)}>
            <DoorDrawing gate={nodes[i].gate} isOpen={open[i]} signals={signalsOf(nodes[i])} />
          </div>
        ),
      )}
      <div ref={lampRef} className="ci-bulb" role="img" aria-label={t(S.state, { part: t(PARTS.lamp), state: t(isLit ? S.bright : S.dark) })} style={boxAt({ x: machine.lamp.x, y: machine.lamp.y - 4 }, 124, 124)}>
        <i className="ci-halo" style={{ opacity: isLit ? 1 : 0, transform: `scale(${isLit ? 0.95 : 0.5})` }} />
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <Body kind="lamp" rot={0} power={isLit ? 1 : 0} />
        </svg>
      </div>
    </div>
  );
}

/** Dots that go on by one place, on one straight piece of cable. */
function Stream({ from, to }: { from: [number, number]; to: [number, number] }) {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const count = Math.max(1, Math.round(Math.hypot(dx, dy) / 24));
  const step = [dx / count, dy / count];
  return (
    <g className="ci-stream" style={{ '--dx': `${step[0]}px`, '--dy': `${step[1]}px` } as CSSProperties}>
      {Array.from({ length: count }, (_, i) => (
        <circle key={i} cx={from[0] + step[0] * i} cy={from[1] + step[1] * i} r="3.6" fill="#fff" stroke="none" />
      ))}
    </g>
  );
}

interface ToggleProps {
  index: number;
  isOn: boolean;
  isWanted: boolean;
  invites: boolean;
  disabled: boolean;
  label: string;
  style: CSSProperties;
  onPress(): void;
}
/** A big switch with the signs of real ones: a ring for off, a bar for on. The Zero and the One. */
const Toggle = ({ index, isOn, isWanted, invites, disabled, label, style, onPress }: ToggleProps) => (
  <button type="button" className="ci-toggle" data-switch={index} aria-pressed={isOn} aria-label={label} aria-disabled={disabled} data-wanted={isWanted || undefined} data-invites={invites || undefined} style={style} {...usePress(onPress)}>
    <svg viewBox="0 0 118 78" aria-hidden="true">
      <rect x="6" y="12" width="106" height="60" rx="30" fill="#141845" />
      <rect x="6" y="8" width="106" height="60" rx="30" fill="#6C7BB4" />
      <rect x="6" y="8" width="106" height="60" rx="30" fill="#2FB36B" className="ci-track" data-on={isOn || undefined} />
      <rect x="22" y="13" width="60" height="6" rx="3" fill="#fff" opacity="0.35" />
      <g className="ci-knob" data-on={isOn || undefined}>
        <circle cx="36" cy="41" r="27" fill="#8593C4" />
        <circle cx="36" cy="38" r="27" fill="url(#ci-snow)" />
        <Token isOn={isOn} x={36} y={38} size={1.7} />
      </g>
      <Dots index={index} x={104} y={14} />
    </svg>
  </button>
);

export const Dots = ({ index, x, y }: { index: number; x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r="13" fill="#fff" />
    <circle r="11" fill={COLORS[index]} />
    {Array.from({ length: index + 1 }, (_, i) => (
      <circle key={i} cx={(i - index / 2) * 6} r="2.4" fill="#fff" />
    ))}
  </g>
);

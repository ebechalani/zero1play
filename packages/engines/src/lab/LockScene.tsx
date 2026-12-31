// A boat climbs a hill, and nothing but water lifts it.
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import type { StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { heightOf, lockMachine, type LockRound, type LockState } from './lock.ts';
import { LockLand } from './LockLand.tsx';
import { boatPlace, lockPlaces, type LockPlaces } from './lockPlaces.ts';
import { BoatToy, GateKnob, GateSlab, WheelToy } from './LockToys.tsx';
import type { LabConfig } from './logic.ts';
import { guideOf } from './machine.ts';
import { paint, pillar, type Vinyl } from './paint.tsx';
import type { Room } from './screen.ts';
import { S, WORDS } from './strings.ts';
import { useLab, type Lab } from './useLab.ts';
import { Flow, Layer, Spot, Thing, useRoom, World } from './World.tsx';
import './lock.css';

/** Milliseconds. The water takes its time. */
const FILL = 2600;
const SAIL = 2000;
const LASTS: Record<string, number> = { rises: FILL, sinks: FILL, fills: FILL, drains: FILL, inside: SAIL, top: SAIL, bottom: SAIL, equal: 1100, shut: 1000 };
const BOATS: Vinyl[] = ['coral', 'turquoise'];

/** The first boat once more, from its beginning to its end. */
function rideOf({ full, gates, boats }: LockRound): LockState[] {
  const shut = gates.map(() => false);
  const machine = lockMachine({ full, gates: shut, boats: boats.slice(0, 1) });
  const others = boats.slice(1).map((way) => (way === 'up' ? full.length + 1 : 0));
  const states = guideOf(machine).way(machine.start).reduce<LockState[]>((list, action) => [...list, machine.act(list.at(-1)!, action).state], [machine.start]);
  return states.map((state) => ({ ...state, boats: [...state.boats, ...others] }));
}

export function LockScene({ round, roundIndex, roundCount, env, api }: StageProps<LabConfig, LockRound>) {
  const machine = useMemo(() => lockMachine(round), [round]);
  const ride = roundIndex === roundCount - 1 ? () => rideOf(round) : undefined;
  const lab = useLab({ env, api, machine, guided: round.guide, words: WORDS.lock, task: round.task, lasts: (news) => LASTS[news] ?? 700, ride });
  return (
    <World id="lock" lab={lab} env={env} label={S.lockScene}>
      {(room) => <Canal round={round} state={lab.state} room={room} places={lockPlaces(room, round.full.length)} calm={env.reducedMotion} />}
    </World>
  );
}

/** The sluice through which water flows now: the one between the two basins that have changed. */
function useStream(full: boolean[], { pace, later }: Pick<Lab<unknown>, 'pace' | 'later'>): number | null {
  const [seen, setSeen] = useState({ full, at: null as number | null });
  if (seen.full !== full) {
    const changed = full.flatMap((isFull, i) => (isFull === seen.full[i] ? [] : [i]));
    // A chamber that got water got it through the sluice above, and one that lost it through the one below.
    setSeen({ full, at: changed.length === 0 ? null : full[changed[0]] ? changed[0] + 1 : changed[0] });
  }
  useEffect(() => {
    if (seen.at === null) return;
    return later(() => setSeen((now) => ({ ...now, at: null })), FILL * pace);
  }, [seen, pace, later]);
  return seen.at;
}

interface CanalProps {
  round: LockRound;
  state: LockState;
  room: Room;
  places: LockPlaces;
  calm: boolean;
}

export function Canal({ round, state, room, places, calm }: CanalProps) {
  const { t, n } = useLocale();
  const { lab } = useRoom();
  const { full, gates, boats } = state;
  const names = WORDS.lock.names;
  const chambers = full.length;
  const flowing = useStream(full, lab);
  const { happening } = lab;
  const refused = happening?.news === 'pressure' || happening?.news === 'still' ? Number(happening.action.split('-')[1]) : null;
  const goal = (boat: number) => (round.boats[boat] === 'up' ? chambers + 1 : 0);
  const hasArrived = (boat: number) => boats[boat] === goal(boat);
  /** What moves the boats now: a sluice, or their own propeller. */
  const move = { '--move': `${(flowing === null ? SAIL : FILL) / 1000}s` } as CSSProperties;
  return (
    <div className="lab-canal" style={move}>
      <LockLand places={places} chambers={chambers} />
      <Layer>
        {places.gates.map((x, i) => (
          <rect key={i} x={x - 2.2} y={places.knob(i)[1]} width="4.4" height={places.floor(i + 1) - places.knob(i)[1]} rx="2" fill={pillar('snow')} />
        ))}
      </Layer>
      {boats.map((basin, i) => {
        const isUp = round.boats[i] === 'up';
        const arrived = hasArrived(i);
        const at = boatPlace(places, full, basin, round.boats[i], arrived && boats.some((_, other) => !hasArrived(other)), room);
        const size = [places.boat, (places.boat * 22) / 26] as const;
        const toy = (
          <g transform={`scale(${places.boat / 26})`} className={arrived ? 'lab-idle lab-dance' : undefined}>
            <BoatToy color={BOATS[i % BOATS.length]} isLeft={!isUp} mood="awake" />
          </g>
        );
        return arrived ? (
          <Thing key={i} at={at} size={size} className="lab-boat" data={{ 'data-boat': `${i}` }}>{toy}</Thing>
        ) : (
          <Spot key={i} id={`boat-${i}`} name={t(names.boat, { n: n(i + 1) })} at={at} size={size} className="lab-boat" hand={[0, -2]} data={{ 'data-boat': `${i}` }}>
            {toy}
          </Spot>
        );
      })}
      {Array.from({ length: chambers + 2 }, (_, basin) => (
        <Pool key={basin} basin={basin} places={places} full={full} />
      ))}
      {places.gates.map((x, i) => (
        <Gate key={i} x={x} top={places.gateTop(i)} bottom={places.floor(i + 1) + 1} isOpen={gates[i]} />
      ))}
      {places.gates.map((_, i) => {
        const way = places.tunnel(i);
        return way.slice(1).map((to, k) => <Flow key={`${i} ${k}`} from={way[k]} to={to} look="drop" count={4} ms={520} isOn={flowing === i && !calm} />);
      })}
      {refused !== null && <Levels key={happening!.n} gate={refused} places={places} full={full} />}
      {places.gates.map((_, i) => (
        <Spot key={i} id={`sluice-${i}`} name={t(names.sluice, { n: n(i + 1) })} at={places.wheel(i)} size={[14, 14]} isRound hand={[0, 2]}>
          <WheelToy isTurning={flowing === i} />
        </Spot>
      ))}
      {places.gates.map((_, i) => (
        <Spot key={i} id={`gate-${i}`} name={t(names.gate, { n: n(i + 1) })} at={places.knob(i)} size={[15, 15]} isRound hand={[0, 2]} data={{ 'data-open': String(gates[i]) }}>
          <GateKnob isOpen={gates[i]} />
        </Spot>
      ))}
    </div>
  );
}

const box = (left: number, top: number, width: number, height: number) => ({ left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });

/** The water of one basin. It rises and sinks behind the edges of its box. */
function Pool({ basin, places, full }: { basin: number; places: LockPlaces; full: boolean[] }) {
  const { view } = useRoom();
  const [from, to] = places.span(basin);
  const isChamber = basin > 0 && basin <= full.length;
  const top = places.surface(isChamber ? basin : basin === 0 ? 0 : full.length);
  const down = places.surface(heightOf(full, basin)) - top;
  const bottom = places.floor(basin);
  const over = 2;
  return (
    <div className="lab-pool" style={box((from - view.left) * view.scale, (top - over - view.top) * view.scale, (to - from) * view.scale, (bottom - top + over) * view.scale)}>
      <div className="lab-water" style={{ top: over * view.scale, transform: `translateY(${down * view.scale}px)` }}>
        <i style={{ backgroundSize: `${8 * view.scale}px ${2 * view.scale}px`, height: 2 * view.scale, top: -1.2 * view.scale }} />
      </div>
    </div>
  );
}

/** Closed it stands in the water. Open it has sunk into the ground, and the boat sails over it. */
function Gate({ x, top, bottom, isOpen }: { x: number; top: number; bottom: number; isOpen: boolean }) {
  const { view } = useRoom();
  const height = bottom - top;
  return (
    <div className="lab-gate" data-open={isOpen || undefined} style={box((x - 4 - view.left) * view.scale, (top - view.top) * view.scale, 8 * view.scale, height * view.scale)}>
      <svg viewBox={`-4 0 8 ${height}`} aria-hidden="true">
        <GateSlab height={height} />
      </svg>
    </div>
  );
}

/** Why nothing moves: how high the water is on both sides, and where it presses. */
function Levels({ gate, places, full }: { gate: number; places: LockPlaces; full: boolean[] }) {
  const [left, right] = [gate, gate + 1].map((basin) => places.surface(heightOf(full, basin)));
  const x = places.gates[gate];
  const isEqual = left === right;
  return (
    <Layer className="lab-levels">
      <g strokeLinecap="round" strokeWidth="1.5" strokeDasharray="0.1 3.2" stroke={isEqual ? '#5CC45A' : '#FBBF24'} fill="none">
        <path d={`M${x - 24} ${left} H${x - 4}`} stroke="#fff" strokeWidth="2.6" />
        <path d={`M${x + 4} ${right} H${x + 24}`} stroke="#fff" strokeWidth="2.6" />
        <path d={`M${x - 24} ${left} H${x - 4} M${x + 4} ${right} H${x + 24}`} />
      </g>
      {!isEqual && (
        <g className="lab-press">
          {[4.5, 11].map((deep) => (
            <path key={deep} d={`M${x + 16} ${right + deep} H${x + 9} M${x + 9.6} ${right + deep} v-3 l-5.4 3 l5.4 3 Z`} fill={paint('yellow')} stroke="#FBBF24" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          ))}
        </g>
      )}
    </Layer>
  );
}

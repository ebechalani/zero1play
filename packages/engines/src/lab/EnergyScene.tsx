// Light for a small town: sun, wind and water make it, and no more can be used than is made.
import { useMemo } from 'react';
import type { StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { energyMachine, madeIn, MOST_WATER, needAt, usedIn, type EnergyRound, type EnergyState, type Time } from './energy.ts';
import { TALL_ENERGY, WIDE_ENERGY, type EnergyPlaces } from './energyPlaces.ts';
import { BatteryToy, BoardToy, ClockToy, DamToy, SolarToy, TapToy, TownHouse, TransformerToy, TurbineToy } from './EnergyToys.tsx';
import type { LabConfig } from './logic.ts';
import { guideOf, type Machine } from './machine.ts';
import { paint, Puffs, Tree, wash } from './paint.tsx';
import type { Point } from './screen.ts';
import { S, WORDS } from './strings.ts';
import { useLab } from './useLab.ts';
import { bend } from './WaterLand.tsx';
import { Flow, Layer, Spot, Thing, useRoom, World } from './World.tsx';
import './energy.css';

/** At the end the whole town shows a whole day, with everything it can have. */
type Seen = EnergyState & { town?: EnergyRound };

const LASTS: Record<string, number> = { evening: 1600, night: 1600, morning: 1600, line: 900, turbine: 900, dam: 700 };

const WHOLE_TOWN: EnergyRound = {
  scene: 'energy', task: 'whole-day', guide: false, solar: true, turbine: true, dam: true, battery: true, houses: 4,
  hours: [{ time: 'day', sun: 3, wind: 2 }, { time: 'evening', sun: 0, wind: 3 }, { time: 'night', sun: 0, wind: 2 }],
  start: { line: true, solar: false, turbine: false, water: 0, battery: 'empty', lit: [false, false, false, false] },
};

/** What the town looks like whenever as much is made as used, and the next morning. */
function aWholeDay(): Seen[] {
  const machine = energyMachine(WHOLE_TOWN);
  const states: EnergyState[] = [machine.start];
  for (const action of guideOf(machine).way(machine.start)) states.push(machine.act(states.at(-1)!, action).state);
  const hours = WHOLE_TOWN.hours.map((_, hour) => states.findLast((state) => state.hour === hour)!);
  return [...hours, hours[0]].map((state) => ({ ...state, town: WHOLE_TOWN }));
}

export function EnergyScene({ round, roundIndex, roundCount, env, api }: StageProps<LabConfig, EnergyRound>) {
  const machine = useMemo(() => energyMachine(round) as Machine<Seen>, [round]);
  const lab = useLab({ env, api, machine, guided: round.guide, words: WORDS.energy, task: round.task, lasts: (news) => LASTS[news] ?? 500, ride: roundIndex === roundCount - 1 ? aWholeDay : undefined, rideStep: 2400, again: ['more', 'less'] });
  return (
    <World id="energy" lab={lab} env={env} label={S.energyScene}>
      {({ isWide }) => <Town round={lab.state.town ?? round} state={lab.state} places={isWide ? WIDE_ENERGY : TALL_ENERGY} />}
    </World>
  );
}

function Town({ round, state, places }: { round: EnergyRound; state: Seen; places: EnergyPlaces }) {
  const { t, n } = useLocale();
  const { lab } = useRoom();
  const names = WORDS.energy.names;
  const { sun, wind, time } = round.hours[state.hour];
  const [made, used] = [madeIn(round, state), usedIn(round, state)];
  const isEqual = made === used && state.lit.every(Boolean);
  const [isSunny, isWindy] = [state.solar && sun > 0, state.turbine && wind > 0];
  const streams: [Point[], boolean][] = [
    ...(round.dam ? [[places.cables.dam, state.water > 0] as [Point[], boolean]] : []),
    ...(round.turbine ? [[places.cables.turbine, isWindy] as [Point[], boolean]] : []),
    ...(round.solar ? [[places.cables.solar, isSunny] as [Point[], boolean]] : []),
    ...(round.battery ? [[places.cables.battery, state.battery === 'giving'] as [Point[], boolean]] : []),
  ];
  const clock = <ClockToy time={time} isHidden={time === 'day' && round.solar && sun < 2} />;
  return (
    <>
      <TownLand time={time} places={places} isWindy={wind > 0} hasDam={round.dam} />
      <Layer>
        {[...streams.map(([way]) => way), ...places.toHouse.slice(0, round.houses)].map((way, i) => (
          <Cable key={i} way={way} />
        ))}
      </Layer>
      {streams.map(([way, isOn], i) => <Sparks key={i} way={way} isOn={isOn} />)}
      {places.toHouse.slice(0, round.houses).map((way, i) => <Sparks key={i} way={way} isOn={state.lit[i]} />)}
      {round.battery && <Sparks way={[...places.cables.battery].reverse()} isOn={state.battery === 'filling'} />}

      <Thing at={places.board} size={[42, 34]}>
        <BoardToy made={made} used={used} isEqual={isEqual} />
      </Thing>
      <p className="sr-only">{`${t(S.made, { n: n(made) })} – ${t(S.used, { n: n(used) })}`}</p>

      {round.dam && (
        <>
          <Thing at={places.dam} size={[38, 40]}><DamToy open={state.water} most={MOST_WATER} /></Thing>
          <Spot id="less" name={t(names.less)} at={places.less} size={[15, 15]} isRound hand={[0, 2]}><TapToy isMore={false} /></Spot>
          <Spot id="more" name={t(names.more)} at={places.more} size={[15, 15]} isRound hand={[0, 2]}><TapToy isMore /></Spot>
        </>
      )}
      {round.turbine && (
        <Spot id="turbine" name={t(names.turbine)} at={places.turbine} size={[23, 46]} hand={[0, -2]} data={{ 'data-on': String(state.turbine) }}>
          <TurbineToy isTurning={isWindy} isStill={wind === 0} gives={wind} />
        </Spot>
      )}
      {round.solar && (
        <Spot id="solar" name={t(names.solar)} at={places.solar} size={[26, 18]} data={{ 'data-on': String(state.solar) }}>
          <SolarToy isOn={isSunny} gives={sun} />
        </Spot>
      )}
      {round.battery && (
        <Spot id="battery" name={t(names.battery)} at={places.battery} size={[27, 14]} data={{ 'data-on': state.battery }}>
          <BatteryToy state={state.battery} />
        </Spot>
      )}
      <Spot id="line" name={t(names.line)} at={places.line} size={[15, 19]} hand={[0, 2]}>
        <TransformerToy isOn={state.line} />
      </Spot>
      {state.lit.map((isLit, i) => (
        <Spot key={i} id={`house-${i}`} name={t(names.house, { n: n(i + 1) })} at={places.houses[i]} size={[20, 19]} hand={[0, 2]} data={{ 'data-on': String(isLit) }}>
          <TownHouse index={i} isLit={isLit} needs={needAt(time)} />
        </Spot>
      ))}
      {round.hours.length > 1 ? (
        <Spot id="clock" name={t(names.clock)} at={places.clock} size={[20, 20]} isRound hand={[0, 4]} className={isEqual && !lab.isOver ? 'lab-ready' : undefined}>
          {clock}
        </Spot>
      ) : (
        <Thing at={places.clock} size={[20, 20]}>{clock}</Thing>
      )}
    </>
  );
}

const Cable = ({ way }: { way: Point[] }) => {
  const line = bend(way, 2.5);
  return (
    <g fill="none" strokeLinecap="round">
      <path d={line} stroke="#1B7256" strokeWidth="2.6" opacity="0.35" transform="translate(0.3 0.6)" />
      <path d={line} stroke="#26346F" strokeWidth="2" />
      <path d={line} stroke="#7C8DD6" strokeWidth="0.6" transform="translate(0 -0.35)" />
    </g>
  );
};

/** Sparks run along a cable, piece by piece. */
const Sparks = ({ way, isOn }: { way: Point[]; isOn: boolean }) =>
  way.slice(1).map((to, i) => {
    const length = Math.hypot(to[0] - way[i][0], to[1] - way[i][1]);
    return <Flow key={i} from={way[i]} to={to} look="spark" count={Math.max(1, Math.round(length / 11))} ms={Math.max(260, length * 45)} isOn={isOn} />;
  });

/** Hills and sky. Evening and night lie over the day and fade in. */
function TownLand({ time, places, isWindy, hasDam }: { time: Time; places: EnergyPlaces; isWindy: boolean; hasDam: boolean }) {
  const { view, isWide } = useRoom();
  const { left, top, width, height } = view;
  const [right, bottom] = [left + width, top + height];
  const ground = 58;
  const [tx, ty] = places.turbine;
  return (
    <>
      <Layer>
        <rect x={left} y={top} width={width} height={height} fill="url(#lab-sky)" />
        <g transform={`translate(${left + width * 0.3} ${top + 7}) scale(0.5)`} opacity="0.8"><Puffs fill="url(#lab-snow)" /></g>
        <g transform={`translate(${left + width * 0.66} ${top + 6}) scale(0.42)`} opacity="0.8"><Puffs fill="url(#lab-snow)" /></g>
      </Layer>
      <Layer className={time === 'evening' ? 'lab-hour lab-now' : 'lab-hour'}>
        <defs>
          <linearGradient id="lab-evening" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6A5BC8" />
            <stop offset="0.4" stopColor="#E77FA8" />
            <stop offset="0.75" stopColor="#FFC58A" />
          </linearGradient>
          <linearGradient id="lab-night" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#141C52" />
            <stop offset="0.75" stopColor="#4A4FA8" />
          </linearGradient>
        </defs>
        <rect x={left} y={top} width={width} height={height} fill="url(#lab-evening)" />
      </Layer>
      <Layer className={time === 'night' ? 'lab-hour lab-now' : 'lab-hour'}>
        <rect x={left} y={top} width={width} height={height} fill="url(#lab-night)" />
        {Array.from({ length: 26 }, (_, i) => (
          <circle key={i} cx={left + ((i * 37) % 100) * (width / 100)} cy={top + ((i * 23) % 44)} r={0.35 + (i % 3) * 0.18} fill={i % 4 ? '#fff' : '#FFE08A'} />
        ))}
      </Layer>
      <Layer>
        <ellipse cx={isWide ? 70 : 30} cy={ground + 6} rx="52" ry="17" fill="#9AD79A" />
        <ellipse cx={isWide ? 142 : 78} cy={ground + 7} rx="46" ry="22" fill="#86CC93" />
        {hasDam && <ellipse cx={places.dam[0]} cy={ground + 4} rx="26" ry="24" fill="#8F8AD0" opacity="0.55" />}
        <path d={`M${left - 2} ${ground + 1} Q${left + width * 0.25} ${ground - 4} ${left + width * 0.5} ${ground} T${right + 2} ${ground - 1} V${bottom + 2} H${left - 2} Z`} fill={wash('leaf')} />
        {isWide && !hasDam && [[4, 62, 1.15], [15, 60, 0.85], [25, 64, 1], [12, 76, 1.2], [34, 61, 0.7]].map(([x, y, size], i) => <Tree key={i} x={x} y={y} size={size} color={i % 2 ? 'turquoise' : 'leaf'} />)}
        <Tree x={isWide ? 68 : 38} y={ground + 1} size={0.75} color="turquoise" />
        <Tree x={isWide ? 116 : 5} y={isWide ? 81 : 72} size={0.8} />
        {isWide ? <Tree x={right - 3} y={ground + 2} size={0.8} /> : <Tree x={97} y={88} size={0.7} color="turquoise" />}
        <g fill="#fff" opacity="0.8">
          {Array.from({ length: 14 }, (_, i) => (
            <circle key={i} cx={left + 4 + ((i * 29) % 100) * (width / 100)} cy={ground + 9 + ((i * 17) % 30)} r="0.5" fill={i % 3 ? '#fff' : paint('yellow')} />
          ))}
        </g>
      </Layer>
      {isWindy && (
        <Layer className="lab-idle lab-breeze">
          <path d={`M${tx - 26} ${ty - 22} h14 q3 0 3 -2.4 t-2.4 -2 M${tx - 22} ${ty - 14} h9 M${tx + 10} ${ty - 24} h9 q2.4 0 2.4 -2`} fill="none" stroke="#fff" strokeWidth="1.1" strokeLinecap="round" opacity="0.85" />
        </Layer>
      )}
    </>
  );
}

// The journey of water: one drop goes all the way round.
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { LabConfig } from './logic.ts';
import type { Point } from './screen.ts';
import { S, WORDS } from './strings.ts';
import { useLab } from './useLab.ts';
import { isCloud, waterMachine, type DropPlace, type WaterRound, type WaterState } from './water.ts';
import { RiverAndLake, WaterLand } from './WaterLand.tsx';
import { restOf, TALL_WATER, WIDE_WATER, wayOf, type WaterPlaces } from './waterPlaces.ts';
import { CloudToy, DropToy, FlowerBed, HouseToy, SunToy, TowerToy, WindToy, WishToy, WorksToy } from './WaterToys.tsx';
import { Flow, Spot, Thing, usePlace, useRoom, World } from './World.tsx';

/** Milliseconds that each step takes. */
const LASTS: Record<string, number> = { rise: 2400, plants: 2200, melt: 2600, awake: 700, overField: 1500, overPeak: 1700, rainSea: 1700, rainField: 1900, rainPeak: 3000, snow: 2000, pump: 2600, shower: 3200, clean: 2800 };
const TRIPS: Record<string, number> = { 'cloud-sea cloud-field': 1500, 'cloud-field cloud-peak': 1700, 'cloud-peak lake': 3000, 'tower drain': 3200, 'sea cloud-sea': 2400 };
const tripMs = (from: DropPlace, to: DropPlace) => TRIPS[`${from} ${to}`] ?? 2400;

/** Once all the way round, for the end of the game. */
function rideOf(cold: boolean, got: WaterState['got']): WaterState[] {
  const drops: DropPlace[] = ['cloud-sea', 'cloud-field', 'cloud-peak', ...(cold ? (['snow'] as const) : []), 'lake', 'tower', 'drain', 'sea'];
  return drops.map((drop) => ({ drop, sun: true, got }));
}

export function WaterScene({ round, roundIndex, roundCount, env, api }: StageProps<LabConfig, WaterRound>) {
  const machine = useMemo(() => waterMachine(round), [round]);
  const ride = useMemo(() => (roundIndex === roundCount - 1 ? [{ drop: 'sea' as const, sun: true, got: round.wishes }, ...rideOf(round.cold, round.wishes)] : []), [round, roundIndex, roundCount]);
  const lab = useLab({ env, api, machine, guided: round.guide, words: WORDS.water, task: round.task, lasts: (news) => LASTS[news] ?? 700, ride });
  return (
    <World id="water" lab={lab} env={env} label={S.waterScene}>
      {({ isWide }) => <Journey round={round} state={lab.state} places={isWide ? WIDE_WATER : TALL_WATER} calm={env.reducedMotion} />}
    </World>
  );
}

/** Where the drop comes from, for as long as it is on its way. */
function useTrip(drop: DropPlace, pace: number, calm: boolean) {
  const [trip, setTrip] = useState({ from: drop, to: drop, isOn: false });
  if (trip.to !== drop) setTrip({ from: trip.to, to: drop, isOn: true });
  useLayoutEffect(() => {
    if (!trip.isOn) return;
    const timer = setTimeout(() => setTrip((now) => ({ ...now, isOn: false })), calm ? 500 : tripMs(trip.from, trip.to) * pace);
    return () => clearTimeout(timer);
  }, [trip, pace, calm]);
  return trip;
}

function Journey({ round, state, places, calm }: { round: WaterRound; state: WaterState; places: WaterPlaces; calm: boolean }) {
  const { t } = useLocale();
  const { lab } = useRoom();
  const { drop, sun, got } = state;
  const trip = useTrip(drop, lab.pace, calm);
  const names = WORDS.water.names;
  const goes = (from: DropPlace, to: DropPlace) => trip.isOn && trip.from === from && trip.to === to;
  const isWashing = goes('tower', 'drain');
  const wants = (wish: (typeof round.wishes)[number]) => round.wishes.includes(wish) && !got.includes(wish);
  const cloudAt = places.clouds[isCloud(drop) ? (drop as 'cloud-sea') : isCloud(trip.from) ? (trip.from as 'cloud-sea') : 'cloud-sea'];
  const hasCloud = isCloud(drop) && !goes('sea', 'cloud-sea') && !goes('field', 'cloud-field');
  const rains = trip.isOn && isCloud(trip.from) && !isCloud(drop);
  const isBlowing = trip.isOn && isCloud(trip.from) && isCloud(drop);
  const [hx, hy] = places.house;
  const [fx, fy] = places.flowers;
  const [sx, sy] = places.sea;
  const under: Point = [cloudAt[0], cloudAt[1] + 6];
  return (
    <>
      <WaterLand places={places} />
      <RiverAndLake places={places} isFull={drop === 'lake'} />
      <Thing at={[fx, fy + 2]} size={[28, 18]} className={got.includes('flowers') || !wants('flowers') ? 'lab-flowers lab-fresh' : 'lab-flowers'}>
        <FlowerBed />
      </Thing>
      <Spot id="works" name={t(names.works)} at={places.works} size={[27, 18]}>
        <WorksToy look={goes('drain', 'sea') ? 'cleaning' : drop === 'drain' ? 'used' : 'empty'} />
      </Spot>
      <Spot id="pump" name={t(names.pump)} at={places.tower} size={[17, 33]} hand={[0, 8]}>
        <TowerToy isFull={drop === 'tower' && !trip.isOn} isPumping={goes('lake', 'tower')} />
      </Spot>
      <Spot id="shower" name={t(names.shower)} at={places.house} size={[30, 30]} hand={[1.5, 0]}>
        <HouseToy mood={isWashing ? 'showering' : wants('wash') ? 'waiting' : 'clean'} />
      </Spot>
      <Flow from={[hx + 1.6, hy + 1.4]} to={[hx + 1.6, hy + 12]} look="rain" count={6} ms={500} spread={5} isOn={isWashing} />

      <Flow from={[sx, sy - 7]} to={[places.clouds['cloud-sea'][0] - 2, places.clouds['cloud-sea'][1] + 4]} look="steam" count={5} ms={1700} spread={12} isOn={goes('sea', 'cloud-sea')} />
      <Flow from={[fx, fy]} to={[fx, places.clouds['cloud-field'][1] + 4]} look="steam" count={5} ms={1500} spread={16} isOn={goes('field', 'cloud-field')} />
      <Flow
        from={under} to={drop === 'sea' ? [under[0], sy - 4] : drop === 'field' ? [under[0], fy + 6] : [under[0] + 8, under[1] + 17]}
        look={drop === 'snow' ? 'snow' : 'rain'} count={drop === 'snow' ? 8 : 12} ms={drop === 'snow' ? 1500 : 650} spread={18} isOn={rains}
      />

      <Spot id="sun" name={t(names.sun)} at={places.sun} size={[20, 20]} isRound>
        <SunToy isAwake={sun} />
      </Spot>
      <Spot id="wind" name={t(names.wind)} at={places.wind} size={[21, 17]} hand={[-1, 1]}>
        <WindToy isBlowing={isBlowing} />
      </Spot>
      {wants('flowers') && <Thing at={[fx + 13, fy - 8]} size={[14, 14]} className="lab-idle lab-bob"><WishToy /></Thing>}
      {wants('wash') && !isWashing && <Thing at={[hx + 12, hy - 14]} size={[14, 14]} className="lab-idle lab-bob"><WishToy /></Thing>}
      {hasCloud || rains ? (
        <Spot id="cloud" name={t(names.cloud)} at={cloudAt} size={[27, 16]} className={hasCloud ? 'lab-cloud' : 'lab-cloud lab-gone'}>
          <CloudToy isHeavy={drop === 'cloud-peak' || trip.from === 'cloud-peak'} />
        </Spot>
      ) : null}
      <Drop trip={trip} places={places} calm={calm} />
    </>
  );
}

/** Travels through the sky, the river and the pipes. In a cloud it is the cloud. */
function Drop({ trip: { from, to, isOn }, places, calm }: { trip: { from: DropPlace; to: DropPlace; isOn: boolean }; places: WaterPlaces; calm: boolean }) {
  const { lab, view } = useRoom();
  const place = usePlace();
  const toy = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!isOn || calm) return;
    const way = wayOf(from, to, places);
    const lengths = way.map(([x, y], i) => (i === 0 ? 0 : Math.hypot(x - way[i - 1][0], y - way[i - 1][1])));
    const whole = lengths.reduce((sum, one) => sum + one, 0) || 1;
    let gone = 0;
    const frames = way.map((point, i) => {
      gone += lengths[i];
      const isHidden = isCloud(from) && i === 0 ? 0 : isCloud(to) && i === way.length - 1 ? 0 : 1;
      return { transform: place(point), opacity: isCloud(from) && isCloud(to) ? 0 : isHidden, offset: Math.min(1, gone / whole) };
    });
    const ride = toy.current!.animate(frames, { duration: tripMs(from, to) * lab.pace, easing: 'cubic-bezier(0.4, 0.1, 0.4, 1)' });
    return () => ride.cancel();
    // Only a new trip is a reason to travel: a window that changes its size is not.
  }, [from, to, isOn, calm]);
  const look = to === 'drain' ? 'used' : to === 'snow' ? 'snow' : 'clean';
  return (
    <div ref={toy} className="lab-thing lab-drop" data-drop={to} style={{ transform: place(restOf(to, places)), opacity: isCloud(to) ? 0 : 1 }}>
      <svg viewBox="-8 -9 16 18" className="lab-idle lab-bob" style={{ width: 16 * view.scale, height: 18 * view.scale }} aria-hidden="true">
        <DropToy look={look} mood="awake" />
      </svg>
    </div>
  );
}

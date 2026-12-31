// The whole cycle at once, for paper: everything flows, and what a child can name has a number.
import { useLocale } from '@zero1/i18n';
import { LABELS, type Label } from './paper.ts';
import type { Point } from './screen.ts';
import { RiverAndLake, WaterLand } from './WaterLand.tsx';
import { WIDE_WATER as PLACES } from './waterPlaces.ts';
import { CloudToy, FlowerBed, HouseToy, SunToy, TowerToy, WindToy, WorksToy } from './WaterToys.tsx';
import { Layer, Thing } from './World.tsx';

const NUMBERS: Record<Label, Point> = { sea: [10, 74], vapour: [25, 56], cloud: [90, 9], rain: [110, 29], river: [152, 41], tower: [127, 46], house: [90, 24], works: [44, 46] };

const drops: Point[] = Array.from({ length: 14 }, (_, i) => [113 + ((i * 5) % 23), 26 + ((i * 7) % 11)]);

export function WaterPicture() {
  const { n } = useLocale();
  const { clouds, flowers, house, sun, tower, wind, works } = PLACES;
  return (
    <>
      <WaterLand places={PLACES} />
      <RiverAndLake places={PLACES} isFull />
      <Thing at={[flowers[0], flowers[1] + 2]} size={[28, 18]}><FlowerBed /></Thing>
      <Thing at={works} size={[27, 18]}><WorksToy look="used" /></Thing>
      <Thing at={tower} size={[17, 33]}><TowerToy isFull isPumping={false} /></Thing>
      <Thing at={house} size={[30, 30]}><HouseToy mood="showering" /></Thing>
      <Thing at={[sun[0], sun[1] + 2]} size={[20, 20]}><SunToy isAwake /></Thing>
      <Thing at={wind} size={[21, 17]}><WindToy isBlowing={false} /></Thing>
      <Layer>
        <g stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
          {[31, 37, 43].map((x, i) => (
            <path key={x} d={`M${x} ${57 - i * 2} q-3 -4 0 -8 t0 -8 t0 -8 M${x - 2} ${35.4 - i * 2} l2 -2.6 l2.2 2.4`} />
          ))}
        </g>
        <g stroke="#2F7FE0" strokeWidth="1.2" strokeLinecap="round">
          {drops.map(([x, y]) => (
            <path key={`${x} ${y}`} d={`M${x} ${y} l-0.9 3`} />
          ))}
        </g>
      </Layer>
      <Thing at={clouds['cloud-sea']} size={[27, 16]}><CloudToy isHeavy={false} /></Thing>
      <Thing at={[77, 13]} size={[27, 16]}><CloudToy isHeavy={false} /></Thing>
      <Thing at={clouds['cloud-peak']} size={[27, 16]}><CloudToy isHeavy /></Thing>
      <Layer>
        {LABELS.map((label, i) => (
          <g key={label} transform={`translate(${NUMBERS[label].join(' ')})`}>
            <circle r="4.6" fill="#fff" stroke="#1E2A5A" strokeWidth="0.8" />
            <text y="2.2" fontSize="6.4" fontWeight="700" textAnchor="middle" fill="#1E2A5A">{n(i + 1)}</text>
          </g>
        ))}
      </Layer>
    </>
  );
}

import type { ReactNode } from 'react';
import { Drawing } from '@zero1/art';
import { CharacterView } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { Load } from '@zero1/engines/train/loads.ts';
import { coveredWagon, loadOf, locomotive, openWagon, wheel } from '@zero1/engines/train/wagons.ts';
import { At, CORE_CHARACTER, Look, Scene, type EngineCover } from './parts.tsx';

/** A part of the train, by its upper left corner. */
const Part = ({ x, y, width, height, tilt, children }: { x: number; y: number; width: number; height: number; tilt?: number; children: ReactNode }) => (
  <At x={x + width / 2} y={y + height / 2} width={width} height={height} tilt={tilt}>{children}</At>
);

const WAGON = { width: 32, height: 29.9 };
const LOADS: Load[] = ['blue-tent', 'giraffe-wagon'];

/** The locomotive has its first wagon, and the second one comes from above. All of them go where the reader begins. */
export const cover: EngineCover = {
  icon: 'train',
  Cover: ({ config, pictures, show }) => {
    const { dir } = useLocale();
    const flip = dir === 'rtl';
    const place = (x: number, width: number) => (flip ? 120 - x - width : x);
    const isLoaded = config.wagons === 'pictures' && pictures.length > 1;
    const isHard = config.levels?.[1]?.tasks?.length > 1;
    const wagons = [
      { x: 48, y: 36, tilt: 0 },
      { x: 83, y: 23, tilt: flip ? -9 : 9 },
    ];
    return (
      <Look x={place(44, 0)} y={43} width={82}>
        <Scene>
          <defs>
            <linearGradient id="train-cover-rail" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#F4F7FF" />
              <stop offset="1" stopColor="#8593C4" />
            </linearGradient>
          </defs>
          <rect x="-60" y="66" width="240" height="8" fill="#C98A4B" />
          {Array.from({ length: 30 }, (_, i) => (
            <rect key={i} x={-58 + i * 8} y="67" width="4.4" height="3" rx="1" fill="#8E5A34" />
          ))}
          <rect x="-60" y="64.6" width="240" height="2.4" fill="url(#train-cover-rail)" />
          <g transform={flip ? 'translate(120 0) scale(-1 1)' : undefined}>
            {[[17, 27, 4], [23, 19, 5.6], [32, 10, 7]].map(([x, y, r]) => (
              <circle key={r} cx={x} cy={y} r={r} fill="#FFFFFF" opacity="0.92" />
            ))}
            <rect x="83" y="42" width="31" height="22" rx="5" fill="#FFFFFF" opacity="0.6" />
            <rect x="44" y="57.4" width="6" height="2.4" rx="1.2" fill="#FBBF24" />
          </g>
        </Scene>
        <Part x={place(5, 41.6)} y={35} width={41.6} height={29.9}>
          <Drawing svg={locomotive()} style={flip ? { scale: '-1 1' } : undefined} />
        </Part>
        <Part x={place(31.4, 11.5)} y={40.1} width={11.5} height={10.9}>
          <span style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: '22%' }}>
            <span style={{ position: 'absolute', left: '-14%', top: '-58%', width: '128%' }}>
              <CharacterView id={CORE_CHARACTER} expression="happy" still />
            </span>
          </span>
        </Part>
        {[12.9, 20.4, 36.4].map((x, i) => (
          <Part key={x} x={place(x - (i === 2 ? 4.2 : 3.2), i === 2 ? 8.4 : 6.4)} y={i === 2 ? 56.4 : 58.4} width={i === 2 ? 8.4 : 6.4} height={i === 2 ? 8.4 : 6.4}>
            <Drawing svg={wheel()} />
          </Part>
        ))}
        {wagons.map(({ x, y, tilt }, i) => (
          <Part key={x} x={place(x, WAGON.width)} y={y - 1} width={WAGON.width} height={WAGON.height} tilt={tilt}>
            <span style={{ position: 'absolute', inset: 0 }}>
              <Drawing svg={isLoaded ? openWagon(i) : isHard && i === 0 ? coveredWagon() : loadOf(LOADS[i])} />
            </span>
            {isLoaded && <span style={{ position: 'absolute', left: '16%', top: '1%', width: '68%', height: '62%' }}>{show(pictures[i])}</span>}
            {[25, 75].map((left) => (
              <span key={left} style={{ position: 'absolute', left: `${left - 11}%`, top: '75%', width: '22%', aspectRatio: '1' }}>
                <Drawing svg={wheel()} />
              </span>
            ))}
          </Part>
        ))}
      </Look>
    );
  },
};

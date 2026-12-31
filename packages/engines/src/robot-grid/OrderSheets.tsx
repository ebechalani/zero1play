import type { CSSProperties, ReactNode } from 'react';
import { Drawing } from '@zero1/art';
import { ExercisePages, useWorksheet, type WorksheetProps } from '@zero1/engine-sdk';
import { defineStrings, useLocale } from '@zero1/i18n';
import { FLAG } from './drawings.ts';
import type { RobotConfig, RobotRound } from './logic.ts';
import { MapPicture } from './MapPicture.tsx';
import { OrderMark } from './OrderMark.tsx';
import { fromBlocks } from './program.ts';
import { BOX, Boxes, fit, ROOM } from './sheet.tsx';
import './sheets.css';
import { COMMANDS } from './strings.ts';
import type { Turning, WheelOrder } from './wheel.ts';
import { runProgram } from './world.ts';

const S = defineStrings('robot-grid.orders', {
  follow: { en: 'Follow the orders with your pencil. Draw the way, and a cross where it ends.', fr: 'Suis les ordres avec ton crayon. Dessine le chemin et mets une croix là où il finit.', ar: 'نَتْبَعُ الْأَوَامِرَ بِالْقَلَم. نَرْسُمُ الطَّرِيقَ وَنَضَعُ عَلَامَةً حَيْثُ يَنْتَهِي.' },
  given: { en: 'The number says how many times the wheel turns. Draw the orders that lead to the goal.', fr: 'Le nombre dit combien de fois la roue tourne. Dessine les ordres qui mènent au but.', ar: 'يَدُلُّ الْعَدَدُ عَلَى دَوْرَاتِ الْعَجَلَة. نَرْسُمُ الْأَوَامِرَ الَّتِي تُوصِلُ إِلَى الْهَدَف.' },
  set: { en: 'Draw the orders that lead to the goal. In the middle, write how many times the wheel turns.', fr: 'Dessine les ordres qui mènent au but. Au milieu, écris combien de fois la roue tourne.', ar: 'نَرْسُمُ الْأَوَامِرَ الَّتِي تُوصِلُ إِلَى الْهَدَف. فِي الْوَسَطِ نَكْتُبُ كَمْ مَرَّةً تَدُورُ الْعَجَلَة.' },
  until: { en: 'The wheel turns until the robot is there. Draw the orders that lead to the goal.', fr: 'La roue tourne jusqu’à l’arrivée du robot. Dessine les ordres qui mènent au but.', ar: 'تَدُورُ الْعَجَلَةُ حَتَّى يَصِلَ الرُّوبُوت. نَرْسُمُ الْأَوَامِرَ الَّتِي تُوصِلُ إِلَى الْهَدَف.' },
});
const FILL = { given: S.given, set: S.set, until: S.until } satisfies Record<Turning, unknown>;

/* All lengths are millimetres. */
const PAPER_WHEEL = 62;

function Task({ children, legend }: { children: ReactNode; legend: readonly WheelOrder[] }) {
  const { t } = useLocale();
  return (
    <>
      {children}
      <span className="rg-legend">
        {legend.map((type) => (
          <span key={type}>
            <OrderMark type={type} />
            {t(COMMANDS[type].name)}
          </span>
        ))}
      </span>
    </>
  );
}

/** The way as a pencil draws it, from the robot to a cross. */
function Way({ round }: { round: RobotRound }) {
  const { map, solution } = round;
  const points = [map.start, ...runProgram(map, solution).steps].map(({ x, y }) => `${x + 0.5},${y + 0.5}`);
  const { x, y } = map.goal;
  return (
    <svg className="rg-paper-way" viewBox={`0 0 ${map.cols} ${map.rows}`} aria-hidden="true">
      <polyline points={points.join(' ')} />
      <path d={`M${x + 0.24} ${y + 0.24}L${x + 0.76} ${y + 0.76}M${x + 0.76} ${y + 0.24}L${x + 0.24} ${y + 0.76}`} />
    </svg>
  );
}

/** The orders are given, and a pencil follows them over the map. */
export function ReadSheet({ rounds, env }: WorksheetProps<RobotConfig, RobotRound>) {
  const { t } = useLocale();
  const { answers } = useWorksheet();
  const isAlone = rounds.length === 1;
  return (
    <ExercisePages items={rounds} perPage={2} instruction={<Task legend={rounds[0]?.control === 'turns' ? rounds[0].commands : []}>{t(S.follow)}</Task>}>
      {(round) => {
        const { map, control, solution } = round;
        const { tile, box } = fit(map, [solution], 0, isAlone);
        let ids = 0;
        return (
          <div className="rg-paper" data-alone={isAlone || undefined} style={{ '--box': `${box}mm`, '--box-gap': `${BOX.gap}mm`, gap: `${ROOM.gap}mm` } as CSSProperties}>
            <MapPicture map={map} look={round} resource={env.resource} turns={control === 'turns'} tile={`${tile}mm`} isSecret>
              {answers && <Way round={round} />}
            </MapPicture>
            <div className="rg-paper-side">
              <Boxes program={fromBlocks(solution, () => `order-${(ids += 1)}`)} filled />
            </div>
          </div>
        );
      }}
    </ExercisePages>
  );
}

/** A map, and a wheel with empty places. */
export function WheelSheet({ rounds, env }: WorksheetProps<RobotConfig, RobotRound>) {
  const { t, n } = useLocale();
  const { answers } = useWorksheet();
  const [first] = rounds;
  const turning = first?.wheel?.turning ?? 'given';
  return (
    <ExercisePages items={rounds} perPage={2} instruction={<Task legend={first?.wheel?.orders ?? []}>{t(FILL[turning])}</Task>}>
      {(round) => {
        const { map, control, wheel } = round;
        const { slots, times } = wheel!;
        const tile = Math.min(24, (ROOM.width - ROOM.gap - PAPER_WHEEL) / map.cols, ROOM.height / map.rows);
        return (
          <div className="rg-paper" style={{ gap: `${ROOM.gap}mm` }}>
            <MapPicture map={map} look={round} resource={env.resource} turns={control === 'turns'} tile={`${tile}mm`} />
            <div className="rg-paper-wheel" style={{ '--side': `${PAPER_WHEEL}mm` } as CSSProperties}>
              {slots.map((order, i) => {
                const angle = (i * 2 * Math.PI) / slots.length;
                return (
                  <span key={i} className="rg-paper-slot" style={{ left: `${50 + 34 * Math.sin(angle)}%`, top: `${50 - 34 * Math.cos(angle)}%` }}>
                    <small>{n(i + 1)}</small>
                    {answers && <OrderMark type={order} />}
                  </span>
                );
              })}
              <span className="rg-paper-hub">{turning === 'until' ? <Drawing svg={FLAG} /> : (turning === 'given' || answers) && n(times!)}</span>
            </div>
          </div>
        );
      }}
    </ExercisePages>
  );
}

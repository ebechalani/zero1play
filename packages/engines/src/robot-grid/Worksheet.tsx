import type { CSSProperties } from 'react';
import { Icon } from '@zero1/art';
import { ExercisePages, useWorksheet, type WorksheetProps } from '@zero1/engine-sdk';
import { defineStrings, useLocale } from '@zero1/i18n';
import { advise } from './advise.ts';
import type { RobotConfig, RobotRound } from './logic.ts';
import { MapPicture } from './MapPicture.tsx';
import { fromBlocks } from './program.ts';
import { ReadSheet, WheelSheet } from './OrderSheets.tsx';
import './robot-grid.css';
import { BOX, Boxes, fit, ROOM } from './sheet.tsx';
import { COMMANDS } from './strings.ts';
import type { Block } from './world.ts';

const S = defineStrings('robot-grid.paper', {
  program: { en: 'Draw the arrows that lead to the goal.', fr: 'Dessine les flèches qui mènent au but.', ar: 'نَرْسُمُ الْأَسْهُمَ الَّتِي تُوصِلُ إِلَى الْهَدَف.' },
  repeat: { en: 'Draw the arrows. A ring repeats what is inside: write how many times.', fr: 'Dessine les flèches. Un anneau répète ce qu’il contient : écris combien de fois.', ar: 'نَرْسُمُ الْأَسْهُم. اَلْحَلْقَةُ تُكَرِّرُ مَا فِي دَاخِلِهَا: نَكْتُبُ كَمْ مَرَّة.' },
  debug: { en: 'Follow the program with your finger. Circle the mistake, then write the program again.', fr: 'Suis le programme avec le doigt. Entoure l’erreur, puis écris le programme corrigé.', ar: 'نَتَتَبَّعُ الْبَرْنَامَجَ بِالْإِصْبَع. نَضَعُ دَائِرَةً حَوْلَ الْخَطَأِ، ثُمَّ نَكْتُبُ الْبَرْنَامَجَ صَحِيحًا.' },
  items: { en: 'Pick up everything on the way.', fr: 'Ramasse tous les objets en chemin.', ar: 'نَجْمَعُ كُلَّ شَيْءٍ فِي الطَّرِيق.' },
  right: { en: 'The right program', fr: 'Le bon programme', ar: 'اَلْبَرْنَامَجُ الصَّحِيح' },
});

/** Boxes that stay empty, so that counting them does not give the answer away. */
const SPARE = 2;

/** Coding with a pencil. Every mode has a sheet of its own. */
export function Worksheet(props: WorksheetProps<RobotConfig, RobotRound>) {
  const { mode } = props.config;
  if (mode === 'loop') return <WheelSheet {...props} />;
  return mode === 'read' || mode === 'read-turns' ? <ReadSheet {...props} /> : <ProgramSheet {...props} />;
}

/** The map, and boxes for the commands. */
function ProgramSheet({ config, rounds, env }: WorksheetProps<RobotConfig, RobotRound>) {
  const { t } = useLocale();
  const { answers } = useWorksheet();
  const isDebug = config.mode === 'debug';
  const isAlone = rounds.length === 1;
  const repeats = rounds.some(({ repeat }) => repeat);
  const [first] = rounds;
  const legend = first && [...first.commands, ...(repeats ? (['repeat'] as const) : [])];
  return (
    <ExercisePages
      items={rounds}
      perPage={2}
      instruction={
        <>
          {t(isDebug ? S.debug : repeats ? S.repeat : S.program)} {rounds.some(({ map }) => map.items.length > 0) && t(S.items)}
          <span className="rg-legend">
            {legend?.map((type) => (
              <span key={type}>
                <Icon name={COMMANDS[type].icon} />
                {t(COMMANDS[type].name)}
              </span>
            ))}
          </span>
        </>
      }
    >
      {(round) => {
        const { map, control, solution, starter } = round;
        const spare = isDebug ? 0 : SPARE;
        const { tile, box } = fit(map, isDebug ? [starter, solution] : [solution], spare, isAlone);
        let ids = 0;
        const beads = (blocks: Block[]) => fromBlocks(blocks, () => `box-${(ids += 1)}`);
        const broken = beads(starter);
        return (
          <div className="rg-paper" data-alone={isAlone || undefined} style={{ '--box': `${box}mm`, '--box-gap': `${BOX.gap}mm`, gap: `${ROOM.gap}mm` } as CSSProperties}>
            <MapPicture map={map} look={round} resource={env.resource} turns={control === 'turns'} tile={`${tile}mm`} />
            <div className="rg-paper-side">
              {isDebug && <Boxes program={broken} filled mistake={answers ? advise(round, broken) : undefined} />}
              {isDebug && <strong>{t(S.right)}</strong>}
              <Boxes program={beads(solution)} filled={answers} spare={spare} />
            </div>
          </div>
        );
      }}
    </ExercisePages>
  );
}

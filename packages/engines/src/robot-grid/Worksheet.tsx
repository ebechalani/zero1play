import { Fragment, type CSSProperties, type ReactNode } from 'react';
import { Icon } from '@zero1/art';
import { ExercisePages, useWorksheet, type WorksheetProps } from '@zero1/engine-sdk';
import { defineStrings, useLocale } from '@zero1/i18n';
import { advise, type Advice } from './advise.ts';
import type { RobotConfig, RobotRound } from './logic.ts';
import { MapPicture } from './MapPicture.tsx';
import { fromBlocks, isRing, type Bead } from './program.ts';
import './robot-grid.css';
import { COMMANDS } from './strings.ts';
import type { Block } from './world.ts';

const S = defineStrings('robot-grid.paper', {
  program: { en: 'Draw the arrows that lead the robot to its goal.', fr: 'Dessine les flèches qui mènent le robot à son but.', ar: 'نَرْسُمُ الْأَسْهُمَ الَّتِي تُوصِلُ الرُّوبُوتَ إِلَى هَدَفِه.' },
  repeat: { en: 'Draw the arrows. A ring repeats what is inside: write how many times.', fr: 'Dessine les flèches. Un anneau répète ce qu’il contient : écris combien de fois.', ar: 'نَرْسُمُ الْأَسْهُم. اَلْحَلْقَةُ تُكَرِّرُ مَا فِي دَاخِلِهَا: نَكْتُبُ كَمْ مَرَّة.' },
  debug: { en: 'Follow the program with your finger. Circle the mistake, then write the program again.', fr: 'Suis le programme avec le doigt. Entoure l’erreur, puis écris le programme corrigé.', ar: 'نَتَتَبَّعُ الْبَرْنَامَجَ بِالْإِصْبَع. نَضَعُ دَائِرَةً حَوْلَ الْخَطَأِ، ثُمَّ نَكْتُبُ الْبَرْنَامَجَ صَحِيحًا.' },
  items: { en: 'Pick up everything on the way.', fr: 'Ramasse tous les objets en chemin.', ar: 'نَجْمَعُ كُلَّ شَيْءٍ فِي الطَّرِيق.' },
  right: { en: 'The right program', fr: 'Le bon programme', ar: 'اَلْبَرْنَامَجُ الصَّحِيح' },
});

/* All lengths are millimetres. */

/** What an exercise can take on a page with two of them, or when it has a page of its own. */
const ROOM = { width: 164, height: 94, alone: 190, gap: 9 } as const;
const TILE = { min: 10, max: 26 } as const;
const BOX = { min: 7.5, max: 15, alone: 20, gap: 1.8 } as const;
/** The words above the second program. */
const HEADING = 13;
/** Boxes that stay empty, so that counting them does not give the answer away. */
const SPARE = 2;

/** How many rows of boxes a program takes, and whether a single box is left for the last one. */
function rowsOf(program: readonly Block[], spare: number, perRow: number): { rows: number; isLonely: boolean } {
  let [rows, used] = [1, 0];
  for (const block of [...program, ...Array.from({ length: spare }, () => null)]) {
    // A ring also needs room for its number, its line and the space around it.
    const width = block?.type === 'repeat' ? block.body.length + 1.9 : 1;
    // One that does not fit into any row breaks, which looks odd. This makes it expensive.
    if (width > perRow) rows += Math.ceil(width / perRow) + 3;
    if (used > 0 && used + width > perRow) [rows, used] = [rows + 1, 0];
    used += width;
  }
  return { rows, isLonely: rows > 1 && used === 1 };
}

/** The map, and the boxes beside or below it, both as big as possible. */
function fit(map: RobotRound['map'], programs: readonly (readonly Block[])[], spare: number, isAlone: boolean): { tile: number; box: number } {
  let best = { tile: TILE.min as number, box: BOX.min as number, score: 0 };
  // The line of a ring lies outside of its boxes.
  const between = BOX.gap * (programs.flat().some(({ type }) => type === 'repeat') ? 3 : 2);
  for (let tile = Math.min(TILE.max, ROOM.width / map.cols, (isAlone ? ROOM.alone : ROOM.height) / map.rows); tile >= TILE.min; tile -= 0.5) {
    const width = isAlone ? ROOM.width : ROOM.width - ROOM.gap - tile * map.cols;
    const height = (isAlone ? ROOM.alone - ROOM.gap - tile * map.rows : ROOM.height) - HEADING * (programs.length - 1);
    for (let box = isAlone ? BOX.alone : BOX.max; box >= BOX.min; box -= 0.5) {
      const perRow = (width + BOX.gap) / (box + BOX.gap);
      const parts = programs.map((program) => rowsOf(program, spare, perRow));
      const rows = parts.reduce((sum, part) => sum + part.rows, 0);
      if (perRow < 2 || rows * (box + between) > height) continue;
      // A program is easier to read in few rows, and a single box in the last one looks forgotten.
      const score = Math.min(tile / 15, box / 12) + (tile / 15 + box / 12) * 0.1 - rows * 0.02 - parts.filter(({ isLonely }) => isLonely).length * 0.05;
      if (score > best.score) best = { tile, box, score };
    }
  }
  return best;
}

/** Coding with a pencil: the map, and boxes for the commands. */
export function Worksheet({ config, rounds, env }: WorksheetProps<RobotConfig, RobotRound>) {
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

interface BoxesProps {
  program: readonly Bead[];
  filled: boolean;
  /** Draws a circle around what is not right, as a teacher would. */
  mistake?: Advice;
  spare?: number;
}

/** One box per command, numbered in the order in which they run. A ring stands around the boxes it repeats. */
function Boxes({ program, filled, mistake, spare = 0 }: BoxesProps) {
  const { n } = useLocale();
  let number = 0;
  const box = (key: string, content: ReactNode, isWrong = false) => (
    <span key={key} className="rg-box">
      <small>{n((number += 1))}</small>
      {content}
      {isWrong && <i className="rg-paper-mark" />}
    </span>
  );
  /** Something is missing between two boxes. */
  const gap = (ring: string | null, index: number) =>
    mistake?.kind === 'next' && mistake.place.ring === ring && mistake.place.index === index ? (
      <span className="rg-paper-gap">
        <i className="rg-paper-mark" />
      </span>
    ) : null;
  const show = (bead: Bead): ReactNode => {
    const isWrong = mistake !== undefined && 'id' in mistake && mistake.id === bead.id;
    if (!isRing(bead)) return box(bead.id, filled && <Icon name={COMMANDS[bead.type].icon} />, isWrong);
    return (
      <span key={bead.id} className="rg-paper-ring">
        <span className="rg-box rg-paper-times">
          {filled && n(bead.times)}
          {isWrong && <i className="rg-paper-mark" />}
        </span>
        ×
        {bead.body.map((inner, i) => (
          <Fragment key={inner.id}>
            {gap(bead.id, i)}
            {show(inner)}
          </Fragment>
        ))}
        {gap(bead.id, bead.body.length)}
      </span>
    );
  };
  return (
    <span className="rg-boxes">
      {program.map((bead, i) => (
        <Fragment key={bead.id}>
          {gap(null, i)}
          {show(bead)}
        </Fragment>
      ))}
      {gap(null, program.length)}
      {Array.from({ length: spare }, (_, i) => box(`spare${i}`, null))}
    </span>
  );
}

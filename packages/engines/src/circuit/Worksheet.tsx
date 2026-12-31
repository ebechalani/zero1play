import type { CSSProperties } from 'react';
import { TickCircle, useWorksheet, WorksheetPage, ExercisePages, type WorksheetProps } from '@zero1/engine-sdk';
import { defineStrings, useLocale } from '@zero1/i18n';
import './circuit.css';
import './parts.css';
import './gates.css';
import './paper.css';
import { DoorDrawing, DoorPaints } from './DoorDrawing.tsx';
import { Paints } from './Paints.tsx';
import { settings, shines } from './gates.ts';
import type { CircuitConfig, CircuitRound, GatesRound, LightRound } from './logic.ts';
import { DOOR, planMachine } from './machine.ts';
import { Dots } from './MachineView.tsx';
import { gapExercise, shinePage, type GapExercise } from './paper.ts';
import { PaperBoard, PaperLamp, PaperPart } from './PaperParts.tsx';
import { GOALS } from './strings.ts';

const S = defineStrings('circuit.paper', {
  shine: { en: 'Which lamps shine? Colour them yellow.', fr: 'Quelles lampes brillent ? Colorie-les en jaune.', ar: 'أَيُّ الْمَصَابِيحِ تُضِيء؟ نُلَوِّنُهَا بِالْأَصْفَر.' },
  choose: { en: 'What closes the circuit? Circle it, then draw it in the gap.', fr: 'Qu’est-ce qui ferme le circuit ? Entoure-le, puis dessine-le à sa place.', ar: 'مَاذَا يُغْلِقُ الدَّائِرَة؟ نُحِيطُهُ بِدَائِرَةٍ ثُمَّ نَرْسُمُهُ فِي مَكَانِه.' },
  draw: { en: 'Draw the missing parts, so that the circuit works.', fr: 'Dessine les pièces qui manquent pour que le circuit fonctionne.', ar: 'نَرْسُمُ الْقِطَعَ النَّاقِصَةَ لِتَعْمَلَ الدَّائِرَة.' },
  many: { en: 'There are several right answers. This is one of them.', fr: 'Il y a plusieurs bonnes réponses. En voici une.', ar: 'هُنَاكَ أَكْثَرُ مِنْ إِجَابَةٍ صَحِيحَة. هٰذِهِ إِحْدَاهَا.' },
  tables: { en: 'When does the lamp shine? Fill in {one} for yes and {zero} for no.', fr: 'Quand la lampe brille-t-elle ? Écris {one} pour oui et {zero} pour non.', ar: 'مَتَى يُضِيءُ الْمِصْبَاح؟ نَكْتُبُ {one} لِنَعَمْ وَ{zero} لِلَا.' },
  door: { en: 'Which door fits the table? Tick it.', fr: 'Quelle porte va avec le tableau ? Coche-la.', ar: 'أَيُّ بَابٍ يُنَاسِبُ الْجَدْوَل؟ نَضَعُ عَلَامَةً عَلَيْه.' },
});

const isLight = (round: CircuitRound): round is LightRound => round.mode === 'light';
const isGates = (round: CircuitRound): round is GatesRound => round.mode === 'gates';

export function Worksheet({ rounds }: WorksheetProps<CircuitConfig, CircuitRound>) {
  return (
    <>
      <Paints />
      <DoorPaints />
      {rounds.some(isLight) ? <LightPages rounds={rounds.filter(isLight)} /> : <GatesPages rounds={rounds.filter(isGates)} />}
    </>
  );
}

/* All lengths are millimetres. */
const PAGE = { width: 174, height: 190 } as const;

/** First look, then draw. */
function LightPages({ rounds }: { rounds: LightRound[] }) {
  const { t, n } = useLocale();
  const { answers } = useWorksheet();
  const shine = shinePage(rounds);
  const gaps = rounds.map(gapExercise).filter((exercise) => exercise !== null);
  const pages = 1 + Math.ceil(gaps.length / 2);
  const lines = Math.ceil(shine.length / 2);
  return (
    <>
      <WorksheetPage instruction={t(S.shine)} page={1} pages={pages}>
        <ol className="ci-paper-grid">
          {shine.map(({ cols, rows, parts, closed, lit }, i) => (
            <li key={i}>
              {shine.length > 1 && <b>{n(i + 1)}</b>}
              <PaperBoard cols={cols} rows={rows} parts={parts} closed={closed} lit={answers ? lit : []} cell={Math.min(21, (PAGE.width / 2 - 14) / (cols + 0.3), (PAGE.height / lines - 6) / (rows + 0.3))} />
            </li>
          ))}
        </ol>
      </WorksheetPage>
      {Array.from({ length: pages - 1 }, (_, page) => {
        const part = gaps.slice(page * 2, page * 2 + 2);
        const isChoice = part.every(({ task }) => task.places?.length === 1);
        return (
          <WorksheetPage key={page} instruction={t(isChoice ? S.choose : S.draw)} page={page + 2} pages={pages}>
            <ol className="ci-paper-rows">
              {part.map((exercise, i) => (
                <li key={i}>
                  <b>{n(shine.length + page * 2 + i + 1)}</b>
                  <Gap exercise={exercise} answers={answers} />
                </li>
              ))}
            </ol>
          </WorksheetPage>
        );
      })}
    </>
  );
}

function Gap({ exercise: { round, task, drawn, parts }, answers }: { exercise: GapExercise; answers: boolean }) {
  const { t } = useLocale();
  const { cols, rows, fixed, solution, places, cases } = task;
  const isChoice = places?.length === 1;
  const goal = round.task in GOALS ? GOALS[round.task as keyof typeof GOALS] : null;
  return (
    <div className="ci-paper-gap">
      {goal && <strong>{t(goal)}</strong>}
      <PaperBoard cols={cols} rows={rows} parts={answers ? solution : fixed} closed={answers ? cases[0].closed : []} gaps={places ?? []} cell={Math.min(25, 104 / (cols + 0.3), 72 / (rows + 0.3))} />
      <span className="ci-paper-parts" dir="ltr" data-many={parts.length > 4 || undefined}>
        {parts.map((part) => (
          <span key={part.id} data-right={(answers && isChoice && drawn.some(({ id }) => id === part.id)) || undefined}>
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <PaperPart part={part} />
            </svg>
          </span>
        ))}
      </span>
      {answers && !places && <small>{t(S.many)}</small>}
    </div>
  );
}

/** Tables with a pencil: what the lamp does, or which door does it. */
function GatesPages({ rounds }: { rounds: GatesRound[] }) {
  const { t, n } = useLocale();
  const { answers } = useWorksheet();
  // With several doors the whole machine is there and the table is what is wanted.
  const isChoice = (round: GatesRound) => round.ask === 'door' && round.nodes.length === 1;
  const choices = rounds.filter(isChoice);
  const tables = rounds.filter((round) => !isChoice(round));
  const show = (rounds: GatesRound[], instruction: string) => (
    <ExercisePages items={rounds} perPage={rounds.some(({ switches }) => switches > 2) ? 2 : 3} instruction={instruction}>
      {(round) => (
        <div className="ci-paper-gates" dir="ltr">
          {isChoice(round) ? (
            round.choices.map((gate) => (
              <span key={gate} className="ci-paper-door">
                <span>
                  <DoorDrawing gate={gate} />
                </span>
                <TickCircle right={gate === round.nodes[0].gate} />
              </span>
            ))
          ) : (
            <PaperMachine round={round} />
          )}
          <Table round={round} isFilled={isChoice(round)} answers={answers} />
        </div>
      )}
    </ExercisePages>
  );
  return (
    <>
      {tables.length > 0 && show(tables, t(S.tables, { one: n(1), zero: n(0) }))}
      {choices.length > 0 && show(choices, t(S.door))}
    </>
  );
}

function PaperMachine({ round: { nodes, switches } }: { round: GatesRound }) {
  const { width, height, ...machine } = planMachine(nodes, switches);
  /** Switches are only dots here, so the machine starts with them. */
  const left = 40;
  const unit = Math.min(0.3, 114 / (width - left), 84 / height);
  const box = ({ x, y }: { x: number; y: number }, w: number, h: number): CSSProperties => ({ left: `${(x - left - w / 2) * unit}mm`, top: `${(y - h / 2) * unit}mm`, width: `${w * unit}mm`, height: `${h * unit}mm` });
  return (
    <span className="ci-paper-machine" style={{ width: `${(width - left) * unit}mm`, height: `${height * unit}mm` }}>
      <svg viewBox={`${left} 0 ${width - left} ${height}`} aria-hidden="true">
        {machine.cables.map(({ points }, i) => (
          <path key={i} d={`M${points.map((point) => point.join(' ')).join('L')}`} fill="none" stroke="#1E2A5A" strokeWidth="6" strokeLinejoin="round" />
        ))}
        {machine.switches.map(({ x, y }, i) => (
          <g key={i} transform={`translate(${x + 20} ${y}) scale(2.1)`}>
            <Dots index={i} x={0} y={0} />
          </g>
        ))}
      </svg>
      {machine.doors.map((spot, i) => (
        <span key={i} style={box(spot, DOOR.width, DOOR.height)}>
          <DoorDrawing gate={nodes[i].gate} />
        </span>
      ))}
      <svg viewBox="0 0 100 100" style={box({ x: machine.lamp.x + 6, y: machine.lamp.y }, 110, 110)} aria-hidden="true">
        <PaperLamp />
      </svg>
    </span>
  );
}

function Table({ round: { nodes, switches }, isFilled, answers }: { round: GatesRound; isFilled: boolean; answers: boolean }) {
  const { n } = useLocale();
  return (
    <table className="ci-paper-table" data-long={switches > 2 || undefined}>
      <thead>
        <tr>
          {Array.from({ length: switches }, (_, i) => (
            <th key={i}>
              <svg viewBox="-14 -14 28 28" aria-hidden="true">
                <Dots index={i} x={0} y={0} />
              </svg>
            </th>
          ))}
          <th>
            <svg viewBox="0 -4 100 100" aria-hidden="true">
              <PaperLamp />
            </svg>
          </th>
        </tr>
      </thead>
      <tbody>
        {settings(switches).map((setting) => (
          <tr key={setting.join()}>
            {setting.map((isOn, i) => (
              <td key={i}>{n(isOn ? 1 : 0)}</td>
            ))}
            <td data-answer={(answers && !isFilled) || undefined}>{(isFilled || answers) && n(shines(nodes, setting) ? 1 : 0)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

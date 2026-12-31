// The goal as pictures: when the switches are like this, the lamps are like that. Nobody has to read.
import type { CSSProperties } from 'react';
import { Icon } from '@zero1/art';
import { FitText, usePress, type StageProps } from '@zero1/engine-sdk';
import { useLocale, type Phrase } from '@zero1/i18n';
import { Cables } from './Cables.tsx';
import { Body, Finger, Mark } from './Drawings.tsx';
import { GOAL, goalText, type Plan } from './layout.ts';
import { isSwitch, type Part } from './parts.ts';
import { S } from './strings.ts';
import type { Case, Task, Want } from './tasks.ts';

/** How brightly a lamp shines in the picture. */
const POWER: Record<Want, number> = { off: 0, on: 1, bright: 1, dim: 0.22 };

/** What the pictures show from left to right: the switches of the task, then what they do. */
export function thingsOf({ solution, cases }: Pick<Task, 'solution' | 'cases'>): { switches: Part[]; results: Part[] } {
  const switches = solution.filter(({ kind, id }) => isSwitch(kind) && cases.some(({ closed }) => closed.includes(id)));
  const ids = new Set(cases.flatMap(({ wants, out }) => [...Object.keys(wants), ...out]));
  const byName = (a: Part, b: Part) => (a.mark ?? 0) - (b.mark ?? 0) || (a.id < b.id ? 1 : -1);
  return { switches: switches.sort(byName), results: solution.filter(({ id }) => ids.has(id)).sort(byName) };
}

interface GoalCardProps {
  task: Task;
  text: Phrase;
  box: NonNullable<Plan['goal']>;
  /** Which pictures are true for the board as it is. */
  done: readonly boolean[];
  /** The picture that is being shown on the board. */
  current: number | null;
  api: StageProps['api'];
}

export function GoalCard({ task, text, box, done, current, api }: GoalCardProps) {
  const { t, spoken, dir } = useLocale();
  const { switches, results } = thingsOf(task);
  return (
    <button
      type="button"
      className="ci-goal"
      aria-label={`${t(S.goal)}: ${t(text)}`}
      style={{ left: box.x, top: box.y, width: box.width, height: box.height, '--i': `${box.icon}px`, '--pad': `${box.icon * GOAL.pad}px`, '--line': `${box.icon * GOAL.height}px`, '--text': `${goalText(box.icon)}px` } as CSSProperties}
      {...usePress(() => void api.say(spoken(text)))}
    >
      {/* The table is never mirrored, but a sentence keeps its direction. */}
      <FitText className="ci-goal-text" dir={dir}>{t(text)}</FitText>
      <span className="ci-cases" data-stacked={box.stacked || undefined}>
        {task.cases.map((each, i) => (
          <CasePicture key={i} each={each} switches={switches} results={results} isDone={done[i]} isCurrent={current === i} />
        ))}
      </span>
    </button>
  );
}

function CasePicture({ each, switches, results, isDone, isCurrent }: { each: Case; switches: Part[]; results: Part[]; isDone: boolean; isCurrent: boolean }) {
  return (
    <span className="ci-case" data-done={isDone || undefined} data-current={isCurrent || undefined}>
      {switches.map((part) => (
        <Thing key={part.id} part={part} isClosed={each.closed.includes(part.id)} />
      ))}
      {switches.length > 0 && <Icon name="arrow-right" className="ci-then" />}
      {results.map((part) => {
        const isOut = each.out.includes(part.id);
        const want = each.wants[part.id] ?? 'off';
        return <Thing key={part.id} part={part} isOut={isOut} power={isOut ? 0 : POWER[want]} halo={isOut ? 0 : { off: 0, on: 0.8, bright: 1, dim: 0.3 }[want]} />;
      })}
      <span className="ci-tick">{isDone && <Icon name="check" />}</span>
    </span>
  );
}

const Thing = ({ part, isClosed, isOut, power, halo = 0 }: { part: Part; isClosed?: boolean; isOut?: boolean; power?: number; halo?: number }) => (
  <span className="ci-thing" data-out={isOut || undefined}>
    {halo > 0 && <i className="ci-halo" data-cherry={part.kind === 'led' || undefined} style={{ opacity: halo, transform: `scale(${0.35 + 0.35 * halo})` }} />}
    <svg viewBox="0 0 100 100" aria-hidden="true">
      {isSwitch(part.kind) && <Cables part={{ kind: part.kind, rot: 0 }} tone="blue" />}
      <Body kind={part.kind} rot={0} power={power} isClosed={isClosed} />
      {part.kind === 'push' && isClosed && <Finger />}
      {part.mark !== undefined && <Mark mark={part.mark} />}
    </svg>
  </span>
);

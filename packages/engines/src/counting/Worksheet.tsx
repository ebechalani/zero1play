import { useRef } from 'react';
import type { Resource } from '@zero1/core';
import { AnswerBox, ExercisePages, Picture, useStageSize, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { arrange, type Box, type Layout } from './arrange.ts';
import './counting.css';
import type { CountingConfig, CountingRound } from './logic.ts';
import { PAPER } from './strings.ts';
import { Dots, MOST_DOTS, placeAt } from './things.tsx';

const mm = (value: number) => (value / 25.4) * 96;

/** Count with a pencil: write the number, or circle as many as wanted. */
export function Worksheet({ config: { mode }, rounds, env, answers }: WorksheetProps<CountingConfig, CountingRound>) {
  const { t, n } = useLocale();
  const most = Math.max(0, ...rounds.map(({ supply }) => supply));
  const hasSum = mode === 'add' || mode === 'subtract';
  const isBig = most > (mode === 'add' ? 14 : 20);
  return (
    <ExercisePages items={rounds} perPage={isBig ? 3 : most > 10 || hasSum ? 4 : 5} instruction={t(PAPER[mode])}>
      {({ resourceId, layout, parts, answer, supply, seed }) => {
        const things = { resource: env.resource(resourceId), seed };
        if (hasSum) {
          const [first, second] = parts;
          return (
            <span className="count-paper">
              {mode === 'add' ? <Things {...things} groups={parts} /> : <Things {...things} groups={[first]} markOf={(i) => (i >= answer ? 'cross' : null)} />}
              <span className="count-paper-sum" dir="ltr">
                {n(first)} <span>{mode === 'add' ? '+' : '−'}</span> {n(second)} <span>=</span>
                <AnswerBox size={17}>{n(answer)}</AnswerBox>
              </span>
            </span>
          );
        }
        if (mode === 'collect') {
          return (
            <>
              <span className="count-paper-goal">
                {n(answer)}
                {env.difficulty === 1 && answer <= MOST_DOTS && <Dots count={answer} />}
              </span>
              <Things {...things} groups={[supply]} air={0.1} markOf={(i) => (answers && i < answer ? 'circle' : null)} />
            </>
          );
        }
        return (
          <>
            <Things {...things} groups={[answer]} layout={layout} />
            <AnswerBox size={27}>{n(answer)}</AnswerBox>
          </>
        );
      }}
    </ExercisePages>
  );
}

interface ThingsProps {
  resource: Resource | undefined;
  /** How many there are. Two groups get a frame each, and a plus between them. */
  groups: readonly number[];
  layout?: Layout;
  seed: number;
  /** Room around every picture, for a pencil. In sizes of a thing. */
  air?: number;
  markOf?(index: number): 'cross' | 'circle' | null;
}

/** Shares of the paper to try for the first of two groups. Equal frames look best. */
const SHARES = [0.5, 0.46, 0.54, 0.42, 0.58, 0.38, 0.62, 0.34, 0.66, 0.3, 0.7, 0.26, 0.74];

const CROSS = 'M12 12 88 88M88 12 12 88';

/** Pictures as big as the paper allows, and all of the same size. */
function Things({ resource, groups, layout = 'rows', seed, air = 0.03, markOf }: ThingsProps) {
  const { dir } = useLocale();
  const paper = useRef<HTMLSpanElement>(null);
  const { width, height } = useStageSize(paper);
  // Without a frame, nothing at all would look like a mistake of the printer.
  const isFramed = groups.length > 1 || groups[0] === 0;
  const between = groups.length > 1 ? mm(15) : 0;
  const edge = isFramed ? mm(2.5) : 0;
  const ways = (groups.length > 1 ? SHARES : [1]).map((share) => {
    const first = (width - between) * share;
    const boxes: Box[] = [{ x: 0, y: 0, width: first, height }, { x: first + between, y: 0, width: width - between - first, height }].slice(0, groups.length);
    const arrangements = boxes.map((box, i) => arrange({ count: groups[i], room: { width: box.width - 2 * edge, height: height - 2 * edge }, layout, seed: seed + i, max: mm(25), dir, isPaper: true }));
    return { boxes, arrangements, size: Math.min(...arrangements.map((each) => each.size)) };
  });
  const { boxes, arrangements, size } = ways.reduce((best, way) => (way.size > best.size * 1.03 ? way : best));
  return (
    <span ref={paper} className="count-paper-things">
      {width > 0 &&
        boxes.map((box, group) => (
          <span key={group} className={isFramed ? 'count-paper-frame' : undefined} style={placeAt(box)}>
            {arrangements[group].fields.map((field, i) => (
              <i key={i} className="count-paper-die" style={{ ...placeAt(field), borderRadius: field.width * 0.2 }} />
            ))}
            {arrangements[group].spots.map((spot, i) => {
              const mark = markOf?.(i);
              return (
                <span key={i} className="count-paper-thing" style={{ ...placeAt({ x: edge + spot.x - size / 2, y: edge + spot.y - size / 2, width: size, height: size }), padding: size * air }}>
                  <Picture resource={resource} still alt="" className="count-picture" style={{ rotate: `${spot.tilt}deg` }} />
                  {mark === 'circle' && (
                    <svg className="count-paper-mark" viewBox="0 0 100 100" strokeWidth="4" aria-hidden>
                      <circle cx="50" cy="50" r="47" />
                    </svg>
                  )}
                  {/* The white edge keeps the cross clear on a dark picture, also without colours. */}
                  {mark === 'cross' && (
                    <svg className="count-paper-mark" viewBox="0 0 100 100" strokeWidth="6" aria-hidden>
                      <path d={CROSS} stroke="var(--color-white)" strokeWidth="10" />
                      <path d={CROSS} />
                    </svg>
                  )}
                </span>
              );
            })}
          </span>
        ))}
      {groups.length > 1 && width > 0 && <b style={placeAt({ x: boxes[0].width, y: 0, width: between, height })}>+</b>}
    </span>
  );
}

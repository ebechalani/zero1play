import { type CSSProperties } from 'react';
import { mix } from '@zero1/art';
import { CutCards, CutLine, FitText, PictureBox, WorksheetPage, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { rampFor } from './art.ts';
import type { SortingConfig, SortingRound } from './logic.ts';
import { fieldOf, PARTS, planPaper, type Paper } from './paper.ts';
import './sorting.css';
import { PAPER } from './strings.ts';

/** Below this size a card has no room for a word. */
const ROOM_FOR_NAME = 21;

/** Cut out the pictures and glue them into the baskets. Every round has a page of its own. */
export function Worksheet({ rounds, env: { resource }, answers }: WorksheetProps<SortingConfig, SortingRound>) {
  const { t } = useLocale();
  return rounds.map(({ question, baskets, pieces }, page) => {
    const members = baskets.map(({ id }) => pieces.filter(({ basketId }) => basketId === id));
    const paper = planPaper(baskets.length, Math.max(...members.map(({ length }) => length)), pieces.length);
    const field = fieldOf(paper);
    const card = (resourceId: string) => <PictureBox key={resourceId} resource={resource(resourceId)} showName={paper.card >= ROOM_FOR_NAME} plain />;
    const style = {
      gridTemplateColumns: `repeat(${paper.cols}, ${paper.width}mm)`,
      '--basket-w': `${paper.width}mm`, '--basket-h': `${paper.height}mm`, '--card': `${paper.card}mm`, '--tag': `${PARTS.tag}mm`,
    } as CSSProperties;
    return (
      <WorksheetPage key={page} instruction={`${t(question)} ${t(PAPER.cut)}`} page={page + 1} pages={rounds.length}>
        <div className="sort-paper" style={style}>
          {baskets.map(({ id, label, color, iconId }, i) => (
            <section key={id}>
              <Outline {...paper} color={mix(rampFor(color, i).light, '#FFFFFF', 0.45)} />
              {(iconId || t(label)) && (
                <h2 data-plain={!iconId || undefined}>
                  {iconId && <PictureBox resource={resource(iconId)} plain />}
                  {t(label) && (
                    <span>
                      <i aria-hidden>{t(label)}</i>
                      <FitText>{t(label)}</FitText>
                    </span>
                  )}
                </h2>
              )}
              <div className="sort-paper-field" style={{ width: `${field.width}mm`, height: `${field.height}mm` }}>
                {answers && members[i]!.map(({ resourceId }) => card(resourceId))}
              </div>
            </section>
          ))}
        </div>
        <CutLine />
        <CutCards max={paper.card} className={answers ? 'sort-paper-used' : undefined}>
          {pieces.map(({ resourceId }) => card(resourceId))}
        </CutCards>
      </WorksheetPage>
    );
  });
}

/** The same basket as in the game, drawn with a few lines so that there is room to glue. `color` is light enough to be nothing but a grey on most school printers. */
function Outline({ width, height, color }: Pick<Paper, 'width' | 'height'> & { color: string }) {
  const { tag, rim, ear, lean } = PARTS;
  const [left, right] = [ear, width - ear];
  /** The rim goes through the middle of the tag. */
  const top = (tag - rim) / 2;
  const [waist, foot] = [top + rim * 0.6, height - 0.6];
  const [from, to] = [left + lean, right - lean];
  const wall = [
    `M${left + 1.2} ${waist}`,
    `C${left + 1.4} ${height * 0.55} ${from} ${foot - 8} ${from} ${foot - 7}`,
    `Q${from + 0.6} ${foot} ${from + 8} ${foot}H${to - 8}Q${to - 0.6} ${foot} ${to} ${foot - 7}`,
    `C${to} ${foot - 8} ${right - 1.4} ${height * 0.55} ${right - 1.2} ${waist}Z`,
  ].join('');
  const handle = (x: number, side: -1 | 1) => {
    const out = x + side * ear * 0.95;
    return `M${x} ${top + rim * 0.4}C${out} ${top + rim * 0.3} ${out} ${top + rim * 2.6} ${x - side * 0.6} ${top + rim * 2.3}`;
  };
  return (
    <svg viewBox={`0 0 ${width} ${height}`} aria-hidden>
      {([[left, -1], [right, 1]] as const).map(([x, side]) => (
        <g key={side} strokeLinecap="round">
          <path d={handle(x, side)} strokeWidth={3.4} />
          <path d={handle(x, side)} strokeWidth={2} style={{ stroke: color }} />
        </g>
      ))}
      <path d={wall} fill="#fff" />
      {/* A row of what it is woven from. */}
      <path d={`M${from + 6} ${foot - 4}H${to - 6}`} className="sort-paper-woven" />
      <rect x={left - 1.5} y={top} width={right - left + 3} height={rim} rx={rim / 2} style={{ fill: color }} />
    </svg>
  );
}

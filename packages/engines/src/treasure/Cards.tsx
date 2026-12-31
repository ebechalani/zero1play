import type { CSSProperties } from 'react';
import { Drawing, Icon, type IconName } from '@zero1/art';
import { FitText, usePress } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { CROSS, PICTURES } from './drawings.ts';
import type { Find, MapRound } from './plan.ts';
import { ROSE, S } from './strings.ts';
import type { useWords } from './useWords.ts';
import { DIRECTIONS, legEnds, same, type Direction } from './ways.ts';

export const ARROWS: Record<Direction, IconName> = { north: 'arrow-up', east: 'arrow-right', south: 'arrow-down', west: 'arrow-left' };

/** The four directions, as they lie on every map of the world. */
export function Rose() {
  const { t } = useLocale();
  return (
    <span className="trs-rose" dir="ltr" aria-hidden="true">
      <svg viewBox="0 0 100 100">
        <circle cx="50" cy="52" r="46" fill="#C98A4B" />
        <circle cx="50" cy="50" r="46" fill="#FFF3DC" />
        <circle cx="50" cy="50" r="24" fill="#FFE08A" opacity=".55" />
        {[0, 90, 180, 270].map((turn) => (
          <g key={turn} transform={`rotate(${turn} 50 50)`}>
            <path d="M50 19L57.5 50H50Z" fill={turn === 0 ? '#E0455A' : '#1B46B8'} />
            <path d="M50 19L42.5 50H50Z" fill={turn === 0 ? '#FF7A7A' : '#5B8DF5'} />
          </g>
        ))}
        <circle cx="50" cy="50" r="5" fill="#FFF" />
      </svg>
      {DIRECTIONS.map((to) => <b key={to} data-to={to}>{t(ROSE[to])}</b>)}
    </span>
  );
}

interface CardsProps {
  round: MapRound;
  find: Find;
  words: ReturnType<typeof useWords>;
  /** Steps of the way that are done. */
  walked: number;
  /** Words get arrows: the first hint. */
  hasArrows: boolean;
  isOver: boolean;
  /** Arrows to count, one for every step, instead of a number. */
  isLittle: boolean;
  onListen(): void;
}

/** Where to go: two signs, a letter and a number, or a card for every part of a way. Whoever touches it hears it again. */
export function Cards({ round: { guide, landmarks, signs, rows }, find: { at, from, legs }, words, walked, hasArrows, isOver, isLittle, onListen }: CardsProps) {
  const { t, n } = useLocale();
  const press = usePress<HTMLButtonElement>(onListen);
  const ends = legEnds(legs);
  const current = isOver ? -1 : ends.findIndex((end) => end > walked);
  const start = guide === 'compass' ? landmarks.find((landmark) => from && same(landmark.at, from)) : undefined;
  return (
    <button type="button" className="trs-order" data-guide={guide} aria-label={`${words.order({ at, from, legs, item: null })} ${t(S.again)}`} dir={guide === 'symbols' ? 'ltr' : undefined} {...press}>
      {guide === 'symbols' && (
        // A little map: the row comes from the left and the column from below, as at the edges of the big one.
        <span className="trs-meet">
          <span className="trs-sign"><Drawing svg={PICTURES[signs.rows[at.y]]} /></span>
          <i data-row />
          <i data-column />
          <Drawing svg={CROSS} className="trs-spot" />
          <span className="trs-sign"><Drawing svg={PICTURES[signs.cols[at.x]]} /></span>
        </span>
      )}
      {guide === 'letters' && (
        <span className="trs-code">
          <b>{words.columnSign(at.x)}</b>
          <b>{n(rows - at.y)}</b>
        </span>
      )}
      {legs.length > 0 && (
        <span className="trs-legs" data-count={legs.length + (start ? 1 : 0)}>
          {start && <span className="trs-card trs-card-start" data-landmark={start.id}><Drawing svg={PICTURES[start.id]} /></span>}
          {legs.map(({ to, count }, i) => (
            <span key={i} className="trs-card" data-to={to} data-now={i === current || undefined} data-done={(!isOver && ends[i] <= walked) || undefined}>
              {isLittle ? (
                <span className="trs-arrows" style={{ '--n': count } as CSSProperties}>{Array.from({ length: count }, (_, k) => <Icon key={k} name={ARROWS[to]} />)}</span>
              ) : (
                <>
                  <span className="trs-number">
                    <b>{n(count)}</b>
                    {(guide === 'arrows' || hasArrows) && <Icon name={ARROWS[to]} />}
                  </span>
                  {guide !== 'arrows' && <FitText>{words.directionWord(to)}</FitText>}
                </>
              )}
            </span>
          ))}
        </span>
      )}
    </button>
  );
}

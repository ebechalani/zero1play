// The way through the visit: a footprint for each thing, and at its end the button to the questions.
import { useLocale } from '@zero1/i18n';
import { RoundButton } from '@zero1/ui';
import { S } from './strings.ts';

/** A paw with four toes, always a little to one side of the way. */
const Foot = ({ isDone, turn, side }: { isDone: boolean; turn: number; side: number }) => (
  <svg viewBox="0 0 48 48" data-done={isDone || undefined} aria-hidden="true">
    <g className="di-print">
      <g transform={`translate(0 ${side * 6}) rotate(${turn} 24 24) translate(4 4) scale(0.84)`}>
        <path d="M24 23c7 0 12 6 12 11.5S31 42 24 42 12 40 12 34.5 17 23 24 23Z" />
        <ellipse cx="9.5" cy="21.5" rx="4.2" ry="5.2" transform="rotate(-28 9.5 21.5)" />
        <ellipse cx="18.5" cy="13" rx="4.5" ry="5.8" transform="rotate(-8 18.5 13)" />
        <ellipse cx="29.5" cy="13" rx="4.5" ry="5.8" transform="rotate(8 29.5 13)" />
        <ellipse cx="38.5" cy="21.5" rx="4.2" ry="5.2" transform="rotate(28 38.5 21.5)" />
      </g>
    </g>
  </svg>
);

export interface TrailProps {
  things: readonly string[];
  visited: ReadonlySet<string>;
  isWhole: boolean;
  /** Somebody asked for help, so the way on glows. */
  isHelped?: boolean;
  /** In the book, the arrows turn the pages. */
  pages?: { onBack(): void; isFirst: boolean; isLast: boolean };
  onNext(): void;
}

export function Trail({ things, visited, isWhole, isHelped, pages, onNext }: TrailProps) {
  const { t, n, dir } = useLocale();
  const done = things.filter((id) => visited.has(id)).length;
  const goesOn = isWhole && (!pages || pages.isLast);
  return (
    <div className="di-trail" data-whole={goesOn || undefined} data-helped={isHelped || undefined}>
      {pages && <RoundButton icon="back" color="white" size="lg" sound={null} label={t(S.previous)} className="di-turn" aria-disabled={pages.isFirst || undefined} onClick={pages.onBack} />}
      <span className="di-prints" role="img" aria-label={t(S.trail, { n: n(done), count: n(things.length) })}>
        {things.map((id, i) => (
          <Foot key={id} isDone={visited.has(id)} turn={(dir === 'rtl' ? -90 : 90) + (i % 2 ? 8 : -8)} side={i % 2 ? 1 : -1} />
        ))}
      </span>
      <RoundButton
        icon={goesOn ? 'finish' : 'forward'}
        color={goesOn ? 'leaf' : pages ? 'yellow' : 'white'}
        size="lg"
        sound={null}
        label={t(goesOn ? S.goOn : pages ? S.next : S.goOn)}
        className="di-go"
        aria-disabled={(!pages && !isWhole) || undefined}
        onClick={onNext}
      />
    </div>
  );
}

// The way through the visit: a footprint for each thing, and at its end the button to the questions.
import { useLocale } from '@zero1/i18n';
import { RoundButton } from '@zero1/ui';
import { S } from './strings.ts';

const Foot = ({ isDone, turn }: { isDone: boolean; turn: number }) => (
  <svg viewBox="0 0 40 48" data-done={isDone || undefined} style={{ rotate: `${turn}deg` }} aria-hidden="true">
    <g className="di-print">
      <path d="M20 17c8 0 12 6 11 14-1 9-5 14-11 14S10 40 9 31c-1-8 3-14 11-14Z" />
      <circle cx="9" cy="14" r="4.2" />
      <circle cx="17" cy="8" r="4.8" />
      <circle cx="26" cy="8.5" r="4.4" />
      <circle cx="33" cy="15" r="3.8" />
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
          <Foot key={id} isDone={visited.has(id)} turn={(dir === 'rtl' ? -90 : 90) + (i % 2 ? 10 : -10)} />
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

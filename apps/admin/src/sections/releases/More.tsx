import { useRef } from 'react';
import { flushSync } from 'react-dom';
import { useLocale } from '@zero1/i18n';
import { Button } from '@zero1/ui';
import { R, RP } from './strings.ts';

interface MoreProps {
  /** How many there are, and how many of them the list shows now. */
  of: number;
  shown: number;
  first: number;
  /** A thousand pictures at once would stop the page. */
  step: number;
  onShow(count: number): void;
}

/** The end of a list that begins short. */
export function More({ of, shown, first, step, onShow }: MoreProps) {
  const { t, tn } = useLocale();
  const end = useRef<HTMLDivElement>(null);
  if (of <= first) return null;
  const rest = of - shown;

  const showLess = () => {
    flushSync(() => onShow(first));
    // Much has gone away above: whoever was here stays at the end of the list.
    end.current?.scrollIntoView({ block: 'nearest' });
    end.current?.querySelector('button')?.focus({ preventScroll: true });
  };
  const less = (key: string) => (
    <Button key={key} size="sm" variant="quiet" icon="chevron-up" onClick={showLess}>
      {t(R.showLess)}
    </Button>
  );
  return (
    <div className="more" ref={end}>
      {rest > 0 ? (
        <Button key="first" size="sm" variant="quiet" icon="chevron-down" onClick={() => onShow(shown + step)}>
          {tn(RP.showAll, Math.min(step, rest))}
        </Button>
      ) : (
        // The same button as before, so that the focus stays where it is.
        less('first')
      )}
      {rest > 0 && shown > first && less('second')}
    </div>
  );
}

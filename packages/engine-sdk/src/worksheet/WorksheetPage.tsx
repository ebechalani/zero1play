import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Mascot } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { cx } from '@zero1/ui';
import { S } from '../strings.ts';
import { useWorksheet } from './context.tsx';
import './worksheet.css';

export interface WorksheetPageProps {
  /** What to do with a pencil or scissors. Without it the page repeats the instruction of the game, which often speaks of dragging. */
  instruction?: ReactNode;
  /** Number of this page and of all pages. A single page needs neither. */
  page?: number;
  pages?: number;
  className?: string;
  children: ReactNode;
}

/** Width of A4 in CSS pixels. */
const A4 = (210 / 25.4) * 96;

/**
 * One sheet of A4 paper, upright, with the title, room for a name and a date, and a
 * page number. Everything inside may be measured in millimetres. On a screen the
 * sheet shrinks to the width around it, and printed it has its real size.
 */
export function WorksheetPage({ instruction, page = 1, pages = 1, className, children }: WorksheetPageProps) {
  const { t, n, lang, dir } = useLocale();
  const { title, instruction: usual, answers } = useWorksheet();
  const frame = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  useLayoutEffect(() => {
    const measure = () => setZoom(Math.min(1, frame.current!.clientWidth / A4));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame.current!);
    return () => observer.disconnect();
  }, []);

  const todo = instruction ?? usual;
  return (
    <div ref={frame} className="z1-paper-frame">
      <article className={cx('z1-paper', className)} lang={lang} style={{ zoom }}>
        <header className="z1-paper-head">
          <p className="z1-paper-lines">
            <span data-long>{t(S.name)}</span>
            <span>{t(S.date)}</span>
          </p>
          {/* Points at the title, from whichever side the reader starts. */}
          <Mascot who="zero" expression="explaining" flip={dir === 'rtl'} still className="z1-paper-friend" />
          <h1>
            {title}
            {answers && <small>{t(S.answers)}</small>}
          </h1>
          {todo && <p className="z1-paper-todo">{todo}</p>}
        </header>
        <div className="z1-paper-body">{children}</div>
        <footer className="z1-paper-foot">
          <span>Zero1 Play</span>
          {pages > 1 && <span>{t(S.page, { n: n(page), count: n(pages) })}</span>}
        </footer>
      </article>
    </div>
  );
}

export interface ExercisePagesProps<T> extends Pick<WorksheetPageProps, 'instruction'> {
  /** Usually the rounds of the game. */
  items: readonly T[];
  /** How many share a page at most. Each of them gets the same height. */
  perPage: number;
  /** What there is to do. Lies in a row beside the number of the exercise. */
  children(item: T, index: number): ReactNode;
}

/** Numbered exercises on as many pages as they need. */
export function ExercisePages<T>({ items, perPage, instruction, children }: ExercisePagesProps<T>) {
  const { n } = useLocale();
  const pages = Math.ceil(items.length / perPage);
  // Seven exercises are better off as four and three than as five and two.
  const share = Math.max(Math.ceil(items.length / pages), Math.ceil(perPage / 2));
  return Array.from({ length: pages }, (_, page) => (
    <WorksheetPage key={page} instruction={instruction} page={page + 1} pages={pages}>
      <ol className="z1-exercises" style={{ '--per-page': share } as CSSProperties}>
        {items.slice(page * share, (page + 1) * share).map((item, i) => {
          const index = page * share + i;
          return (
            <li key={index} className="z1-exercise">
              {items.length > 1 && <b>{n(index + 1)}</b>}
              {children(item, index)}
            </li>
          );
        })}
      </ol>
    </WorksheetPage>
  ));
}

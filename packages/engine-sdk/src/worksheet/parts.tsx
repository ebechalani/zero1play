// What a worksheet is made of. All sizes are millimetres on paper. Everything that is
// a solution shows itself only on the teacher's copy, so nobody has to ask for it.
import { Children, useRef, type CSSProperties, type ReactNode } from 'react';
import type { Resource } from '@zero1/core';
import { Icon } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { cx } from '@zero1/ui';
import { ConnectorLayer } from '../connect/ConnectorLayer.tsx';
import { fitGrid } from '../layout/fitGrid.ts';
import { Picture } from '../library/Picture.tsx';
import { FitText } from '../shared/FitText.tsx';
import { useStageSize } from '../shared/useStageSize.ts';
import { useWorksheet } from './context.tsx';
import './worksheet.css';

interface PartProps {
  className?: string;
  style?: CSSProperties;
}

export interface PictureBoxProps extends PartProps {
  resource: Resource | undefined;
  silhouette?: boolean;
  /** Writes the name below the picture. */
  showName?: boolean;
  /** Millimetres. Without it the box fills its cell in a `FitPieces` or `CutCards`. */
  size?: number;
  /** Without a frame, for cards to cut out and for groups of things to count. */
  plain?: boolean;
}

/** A picture in a thin frame. */
export function PictureBox({ resource, silhouette, showName = false, size, plain = false, className, style }: PictureBoxProps) {
  const { t } = useLocale();
  const name = t(resource?.name);
  const needsTwoLines = name.includes(' ') && name.replace(/\p{M}/gu, '').length > ONE_LINE;
  return (
    <span className={cx('z1-print-box', className)} data-plain={plain || undefined} style={{ ...sized(size), ...style }}>
      <Picture resource={resource} silhouette={silhouette} still alt={showName ? '' : undefined} />
      {showName && <FitText data-lines={needsTwoLines ? 2 : undefined}>{name}</FitText>}
    </span>
  );
}
/** Letters that stand beside each other below a picture without getting smaller. */
const ONE_LINE = 12;

const sized = (size: number | undefined) => (size === undefined ? undefined : ({ '--piece-w': `${size}mm`, '--piece-h': `${size}mm` }) as CSSProperties);

export interface AnswerBoxProps extends PartProps {
  /** Millimetres. Without it the box fills its cell in a `FitPieces`. */
  size?: number;
  /** For gluing something in, instead of writing. */
  glue?: boolean;
  /** The solution: a number, a short word, a picture. */
  children?: ReactNode;
}

/** An empty box to write, draw or glue something into. */
export function AnswerBox({ size, glue = false, children, className, style }: AnswerBoxProps) {
  const { answers } = useWorksheet();
  return (
    <span className={cx('z1-print-box z1-print-answer', className)} data-glue={glue || undefined} style={{ ...sized(size), ...style }}>
      {answers && children}
    </span>
  );
}

export interface WritingLineProps extends PartProps {
  /** The solution. */
  children?: ReactNode;
  /** Prints the solution in grey for everybody, to be traced with a pencil. */
  trace?: boolean;
  /** Millimetres. */
  height?: number;
  /** Millimetres. The line takes all the room it can get when this is missing. */
  width?: number;
}

/** A line with guides for tall and small letters, as in a school book. */
export function WritingLine({ children, trace = false, height = 14, width, className, style }: WritingLineProps) {
  const { answers } = useWorksheet();
  return (
    <span className={cx('z1-print-line', className)} data-trace={(trace && !answers) || undefined} style={{ '--line': `${height}mm`, ...(width !== undefined && { flex: 'none', width: `${width}mm` }), ...style } as CSSProperties}>
      <i />
      {(answers || trace) && <span>{children}</span>}
    </span>
  );
}

/** A circle to tick, for choices. Put it below or beside what can be chosen. */
export function TickCircle({ right = false, className, style }: PartProps & { right?: boolean }) {
  const { answers } = useWorksheet();
  return (
    <span className={cx('z1-print-tick', className)} style={style}>
      {answers && right && <Icon name="check" />}
    </span>
  );
}

export interface JoinColumnsProps extends PartProps {
  /** Two columns of things, usually a `PictureBox` or a word. */
  start: readonly { id: string; children: ReactNode }[];
  end: readonly { id: string; children: ReactNode }[];
  /** The solution, as pairs of ids. */
  links: readonly { from: string; to: string }[];
}

/** Two columns with dots, to be joined with a pencil. */
export function JoinColumns({ start, end, links, className, style }: JoinColumnsProps) {
  const { answers } = useWorksheet();
  return (
    <div className={cx('z1-print-join', className)} style={style}>
      {[start, end].map((column, i) => (
        <div key={i}>
          {column.map(({ id, children }) => (
            <span key={id} data-anchor={id}>
              {children}
              <i data-socket />
            </span>
          ))}
        </div>
      ))}
      {answers && <ConnectorLayer look="pencil" links={links} />}
    </div>
  );
}

const Scissors = () => (
  <svg viewBox="0 0 24 24" className="z1-print-scissors" aria-hidden>
    <path d="M7.4 7.8 21 17.5M7.4 16.2 21 6.5" />
    <circle cx="5" cy="6.2" r="2.9" />
    <circle cx="5" cy="17.8" r="2.9" />
  </svg>
);

/** Here the page is cut in two, for example into a picture and the parts that belong into it. */
export const CutLine = ({ className, style }: PartProps) => (
  <div className={cx('z1-print-cut', className)} style={style} role="separator">
    <Scissors />
  </div>
);

export interface CutCardsProps extends PartProps {
  /** One card each. */
  children: ReactNode;
  /** Width of a card divided by its height. */
  aspect?: number;
  /** The widest card in millimetres. */
  max?: number;
  cols?: number;
}

/** Cards to cut out, as big as the room allows. Neighbours share a line, so there is less to cut. */
export function CutCards({ children, aspect = 1, max = 60, cols, className, style }: CutCardsProps) {
  const room = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(room);
  const cards = Children.toArray(children);
  // The scissors and the outer lines need a little room of their own.
  const grid = fitGrid({ count: cards.length, width: width - 24, height: height - 24, aspect, cols, max: (max / 25.4) * 96 });
  return (
    <div ref={room} className={cx('z1-print-cards', className)} style={style}>
      {grid.width > 0 && (
        <div style={{ '--piece-w': `${grid.width}px`, '--piece-h': `${grid.height}px`, gridTemplateColumns: `repeat(${grid.cols}, ${grid.width}px)` } as CSSProperties}>
          <Scissors />
          {cards.map((card, i) => (
            <span key={i}>{card}</span>
          ))}
        </div>
      )}
    </div>
  );
}

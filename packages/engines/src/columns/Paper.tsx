import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { usePress } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Digit, PlusOne, SignMark } from './Digit.tsx';
import { Pencil } from './Pencil.tsx';
import { headOf, paperSize, pitchOf, placeX, SIDE, SIGN } from './room.ts';
import { PLACES, S } from './strings.ts';
import { columnsOf, digitAt, lengthOf, resultOf, type Cell, type Sum, type Way } from './sum.ts';

export interface PaperProps {
  sum: Sum;
  way: Way;
  /** Everything that can be written here now or stands here already. */
  cells: Cell[];
  done: ReadonlySet<string>;
  /** The cell that the pencil points at. Null when everything is written. */
  chosen: Cell | null;
  /** Cells that wait for a digit and may be chosen. */
  isOpen(cell: Cell): boolean;
  /** A digit that did not fit, for a moment. */
  tried: { id: string; value: number } | null;
  hasNotes: boolean;
  /** Something will be written in front of digits. */
  hasTens: boolean;
  /** Digits have the colours of their blocks. */
  isColourful: boolean;
  isHinting: boolean;
  onChoose(id: string): void;
}

const at = (x: number, y: number, w: number, h: number) => ({ '--x': x, '--y': y, '--w': w, '--h': h }) as CSSProperties;
const TONES = ['one', 'two', 'three'];

/** Squared paper with the sum, digit below digit. Always from left to right. */
export function Paper({ sum, way, cells, done, chosen, isOpen, tried, hasNotes, hasTens, isColourful, isHinting, onChoose }: PaperProps) {
  const { t, n } = useLocale();
  const ref = useRef<HTMLDivElement>(null);
  const { mode, numbers } = sum;
  const columns = columnsOf(sum);
  const cols = Math.max(...numbers.map(lengthOf), lengthOf(resultOf(sum)));
  const head = headOf(hasNotes);
  const pitch = pitchOf(sum, way, hasTens);
  const size = paperSize(cols, numbers.length, hasNotes, pitch);
  const xOf = (place: number) => placeX(cols, place, pitch);
  /** Small notes need room in front of a digit. */
  const shift = mode === 'minus' && pitch === 1 ? 0.1 : 0;

  const placeOf = ({ kind, place }: Pick<Cell, 'kind' | 'place'>) => {
    const x = xOf(place);
    if (kind === 'result') return { x: x + 0.05, y: head + numbers.length + 0.08, w: 0.9, h: 0.96 };
    if (kind === 'ten') return { x: x - 0.42, y: head + 0.2, w: 0.46, h: 0.62 };
    if (kind === 'below') return { x: x - 0.42, y: head + 1.2, w: 0.46, h: 0.62 };
    return { x: x + 0.2 + shift / 2, y: head - 0.68, w: 0.6, h: 0.64 };
  };

  // Whoever walks with the keys stays at the pencil.
  useEffect(() => {
    if (chosen && ref.current?.contains(document.activeElement)) ref.current.querySelector<HTMLElement>(`[data-cell="${chosen.id}"]`)?.focus({ preventScroll: true });
  }, [chosen]);

  const digits = numbers.flatMap((number, row) =>
    Array.from({ length: lengthOf(number) }, (_, place) => {
      const isGiver = row === 0 && done.has(`over-${place}`);
      return (
        <span key={`${row}-${place}`} className="cs-given" data-struck={isGiver || undefined} style={at(xOf(place) + shift, head + row, 1, 1)}>
          <Digit value={digitAt(number, place)} paint={isColourful && !(mode === 'times' && row === 1) ? TONES[row] : 'ink'} />
        </span>
      );
    }),
  );
  /** The 1 of a ten that was broken stands in front of the digit that got it. */
  const tens = way === 'regroup' && mode === 'minus'
    ? columns.filter(({ place, passes, digits: [digit], extra }) => passes > 0 && done.has(`over-${place + 1}`) && !(digit === 0 && extra > 0 && done.has(`over-${place}`)))
    : [];

  const pointer = chosen && placeOf(chosen);
  return (
    <div
      ref={ref}
      role="group"
      aria-label={numbers.map(n).join(` ${t(S[mode])} `)}
      dir="ltr"
      className="cs-paper"
      style={{ '--cols': size.width, '--rows': size.height } as CSSProperties}
      onKeyDown={walk}
    >
      {chosen && <span className="cs-band" style={at(xOf(chosen.column) + 1 - pitch, 0.1, pitch, size.height - 0.2)} />}
      <span className="cs-given" style={at(SIDE - 0.04, head + numbers.length - 1, SIGN, 1)}><SignMark sign={mode} /></span>
      {digits}
      {tens.map(({ place }) => (
        <span key={place} className="cs-given cs-small" style={at(done.has(`over-${place}`) ? xOf(place) - 0.02 : xOf(place) - 0.09, done.has(`over-${place}`) ? head - 0.68 : head + 0.2, 0.36, 0.6)}><Digit value={1} paint="extra" /></span>
      ))}
      <span className="cs-line" style={at(SIDE - 0.1, head + numbers.length, size.width - SIDE * 2 + 0.2, 0)} />
      {cells.map((cell) => {
        const { x, y, w, h } = placeOf(cell);
        const isDone = done.has(cell.id);
        return (
          <Place key={cell.id} cell={cell} style={at(x, y, w, h)} isDone={isDone} isChosen={chosen?.id === cell.id} isOpen={isOpen(cell)} isHinting={isHinting} onChoose={onChoose}
            label={`${t(cell.kind === 'result' ? S.answer : S.note, { place: t(PLACES[cell.place]) })}: ${isDone ? n(cell.value ?? 0) : t(S.empty)}`}>
            {isDone ? (
              cell.kind === 'below' ? <PlusOne /> : <Digit value={cell.value!} paint={cell.kind === 'result' ? 'pencil' : 'extra'} />
            ) : tried?.id === cell.id ? (
              <span className="cs-tried"><Digit value={tried.value} paint="tried" /></span>
            ) : null}
          </Place>
        );
      })}
      {pointer && (
        <span className="cs-hand" data-kind={chosen.kind} style={{ '--x': pointer.x + pointer.w * 0.72, '--y': pointer.y + pointer.h * (chosen.kind === 'result' ? 0.78 : 0.4) } as CSSProperties}>
          <span><Pencil /></span>
        </span>
      )}
    </div>
  );
}

interface PlaceProps {
  cell: Cell;
  style: CSSProperties;
  label: string;
  isDone: boolean;
  isChosen: boolean;
  isOpen: boolean;
  isHinting: boolean;
  onChoose(id: string): void;
  children: ReactNode;
}

function Place({ cell: { id, kind }, style, label, isDone, isChosen, isOpen, isHinting, onChoose, children }: PlaceProps) {
  const press = usePress<HTMLButtonElement>(() => onChoose(id));
  return (
    <button type="button" className="cs-place" data-cell={id} data-kind={kind} data-done={isDone || undefined} data-chosen={isChosen || undefined} data-open={isOpen || undefined} data-hint={(isChosen && isHinting) || undefined}
      style={style} aria-label={label} tabIndex={isOpen ? 0 : -1} onFocus={() => isOpen && !isChosen && onChoose(id)} {...press}>
      <i />
      {children}
    </button>
  );
}

const STEPS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
/** The arrows walk to the nearest open place in their direction. */
function walk(event: KeyboardEvent<HTMLElement>) {
  const step = STEPS[event.key];
  const from = event.target as HTMLElement;
  if (!step || !from.dataset.cell || event.altKey || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  const middle = (element: HTMLElement) => {
    const { x, y, width, height } = element.getBoundingClientRect();
    return [x + width / 2, y + height / 2];
  };
  const [x, y] = middle(from);
  const [next] = [...event.currentTarget.querySelectorAll<HTMLElement>('[data-open]')]
    .map((element) => {
      const [dx, dy] = [middle(element)[0] - x, middle(element)[1] - y];
      return { element, ahead: dx * step[0] + dy * step[1], beside: Math.abs(dx * step[1]) + Math.abs(dy * step[0]) };
    })
    .filter(({ ahead }) => ahead > 4)
    .sort((a, b) => a.ahead + a.beside * 2 - b.ahead - b.beside * 2);
  next?.element.focus({ preventScroll: true });
}

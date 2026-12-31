import type { CSSProperties } from 'react';
import { cx } from '@zero1/ui';
import { CLEFS, type Clef } from './clefs.ts';
import './instruments.css';
import { isBlack, lookOf } from './notes.ts';
import { helperLines, heightOf, NOTE_ROOM, placeX, staffBox, stemGoesDown } from './staff.ts';

/** `now`: this one is asked for. `sounds`: it can be heard. `ghost`: only a help. */
export type NoteState = 'now' | 'sounds' | 'right' | 'retry' | 'ghost';

export interface StaffNote {
  pitch: number;
  /** 1 is a black note with a stem, 2 a white one, 0.5 has a flag, 4 is only a ring. A half more adds a dot. */
  beats?: number;
  state?: NoteState;
  /** Written below it. */
  label?: string;
}

export interface StaffProps {
  clef?: Clef;
  notes: readonly StaffNote[];
  /** Places for notes. More than there are notes leave room for those that will come. */
  places?: number;
  /** Pitches that need room later, so that the staff keeps its size. */
  room?: readonly number[];
  /** Notes in their colours, as on the keys. */
  colors?: boolean;
  /** Leaves room for labels, also when there is none yet. */
  labels?: boolean;
  /** Makes the notes buttons. */
  onNote?(index: number): void;
  /** What a screen reader says about a note that is a button. */
  noteLabel?(index: number): string;
  /** What a screen reader says about the staff. Without it the staff counts as decoration. */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/** Notes on five lines. It fits into any box, is never mirrored, and can be printed. */
export function Staff({ clef = 'treble', notes, places = notes.length, room = [], colors = false, labels = notes.some((note) => note.label), onNote, noteLabel, label, className, style }: StaffProps) {
  const box = staffBox(clef, [...room, ...notes.map(({ pitch }) => pitch)], places, labels);
  return (
    <svg
      viewBox={`0 ${box.top} ${box.width} ${box.height}`}
      className={cx('mk-staff', className)}
      style={style}
      direction="ltr"
      role={onNote ? 'group' : label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label || onNote ? undefined : true}
    >
      <path className="mk-lines" d={[0, 10, 20, 30, 40].map((y) => `M1 ${y}H${box.width - 1}`).join('')} />
      <path className="mk-clef" d={CLEFS[clef]} transform="translate(5 0)" />
      {notes.map((note, index) => {
        const paint = lookOf(note.pitch).paint;
        const isAsked = note.state === 'now';
        return (
          <g
            key={index}
            transform={`translate(${placeX(index)} 0)`}
            className={cx('mk-note', colors && !isBlack(note.pitch) && 'z1-paint')}
            data-paint={paint}
            data-state={note.state}
            {...(onNote && {
              role: 'button',
              tabIndex: 0,
              'aria-label': noteLabel?.(index),
              onClick: () => onNote(index),
              onKeyDown: (event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                onNote(index);
              },
            })}
          >
            {(isAsked || onNote) && <rect className="mk-spot" x={-NOTE_ROOM / 2 + 1} y={box.top + 2} width={NOTE_ROOM - 2} height={box.height - 4} rx="10" />}
            <path className="mk-lines" d={helperLines(clef, note.pitch).map((y) => `M-9.5 ${y}H9.5`).join('')} />
            <g transform={`translate(0 ${heightOf(clef, note.pitch)})`}>
              <g className="mk-body">
                <Body {...note} down={stemGoesDown(clef, note.pitch)} />
              </g>
            </g>
            {note.label && (
              <text className="mk-label" y={box.labels} textAnchor="middle">
                {note.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

const DOTTED = [0.75, 1.5, 3];

/** Head, stem, flag, dot and sharp of a note whose middle is at 0, 0. */
function Body({ pitch, beats = 1, state, down }: StaffNote & { down: boolean }) {
  const isOpen = beats >= 2;
  const end = down ? 28 : -28;
  const x = down ? -5.3 : 5.3;
  return (
    <>
      {beats < 4 && <path className="mk-stem" d={`M${x} ${down ? 1.5 : -1.5}V${end}`} />}
      {beats < 1 && <path className="mk-flag" d="M0 0c.6 7 9.8 8.5 6.6 19 .9-6.5-2.6-9-6.6-9.5Z" transform={`translate(${x} ${end}) scale(1 ${down ? -1 : 1})`} />}
      <ellipse className={isOpen ? 'mk-open' : 'mk-head'} rx={isOpen ? 5.4 : 6.4} ry={isOpen ? 3.6 : 4.7} transform="rotate(-20)" />
      {state === 'right' ? <path className="mk-check" d="m-2.7.3 2 2 3.7-4.2" /> : !isOpen && <ellipse className="mk-shine" cx="-2.4" cy="-1.2" rx="1.9" ry="1" transform="rotate(-32 -2.4 -1.2)" />}
      {DOTTED.includes(beats) && <circle className="mk-dot" cx="9.5" cy="-2.5" r="1.5" />}
      {isBlack(pitch) && <path className="mk-sharp" d="M-13.4-7.5V8.5M-10.2-8.5V7.5M-15.3-1.7l7-2.2M-15.3 3.9l7-2.2" />}
    </>
  );
}

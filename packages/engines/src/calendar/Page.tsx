import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { stripTashkeel } from '@zero1/core';
import { Icon } from '@zero1/art';
import { FitText, usePress, type StageEnv } from '@zero1/engine-sdk';
import { columnOf, lengthOf, monthOf, placeOf, rowsOf, seasonOf, WEEK, weekdayOf, weekFrom, yearOf, type FirstDay } from './dates.ts';
import { EventPicture } from './EventPicture.tsx';
import { MonthDrawing } from './MonthPicture.tsx';
import type { Occasion } from './rounds.ts';
import { FRAME, type Room } from './room.ts';
import { S } from './strings.ts';
import type { CalendarWords } from './useWords.ts';

export type DayState = 'idle' | 'right' | 'retry' | 'hint';
type Turn = -1 | 1;

export interface DayLook {
  state?: DayState;
  picture?: Occasion;
  /** Number of the step that ends here. */
  step?: number;
}

interface PageProps {
  room: Room;
  rows: number;
  env: StageEnv;
  words: CalendarWords;
  page: number;
  pages: readonly [first: number, last: number];
  firstDay: FirstDay;
  dayLook(day: number): DayLook;
  headState?(weekday: number): DayState;
  /** The days of the week ask to be touched. */
  headsCall?: boolean;
  /** A week or a column that is worth a look. */
  lane?: { row?: number; column?: number };
  /** The red ring that lies around a day, and how often it has hopped. */
  ring?: { day: number; hops: number } | null;
  /** This arrow leads the right way. */
  callTurn?: Turn | 0;
  onDay(day: number, chip: HTMLElement): void;
  onHead(weekday: number, head: HTMLElement): void;
  onTurn(by: Turn): void;
  onTitle(): void;
}

const RINGS = 9;

/** One month of a wall calendar. Everything on it answers a touch. */
export function Page({ room, rows, env, words, page, pages, firstDay, dayLook, headState, headsCall, lane, ring, callTurn, onDay, onHead, onTurn, onTitle }: PageProps) {
  const { n, t } = words;
  const { cell, side, band } = room;
  const sheet = useRef<HTMLDivElement>(null);
  /** The day that the Tab key comes to. */
  const [cursor, setCursor] = useState(ring?.day ?? 1);
  /** After turning with the keys the focus goes on to the new page. */
  const landing = useRef<number | null>(null);
  const days = lengthOf(page);
  const first = placeOf({ page, day: 1 }, firstDay).column;
  // A long name in a narrow column would be tiny, and every name a size of its own.
  const isShort = cell.width < 128;
  const heads = weekFrom(firstDay).map((weekday) => ({ weekday, name: t(isShort ? words.shortDay(weekday) : words.day(weekday)) }));
  const longest = Math.max(...heads.map(({ name }) => stripTashkeel(name).length));
  const month = monthOf(page);
  const canTurn = (by: Turn) => (by < 0 ? page > pages[0] : page < pages[1]);
  const isLocked = env.paused || env.reveal;

  const focus = (selector: string) => sheet.current?.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });
  const goTo = (day: number) => {
    setCursor(day);
    focus(`[data-day="${day}"]`);
  };
  useLayoutEffect(() => {
    if (landing.current === null) return;
    const day = Math.min(landing.current, lengthOf(page));
    landing.current = null;
    setCursor(day);
    sheet.current?.querySelector<HTMLElement>(`[data-day="${day}"]`)?.focus({ preventScroll: true });
  }, [page]);

  const walk = (event: KeyboardEvent<HTMLElement>) => {
    const { key, target } = event;
    if (event.altKey || event.ctrlKey || event.metaKey || !(target instanceof HTMLElement)) return;
    const on = env.dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    const by = { ArrowLeft: on === 'ArrowLeft' ? 1 : -1, ArrowRight: on === 'ArrowRight' ? 1 : -1, ArrowUp: -WEEK, ArrowDown: WEEK }[key];
    const turn = (way: Turn, day: number) => {
      if (isLocked || !canTurn(way)) return;
      landing.current = day;
      onTurn(way);
    };
    if (key === 'PageUp' || key === 'PageDown') {
      event.preventDefault();
      return turn(key === 'PageUp' ? -1 : 1, cursor);
    }
    if (!by) return;
    event.preventDefault();
    const { head, day } = target.dataset;
    if (head !== undefined) {
      const column = columnOf(Number(head), firstDay);
      if (by === WEEK) return goTo(column >= first ? column - first + 1 : column - first + 1 + WEEK);
      const next = weekFrom(firstDay)[column + by];
      return next === undefined || by === -WEEK ? undefined : focus(`[data-head="${next}"]`);
    }
    const next = Number(day) + by;
    if (next >= 1 && next <= days) return goTo(next);
    if (by === -WEEK) return focus(`[data-head="${weekdayOf({ page, day: Number(day) })}"]`);
    turn(next < 1 ? -1 : 1, next < 1 ? 31 : 1);
  };

  const spot = ring && placeOf({ page, day: ring.day }, firstDay);
  /** What there is to look forward to lies on the ring as soon as its day is found. */
  const found = ring ? dayLook(ring.day) : undefined;
  const crown = found?.state === 'right' ? found.picture : undefined;
  const title = `${words.capital(t(words.month(month)))} ${n(yearOf(page))}`;
  return (
    <section
      className="cal-page" data-band={band} data-season={seasonOf(month)} aria-label={t(S.page, { month: title })}
      style={{ '--cw': `${cell.width}px`, '--ch': `${cell.height}px`, '--side': `${side}px`, '--rows': rows, '--rings': FRAME.rings, '--band': FRAME.band, '--heads': FRAME.heads, '--edge': FRAME.edge, '--way': env.dir === 'rtl' ? -1 : 1 } as CSSProperties}
    >
      <div className="cal-rings" aria-hidden>{Array.from({ length: RINGS }, (_, i) => <i key={i} />)}</div>
      <div className="cal-band">
        <TurnButton by={-1} label={t(S.turnBack)} isThere={pages[0] < pages[1]} isOff={!canTurn(-1)} isCalling={callTurn === -1} onTurn={onTurn} />
        <Title onPress={onTitle} label={title}>
          <svg viewBox="0 0 48 48" aria-hidden><circle cx="24" cy="24" r="24" fill="#FFF" /><circle cx="24" cy="24" r="21.5" className="cal-title-sky" /><g transform="translate(6 6) scale(.75)"><MonthDrawing month={month} /></g></svg>
          <FitText className="cal-month">{t(words.month(month))}</FitText>
          <span className="cal-year">{n(yearOf(page))}</span>
        </Title>
        <TurnButton by={1} label={t(S.turnOn)} isThere={pages[0] < pages[1]} isOff={!canTurn(1)} isCalling={callTurn === 1} onTurn={onTurn} />
      </div>
      <div key={page} ref={sheet} className="cal-sheet" onKeyDown={walk}>
        <div className="cal-heads" data-calling={headsCall || undefined} style={{ '--letters': longest } as CSSProperties}>
          {heads.map(({ weekday, name }, column) => (
            <Pressed
              key={weekday} className="cal-head" data-head={weekday} data-state={headState?.(weekday) ?? 'idle'} data-lane={lane?.column === column || undefined}
              aria-label={t(words.day(weekday))} tabIndex={weekday === weekdayOf({ page, day: Math.min(cursor, days) }) ? 0 : -1} onPress={(head) => onHead(weekday, head)}
            >
              <span className="cal-head-cap"><FitText>{name}</FitText></span>
            </Pressed>
          ))}
        </div>
        <div className="cal-days">
          {lane?.row !== undefined && <span className="cal-lane" style={{ gridRow: lane.row + 1, gridColumn: '1 / -1' }} />}
          {lane?.column !== undefined && <span className="cal-lane" style={{ gridColumn: lane.column + 1, gridRow: `1 / ${rowsOf(page, firstDay) + 1}` }} />}
          {Array.from({ length: rows * WEEK }, (_, place) => {
            const day = place - first + 1;
            const at = { gridRow: Math.floor(place / WEEK) + 1, gridColumn: (place % WEEK) + 1 };
            if (day < 1 || day > days) return <span key={place} className="cal-blank" style={at} aria-hidden />;
            const { state = 'idle', picture, step } = dayLook(day);
            const label = `${words.capital(t(words.day(weekdayOf({ page, day }))))} ${n(day)}`;
            const isRinged = ring?.day === day;
            return (
              <Pressed
                key={place} className="cal-day" style={at} data-day={day} data-state={state} data-step={step === undefined ? undefined : ''} data-ringed={isRinged || undefined}
                aria-label={picture ? t(S.withEvent, { date: label, event: t(words.eventName(picture)) }) : isRinged ? t(S.isToday, { date: label }) : label}
                tabIndex={day === Math.min(cursor, days) ? 0 : -1} onFocus={() => setCursor(day)} onPress={(chip) => onDay(day, chip)}
              >
                <span className="cal-chip">{n(day)}</span>
                {picture && !(isRinged && state === 'right') && <EventPicture event={picture.event} className="cal-mark" />}
                {step !== undefined && <span className="cal-step">{n(step)}</span>}
              </Pressed>
            );
          })}
          {spot && (
            <span className="cal-ring" style={{ '--row': spot.row, '--column': spot.column } as CSSProperties} aria-hidden>
              <svg key={ring.hops} viewBox="0 0 60 60" data-hop={ring.hops > 0 || undefined}><use href="#cal-ring-toy" /></svg>
              {crown && <EventPicture event={crown.event} className="cal-crown" />}
            </span>
          )}
        </div>
      </div>
      <RingToy />
    </section>
  );
}

/** A thick red ring, as on a calendar in a shop: a Zero that lies around a day. */
const RingToy = () => (
  <svg width="0" height="0" className="cal-paints" aria-hidden>
    <defs>
      <linearGradient id="cal-ring-paint" x1=".1" y1="0" x2=".85" y2="1"><stop offset="0" stopColor="#FF9C8F" /><stop offset=".45" stopColor="#F4525C" /><stop offset="1" stopColor="#B52A55" /></linearGradient>
      <g id="cal-ring-toy" fill="none"><circle cx="30" cy="32.5" r="24" stroke="#7E1F4A" strokeWidth="7" opacity=".45" /><circle cx="30" cy="30" r="24" stroke="url(#cal-ring-paint)" strokeWidth="7" /><path d="M12.5 18.5A21.5 21.5 0 0 1 24 9.5" stroke="#FFF" strokeWidth="2.4" strokeLinecap="round" opacity=".85" /></g>
    </defs>
  </svg>
);

interface PressedProps extends Omit<React.ComponentProps<'button'>, 'onClick' | 'onPointerUp' | 'type'> {
  onPress(button: HTMLElement): void;
}
/** Days and names of days: two children can touch them at the same moment. */
function Pressed({ onPress, ...rest }: PressedProps) {
  const press = usePress<HTMLButtonElement>(onPress);
  return <button type="button" {...rest} {...press} />;
}

function Title({ onPress, label, children }: { onPress(): void; label: string; children: ReactNode }) {
  const press = usePress<HTMLButtonElement>(onPress);
  return <button type="button" className="cal-title" aria-label={label} {...press}>{children}</button>;
}

/** Turns the page. On a calendar with only one page nothing is there, and at the end of the year it steps back. */
function TurnButton({ by, label, isThere, isOff, isCalling, onTurn }: { by: Turn; label: string; isThere: boolean; isOff: boolean; isCalling: boolean; onTurn(by: Turn): void }) {
  const press = usePress<HTMLButtonElement>(() => !isOff && onTurn(by));
  if (!isThere) return null;
  return (
    <button type="button" className="cal-turn" data-by={by} aria-label={label} aria-disabled={isOff || undefined} data-calling={isCalling || undefined} {...press}>
      <Icon name={by < 0 ? 'previous' : 'next'} />
    </button>
  );
}

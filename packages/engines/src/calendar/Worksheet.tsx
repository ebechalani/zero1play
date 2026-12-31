import type { CSSProperties, ReactNode } from 'react';
import { WorksheetPage, WritingLine, type WorksheetProps } from '@zero1/engine-sdk';
import { isSameDay, lengthOf, weekdayOf, weekFrom, type Day, type FirstDay } from './dates.ts';
import type { CalendarConfig } from './logic.ts';
import './paper.css';
import { Paints } from './Paints.tsx';
import { PaperMonth } from './PaperMonth.tsx';
import { PaperRing } from './PaperRing.tsx';
import { endOf, RING_SIZE, type CalendarRound, type CountRound, type FindRound, type Occasion, type OrderRound, type RingId, type StepsRound } from './rounds.ts';
import { PAPER } from './strings.ts';
import { useWords, type CalendarWords } from './useWords.ts';

interface PaperPage {
  instruction: string;
  body: ReactNode;
}

/** Pages of the calendar with questions, and a round year to fill in. */
export function Worksheet({ config, rounds, env, answers }: WorksheetProps<CalendarConfig, CalendarRound>) {
  const words = useWords(env.lang, config.monthNames);
  const { firstDay } = config;
  const { t } = words;
  const calendars = rounds.filter((round) => round.mode === 'find' || round.mode === 'count');
  const orders = ringsToFill(rounds.filter((round) => round.mode === 'order'));
  const steps = rounds.filter((round) => round.mode === 'steps');
  const pages: PaperPage[] = [
    ...calendarSheets(calendars).map(({ items, from }) => ({
      instruction: t(PAPER[calendars[0].mode]),
      body: (
        <ol className="cal-paper-cards" style={{ '--lines': ROWS } as CSSProperties}>
          {items.map((round, i) => <CalendarCard key={i} number={from + i + 1} {...{ round, words, firstDay, answers }} />)}
        </ol>
      ),
    })),
    ...orderSheets(orders).map((items) => ({
      instruction: t(PAPER.order),
      body: items.map((round, i) => <OrderCard key={i} round={round} words={words} order={orderOf(round.ring, firstDay)} height={items.length > 1 ? 86 : 178} />),
    })),
    ...groupBySteps(steps).map((items) => ({
      instruction: t(PAPER.steps),
      body: <StepsSheet items={items} words={words} firstDay={firstDay} />,
    })),
  ];
  return (
    <>
      <Paints />
      {pages.map(({ instruction, body }, i) => <WorksheetPage key={i} instruction={instruction} page={i + 1} pages={pages.length}>{body}</WorksheetPage>)}
    </>
  );
}

const orderOf = (ring: RingId, firstDay: FirstDay) => (ring === 'week' ? weekFrom(firstDay) : Array.from({ length: RING_SIZE[ring] }, (_, i) => i));

/* ---------- Pages of a calendar ---------- */

type Calendar = FindRound | CountRound;
/** The months that a question needs. Nobody can turn the page on paper. */
const monthsOf = (round: Calendar) => {
  const other = round.mode === 'find' ? round.start : round.today.page;
  return [...new Set([other, round.goal.page])].sort((a, b) => a - b);
};

const ROWS = 2;
/** Two beside each other. A question over two months takes a whole row. */
function calendarSheets(rounds: readonly Calendar[]) {
  const sizeOf = (round: Calendar) => monthsOf(round).length;
  // Single ones first, so that no row stays half empty between wide ones.
  const sorted = [...rounds.filter((round) => sizeOf(round) === 1), ...rounds.filter((round) => sizeOf(round) > 1)];
  const sheets: { items: Calendar[]; from: number }[] = [];
  let used = Infinity;
  sorted.forEach((round, i) => {
    const size = sizeOf(round);
    // A wide one begins on a new row.
    const begin = size > 1 ? used + (used % 2) : used;
    if (!(begin + size <= ROWS * 2)) {
      sheets.push({ items: [round], from: i });
      used = size;
      return;
    }
    sheets.at(-1)!.items.push(round);
    used = begin + size;
  });
  return sheets;
}

function CalendarCard({ round, number, words, firstDay, answers }: { round: Calendar; number: number; words: CalendarWords; firstDay: FirstDay; answers: boolean }) {
  const { t, n } = words;
  const months = monthsOf(round);
  const asksName = round.mode === 'find' && (round.ask === 'weekday' || round.ask === 'far');
  const asksLength = round.mode === 'count' && round.ask === 'until';
  const marks: readonly (Day & Occasion)[] = round.mode === 'find' ? round.marks : asksLength ? [{ ...round, ...round.goal }] : [];
  const question = round.mode === 'find' ? words.question(round) : words.askCount(round);
  const isAnswer = (day: Day) => (round.mode === 'find' && round.ask === 'some' ? weekdayOf(day) === weekdayOf(round.goal) : isSameDay(day, round.goal));
  return (
    <li className="cal-paper-card" data-wide={months.length > 1 || undefined}>
      <p><b>{n(number)}</b><span>{t(question)}</span></p>
      <div className="cal-paper-months">
        {months.map((page) => {
          const days = Array.from({ length: lengthOf(page) }, (_, i) => i + 1);
          return (
            <PaperMonth
              key={page} {...{ page, firstDay, words }}
              today={round.mode === 'count' && round.today.page === page ? round.today.day : undefined}
              answers={answers && !asksName && !asksLength ? days.filter((day) => isAnswer({ page, day })) : []}
              pictures={new Map(marks.filter((mark) => mark.page === page).map((mark) => [mark.day, mark]))}
            />
          );
        })}
      </div>
      {asksName && <WritingLine height={9}>{t(words.day(weekdayOf(round.goal)))}</WritingLine>}
      {asksLength && <WritingLine height={9}>{n(round.days)}</WritingLine>}
    </li>
  );
}

/* ---------- The round year ---------- */

type PaperOrder = Pick<OrderRound, 'ring' | 'gaps'>;
/** So much of a ring keeps its names, to begin with. */
const GIVEN = 1 / 3;
/** On paper several rounds share a ring as long as enough names are left in it. */
function ringsToFill(rounds: readonly OrderRound[]): PaperOrder[] {
  const papers: PaperOrder[] = [];
  for (const { ring, gaps } of rounds) {
    const both = (paper: PaperOrder) => [...new Set([...paper.gaps, ...gaps])];
    const shared = papers.findIndex((paper) => paper.ring === ring && both(paper).length <= Math.max(paper.gaps.length, Math.floor(RING_SIZE[ring] * (1 - GIVEN))));
    if (shared < 0) papers.push({ ring, gaps });
    else papers[shared] = { ring, gaps: both(papers[shared]) };
  }
  return papers;
}

/** The year with its twelve months fills a page. Smaller rings share one. */
function orderSheets(rounds: readonly PaperOrder[]) {
  const sheets: PaperOrder[][] = [];
  for (const round of rounds) {
    const last = sheets.at(-1);
    if (last?.length === 1 && round.ring !== 'months' && last[0].ring !== 'months') last.push(round);
    else sheets.push([round]);
  }
  return sheets;
}

function OrderCard({ round: { ring, gaps }, words, order, height }: { round: PaperOrder; words: CalendarWords; order: readonly number[]; height: number }) {
  const { t } = words;
  // In the order of the alphabet, so that it gives nothing away.
  const names = gaps.map((item) => t(words.itemName(ring, item))).sort((a, b) => a.localeCompare(b));
  return (
    <section className="cal-paper-order">
      <PaperRing {...{ ring, order, gaps, height, words }} width={174} />
      <p className="cal-paper-names">{names.map((name) => <b key={name}>{name}</b>)}</p>
    </section>
  );
}

const STEPS_ON_PAGE = 6;
/** Questions about the same ring share its page. */
function groupBySteps(rounds: readonly StepsRound[]) {
  const sheets: StepsRound[][] = [];
  for (const ring of ['week', 'months'] as const) {
    const items = rounds.filter((round) => round.ring === ring);
    for (let i = 0; i < items.length; i += STEPS_ON_PAGE) sheets.push(items.slice(i, i + STEPS_ON_PAGE));
  }
  return sheets;
}

function StepsSheet({ items, words, firstDay }: { items: readonly StepsRound[]; words: CalendarWords; firstDay: FirstDay }) {
  const { t, n } = words;
  const { ring } = items[0];
  return (
    <>
      <PaperRing ring={ring} order={orderOf(ring, firstDay)} width={174} height={112} words={words} />
      <ol className="cal-paper-questions">
        {items.map((round, i) => (
          <li key={i}><b>{n(i + 1)}</b><span>{t(words.askSteps(round))}</span><WritingLine height={10}>{t(words.itemName(ring, endOf(round)))}</WritingLine></li>
        ))}
      </ol>
    </>
  );
}

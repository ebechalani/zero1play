import { useEffect, useEffectEvent, useState } from 'react';
import { useEnding, useMarks, type StageProps } from '@zero1/engine-sdk';
import { columnOf, isSameDay, monthOf, mostRows, placeOf, seasonOf, weekdayOf, type Day } from './dates.ts';
import { Leaf, Unknown } from './Leaf.tsx';
import type { CalendarConfig } from './logic.ts';
import { Page, type DayLook, type DayState } from './Page.tsx';
import type { Panel } from './room.ts';
import type { FindRound } from './rounds.ts';
import { S } from './strings.ts';
import { Table } from './Table.tsx';
import { useVoice } from './useVoice.ts';
import { useWords } from './useWords.ts';
import { rankSign } from './words.ts';

const PANELS: Panel[] = [
  { direction: 'row', width: 156, height: 178 },
  { direction: 'column', width: 292, height: 80 },
];

/** A day of a page is looked for, or the name of its day. */
export function Find({ round, config, env, api }: StageProps<CalendarConfig, FindRound>) {
  const { ask, goal, rank, start, pages, marks } = round;
  const { firstDay } = config;
  const words = useWords(env.lang, config.monthNames);
  const [page, setPage] = useState(start);
  /** Days and names of days that shake their head. */
  const shaking = useMarks(env.speed);
  const [found, setFound] = useState<Day | null>(null);
  const question = words.question(round);
  const voice = useVoice(env, api, question);
  useEnding(found !== null, voice.isHeard, env, api);

  const isOver = found !== null || env.reveal;
  const open = env.reveal ? goal.page : page;
  const answer = found ?? goal;
  const weekday = weekdayOf(goal);
  const asksWeekday = ask === 'weekday' || ask === 'far';
  const isFull = ask === 'date' || ask === 'far';
  const isThere = open === goal.page;
  const isRight = (day: Day) => (ask === 'some' ? weekdayOf(day) === weekday : isSameDay(day, goal));

  const solve = (day: Day, element: HTMLElement) => {
    api.attempt({ question: 'day', correct: true });
    api.sparkle(element);
    setFound(day);
    voice.end(words.about(S.itIs, day, { isFull }));
  };
  /** Whoever is shown the solution hears it, too. */
  const tell = useEffectEvent(() => voice.say(words.about(S.itIs, goal, { isFull })));
  useEffect(() => {
    if (env.reveal) tell();
  }, [env.reveal]);
  const miss = (what: string, saying: string) => {
    api.attempt({ question: 'day', correct: false });
    shaking.flash(what, 'retry');
    voice.say(saying);
  };
  const touchDay = (number: number, chip: HTMLElement) => {
    const day = { page: open, day: number };
    const mark = marks.find((one) => isSameDay(one, day));
    if (isOver || env.paused) return;
    // Here the name above is asked for. A day only says its number, or what is on.
    if (asksWeekday) return voice.say(mark ? words.capital(words.eventName(mark)) : String(number));
    if (isRight(day)) return solve(day, chip);
    miss(`${open} ${number}`, words.about(S.itIs, day, { isFull }));
  };
  const touchHead = (touched: number, head: HTMLElement) => {
    if (isOver || env.paused) return;
    if (!asksWeekday) return voice.say(words.day(touched));
    // Without the right page nobody can know it yet.
    if (touched === weekday && isThere) return solve(goal, head);
    miss(`${touched}`, words.day(touched));
  };
  const turn = (by: number) => {
    if (isOver || env.paused) return;
    api.sfx('flip');
    setPage(page + by);
    voice.say(words.month(monthOf(page + by)));
  };

  const help = isOver ? 0 : env.hint;
  const place = placeOf(goal, firstDay);
  const lane = help === 0 || !isThere ? undefined : ask === 'some' || ask === 'nth' ? { column: columnOf(weekday, firstDay) } : asksWeekday ? undefined : { row: place.row };
  const stateOf = (day: Day): DayState => {
    if (shaking.of(`${day.page} ${day.day}`) === 'retry') return 'retry';
    if (isOver && isSameDay(day, answer)) return 'right';
    // The number is a first hint where the name above is asked for.
    return help > (asksWeekday ? 0 : 1) && isSameDay(day, goal) ? 'hint' : 'idle';
  };
  const dayLook = (number: number): DayLook => {
    const day = { page: open, day: number };
    return { state: stateOf(day), picture: marks.find((mark) => isSameDay(mark, day)) };
  };
  const headState = (one: number): DayState => {
    if (shaking.of(`${one}`) === 'retry') return 'retry';
    if (one !== weekday) return 'idle';
    if (isOver && asksWeekday && isThere) return 'right';
    return help > 1 && asksWeekday && isThere ? 'hint' : 'idle';
  };

  const known = words.capital(words.t(words.day(weekday)));
  const month = words.t(words.month(monthOf(goal.page)));
  const top = ask === 'day' || ask === 'date' ? month : asksWeekday && !isOver ? <Unknown words={words} /> : known;
  const rows = mostRows(pages, firstDay);
  return (
    <Table
      env={env} panels={PANELS} rows={rows}
      page={(room) => (
        <Page
          {...{ room, rows, env, words, pages, firstDay, dayLook, headState, lane }} page={open} headsCall={asksWeekday && isThere && !isOver}
          ring={isOver && isThere ? { day: answer.day, hops: 1 } : null}
          callTurn={help > 0 && !isThere ? (goal.page > open ? 1 : -1) : 0}
          onDay={touchDay} onHead={touchHead} onTurn={turn} onTitle={() => voice.say(words.month(monthOf(open)))}
        />
      )}
    >
      {() => (
        <Leaf {...{ top, words }} season={seasonOf(monthOf(goal.page))} rank={ask === 'nth' ? rank : undefined} isDone={isOver} label={question} onListen={voice.ask}>
          {ask === 'nth' ? words.t(rankSign(rank, env.lang)) : ask === 'some' && !isOver ? <Unknown words={words} /> : ask === 'far' ? <><small>{month}</small> {words.n(goal.day)}</> : words.n(answer.day)}
        </Leaf>
      )}
    </Table>
  );
}

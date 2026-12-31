import { useState } from 'react';
import { FitPieces, NumberTile, useChoices, useEnding, useMarks, type StageProps } from '@zero1/engine-sdk';
import { Card } from './Card.tsx';
import { isSameDay, monthOf, mostRows, plus, type Day } from './dates.ts';
import type { CalendarConfig } from './logic.ts';
import { Page, type DayLook } from './Page.tsx';
import type { Panel } from './room.ts';
import type { CountRound } from './rounds.ts';
import { S } from './strings.ts';
import { Table, units } from './Table.tsx';
import { useHops } from './useHops.ts';
import { useSpokenSolution, useVoice } from './useVoice.ts';
import { useWords } from './useWords.ts';

const CARD: Panel[] = [
  { direction: 'row', width: 186, height: 262 },
  { direction: 'column', width: 330, height: 88 },
];
const TILES = 76;
const TILES_BESIDE = 98;
const CARD_AND_TILES: Panel[] = [
  // Below a narrow card the numbers would be too small for a finger.
  { direction: 'row', width: 186 + TILES_BESIDE, height: 262 },
  { direction: 'column', width: 330, height: 88 + TILES },
];
/** How far the first hint counts along. */
const SHARE = 0.5;
/** Notes of a major scale, one for every step. */
const SCALE = [0, 2, 4, 5, 7, 9, 11];

/** The red ring lies around today. When is the party, or how many days are left? */
export function Count({ round, config, env, api }: StageProps<CalendarConfig, CountRound>) {
  const { ask, today, goal, days, pages, choices: numbers } = round;
  const { firstDay } = config;
  const words = useWords(env.lang, config.monthNames);
  const isAgo = ask === 'ago';
  const way = isAgo ? -1 : 1;
  const isFull = goal.page !== today.page;
  const [page, setPage] = useState(today.page);
  const [isFound, setFound] = useState(false);
  const shaking = useMarks(env.speed);

  const question = words.askCount(round);
  const start = words.about(S.today, today, { isFull });
  const where = ask === 'until' && isFull ? ` ${words.about(S.eventOn, goal, { isFull, event: words.capital(words.eventName(round)) })}` : '';
  const voice = useVoice(env, api, `${start}${where} ${question}`);
  const choices = useChoices({ env, api, ids: numbers.map(String), answerId: String(days), question: 'days', onRight: () => setFound(true) });

  const isOver = isFound || env.reveal;
  const answer = () =>
    ask === 'until' ? words.event(S.eventIn, round, days) : words.about(isAgo ? S.eventWasOn : S.eventOn, goal, { isFull, event: words.capital(words.eventName(round)) });
  const finish = () => voice.end(answer());
  const hops = useHops({
    steps: days, isGoing: isOver, env,
    onStep(step) {
      api.note(60 + 12 * Math.floor((step - 1) / 7) + SCALE[(step - 1) % 7], { instrument: 'marimba', seconds: 0.4 });
      if (step === days && isFound) finish();
    },
  });
  useEnding(isFound, voice.isHeard, env, api);

  const now = plus(today, way * hops);
  const open = isOver ? now.page : page;
  const touch = (number: number, chip: HTMLElement) => {
    if (isOver || env.paused) return;
    const day: Day = { page: open, day: number };
    const saying = words.about(S.itIs, day, { isFull });
    if (isSameDay(day, today)) return voice.say(start);
    // The calendar is only to look at, when a number is asked for.
    if (ask === 'until') return voice.say(isSameDay(day, goal) ? words.capital(words.eventName(round)) : String(number));
    const correct = isSameDay(day, goal);
    api.attempt({ question: 'day', correct });
    if (!correct) {
      shaking.flash(`${day.page} ${number}`, 'retry');
      return voice.say(saying);
    }
    api.sparkle(chip);
    setFound(true);
    if (env.reducedMotion) finish();
  };
  const choose = (number: number, tile: HTMLElement) => {
    const isOpen = !isOver && !env.paused;
    choices.choose(String(number), tile);
    if (isOpen && number === days && env.reducedMotion) finish();
  };
  const turn = (by: number) => {
    if (isOver || env.paused) return;
    api.sfx('flip');
    setPage(page + by);
    voice.say(words.month(monthOf(page + by)));
  };

  /** So many steps can be seen: those that were hopped, or those of a hint. */
  const counted = isOver ? hops : env.hint > 1 ? days : env.hint > 0 ? Math.max(1, Math.floor(days * SHARE)) : 0;
  const stepsOn = new Map(Array.from({ length: counted }, (_, i) => [`${plus(today, way * (i + 1)).page} ${plus(today, way * (i + 1)).day}`, i + 1]));
  const isDone = isOver && hops === days;
  useSpokenSolution(env.reveal && isDone, () => voice.say(answer()), days);
  const dayLook = (number: number): DayLook => {
    const day = { page: open, day: number };
    const key = `${open} ${number}`;
    const isGoal = isSameDay(day, goal);
    return {
      state: shaking.of(key) === 'retry' ? 'retry' : isDone && isGoal ? 'right' : env.hint > 1 && !isOver && isGoal ? 'hint' : 'idle',
      picture: isGoal && (ask === 'until' || isDone) ? round : undefined,
      step: stepsOn.get(key),
    };
  };

  const rows = mostRows(pages, firstDay);
  const hasTiles = ask === 'until';
  return (
    <Table
      env={env} panels={hasTiles ? CARD_AND_TILES : CARD} rows={rows} isTray={hasTiles}
      page={(room) => (
        <Page
          {...{ room, rows, env, words, pages, firstDay, dayLook }} page={open} ring={now.page === open ? { day: now.day, hops } : null}
          callTurn={env.hint > 0 && !isOver && open !== goal.page ? (goal.page > open ? 1 : -1) : 0}
          onDay={touch} onHead={(weekday) => voice.say(words.day(weekday))} onTurn={turn} onTitle={() => voice.say(words.month(monthOf(open)))}
        />
      )}
    >
      {(direction) => (
        <>
          <Card {...{ round, words, direction, isDone }} label={`${start} ${question}`} onListen={voice.ask} />
          {hasTiles && (
            <div className="cal-tiles" style={direction === 'row' ? { width: units(TILES_BESIDE), height: '100%' } : { height: units(TILES) }}>
              <FitPieces count={numbers.length} gap={8} aspect={direction === 'row' ? 1.12 : 1.2}>
                {numbers.map((number) => <NumberTile key={number} value={number} state={choices.stateOf(String(number))} onPress={(tile) => choose(number, tile)} />)}
              </FitPieces>
            </div>
          )}
        </>
      )}
    </Table>
  );
}

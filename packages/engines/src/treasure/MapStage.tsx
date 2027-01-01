import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from 'react';
import { Caption, heard, useEnding, useLater, useShownSteps, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { useToldSteps } from '../where/answers.ts';
import { Cards, Rose } from './Cards.tsx';
import { mapRoom } from './layout.ts';
import type { MapRound, TreasureConfig } from './logic.ts';
import { Loot } from './Loot.tsx';
import { MapBoard, type SquareLook } from './MapBoard.tsx';
import { S } from './strings.ts';
import { useWords } from './useWords.ts';
import { follow, legEnds, same, type Direction, type Square } from './ways.ts';

/** From one square to the next one. */
const STEP_TIME = 230;
/** So long a wrong square says its name. */
const ANSWER_TIME = 2200;
/** Milliseconds for each treasure of the solution. */
const SHOW = 2600;
const DEGREES: Record<Direction, number> = { north: 0, east: 90, south: 180, west: 270 };

export function MapStage({ round, roundIndex, env, api }: StageProps<TreasureConfig, MapRound>) {
  const { t, spoken } = useLocale();
  const words = useWords(round);
  const stage = useRef<HTMLDivElement>(null);
  const size = useStageSize(stage);
  const { guide, finds } = round;

  const [index, setIndex] = useState(0);
  /** How far the way has come: what was touched, and what can be seen already. */
  const [walked, setWalked] = useState(0);
  const [shown, setShown] = useState(0);
  const [phase, setPhase] = useState<'search' | 'walk' | 'found'>('search');
  const [missed, setMissed] = useState<{ square: Square; count: number } | null>(null);
  const [focus, setFocus] = useState<Square>(finds[0].from ?? { x: 0, y: round.rows - 1 });
  const [isTold, setTold] = useState(false);

  const isFound = phase === 'found';
  const done = isFound ? index + 1 : index;
  // The solution goes on where the child has stopped, one treasure after the other.
  const solved = useShownSteps(finds.length - done, SHOW, env);
  const dugCount = done + solved;
  /** The treasure that the map and the cards are about. */
  const now = env.reveal ? Math.min(finds.length - 1, Math.max(done, dugCount - 1)) : index;
  const find = finds[now];
  const isWay = find.legs.length > 0;
  const way = isWay ? follow(find.from!, find.legs) : [find.at];
  const isLast = index === finds.length - 1;
  const isRight = isLast && phase !== 'search';
  const isOver = isRight || env.reveal;
  const isSearching = phase === 'search' && !env.paused && !env.reveal;
  const hasFriend = guide === 'arrows' || guide === 'words';
  useEnding(isRight, isTold, env, api);

  /* ---------- What is said ---------- */

  const order = useEffectEvent(() => void api.say(words.spokenOrder(find)));
  const wasPaused = useRef(true);
  useEffect(() => {
    // Said as soon as somebody can listen: when the round begins, for every new treasure, and after a menu.
    if (env.held) wasPaused.current = true;
    if (!isSearching || !wasPaused.current) return;
    wasPaused.current = false;
    order();
  }, [isSearching, index, env.held]);
  useToldSteps({
    shown: solved,
    textOf: (step) => {
      const { item } = finds[done + step];
      return isWay ? spoken(S.hereIs, { name: spoken(env.resource(item ?? '')?.name ?? S.coin) }) : words.spokenOrder(finds[done + step]);
    },
    env, api,
  });

  /* ---------- Hints ---------- */

  const [help, setHelp] = useState({ find: -1, hint: 0 });
  // Whoever asks while a treasure is being dug out gets help with the next one.
  if (env.hint !== help.hint) setHelp({ find: phase === 'search' ? index : index + 1, hint: env.hint });
  const strength = !isOver && phase === 'search' && help.find === index ? env.hint : 0;
  /** The very first treasure shows how it goes. */
  const isGentle = env.difficulty === 1 && roundIndex === 0 && index === 0 && phase === 'search' && !isOver;

  /* ---------- Walking and digging ---------- */

  const { reducedMotion, speed, reveal } = env;
  const { later, wait } = useLater(env.held);
  useEffect(() => {
    if (shown >= walked || reveal) return;
    return later(() => {
      setShown(reducedMotion ? walked : shown + 1);
      api.sfx('step');
    }, (reducedMotion ? 0 : STEP_TIME) / speed);
  }, [shown, walked, reducedMotion, speed, reveal, later, api]);

  const dig = useEffectEvent(async () => {
    setPhase('found');
    api.sfx('collect');
    api.mascot('happy');
    const item = env.resource(find.item ?? '');
    api.announce(t(S.found, { name: t(item?.name ?? S.coin) }));
    api.sparkle(stage.current!.querySelector(`[data-square="${find.at.x} ${find.at.y}"]`));
    await heard(item ? api.sayResource(item) : api.say(S.coin), speed);
    await wait(0);
    if (isLast) return setTold(true);
    wasPaused.current = true;
    setIndex(index + 1);
    setWalked(0);
    setShown(0);
    setPhase('search');
  });
  const isThere = phase === 'walk' && shown >= walked && !reveal;
  useEffect(() => {
    if (isThere) void dig();
  }, [isThere]);

  useEffect(() => {
    if (missed) return later(() => setMissed(null), ANSWER_TIME / speed);
  }, [missed, later, speed]);

  const press = (square: Square) => {
    setFocus(square);
    if (!isSearching) return;
    const question = `treasure-${index}`;
    if (same(square, find.at)) {
      setMissed(null);
      // Quietly: the sound comes when the treasure is there.
      api.attempt({ question, correct: true, resourceId: find.item ?? undefined, quiet: true });
      setWalked(way.length - 1);
      setPhase('walk');
      return;
    }
    const step = way.findIndex((other) => same(other, square));
    if (step > walked) {
      // A part of the way is right as well.
      setMissed(null);
      setWalked(step);
      return;
    }
    if (step >= 0) return api.sfx('tap');
    api.attempt({ question, correct: false, resourceId: find.item ?? undefined });
    setMissed({ square, count: (missed?.count ?? 0) + 1 });
    const answer = words.spokenAnswerOf(square);
    if (answer) void api.say(answer);
  };

  if (size.width === 0) return <div ref={stage} className="trs-stage" />;
  const { unit, isWide, panel, size: things, card, perRow, isTwoRows } = mapRoom(size, round, env.scale);

  /* ---------- What the map shows ---------- */

  const seen = solved > 0 ? way.length - 1 : now === index ? shown : 0;
  const wrong = reveal ? null : missed;
  const nextEnd = isWay ? (legEnds(find.legs).find((end) => end > walked) ?? way.length - 1) : 0;
  const lookOf = (square: Square): SquareLook => {
    const dug = finds.findIndex(({ at }, i) => i < dugCount && same(at, square));
    const step = isWay ? way.findIndex((other) => same(other, square)) : -1;
    const look: SquareLook = {};
    if (dug >= 0) look.treasure = { resource: env.resource(finds[dug].item ?? ''), isNew: dug === now };
    else if (step > 0 && step <= seen) look.print = turnAt(step);
    else if (step > walked && strength > 1) look.isDot = true;
    if (wrong && same(wrong.square, square)) look.call = 'retry';
    else if (isWay && strength > 1 && step === way.length - 1) look.call = 'look';
    else if (isWay && strength === 1 && step === (hasFriend && guide === 'arrows' ? nextEnd : walked)) look.call = 'look';
    else if (isGentle && isWay && step === nextEnd) look.call = 'glimmer';
    return look;
  };
  /** Where the feet on a square point to: they arrived with this step. */
  const turnAt = (step: number) => DEGREES[find.legs[legEnds(find.legs).findIndex((end) => end >= step)].to];

  const litSquare = wrong?.square ?? (!isWay && (strength > 0 || isGentle || solved > 0) ? find.at : null);
  const lit = {
    column: litSquare?.x,
    row: litSquare && (wrong || strength !== 1) ? litSquare.y : undefined,
    bands: strength > 0 && !wrong,
  };
  const answer = wrong && words.answerOf(wrong.square);

  return (
    <div ref={stage} className="trs-stage" data-wide={isWide || undefined} style={{ '--panel': `${panel}px`, '--s': `${things}px`, '--card': `${card}px`, '--per-row': perRow } as CSSProperties}>
      <MapBoard
        round={round}
        unit={unit}
        isWide={isWide}
        words={words}
        lookOf={lookOf}
        lit={lit}
        focus={focus}
        friend={hasFriend ? { id: env.friend, at: way[Math.min(seen, way.length - 1)], hasFound: isFound || solved > 0 } : null}
        onPress={press}
      >
        {answer && (
          <Caption key={wrong.count} className={wrong.square.y === 0 ? 'trs-answer trs-answer-low' : 'trs-answer'} style={{ '--x': wrong.square.x, '--y': wrong.square.y } as CSSProperties}>
            <bdi>{answer}</bdi>
          </Caption>
        )}
      </MapBoard>
      <div className="trs-panel trs-map-panel" data-upright={isWide || undefined} data-two-rows={isTwoRows || undefined} data-guide={guide}>
        {guide === 'compass' && <Rose />}
        <Cards
          key={now}
          round={round}
          find={find}
          words={words}
          walked={walked}
          hasArrows={strength > 0 || reveal}
          isLittle={env.difficulty === 1 && guide === 'arrows'}
          isOver={isOver}
          onListen={() => !env.paused && order()}
        />
        <span className="trs-chest" aria-hidden="true">
          {finds.map(({ item }, i) => (
            <span key={i} data-found={i < dugCount || undefined} data-now={i === now || undefined}><Loot resource={env.resource(item ?? '')} isShadow={i >= dugCount} /></span>
          ))}
        </span>
      </div>
    </div>
  );
}

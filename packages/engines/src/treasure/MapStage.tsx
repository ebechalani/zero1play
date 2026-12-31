import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from 'react';
import { Caption, heard, useEnding, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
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
const DEGREES: Record<Direction, number> = { north: 0, east: 90, south: 180, west: 270 };

export function MapStage({ round, roundIndex, env, api }: StageProps<TreasureConfig, MapRound>) {
  const { t } = useLocale();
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

  const find = finds[index];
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
    // Said as soon as somebody can listen: when the round begins, and for every new treasure.
    if (!isSearching || !wasPaused.current) return;
    wasPaused.current = false;
    order();
  }, [isSearching, index]);

  /* ---------- Hints ---------- */

  const [help, setHelp] = useState({ find: -1, hint: 0 });
  if (env.hint !== help.hint) setHelp({ find: index, hint: env.hint });
  const strength = !isOver && phase === 'search' && help.find === index ? env.hint : 0;
  /** The very first treasure shows how it goes. */
  const isGentle = env.difficulty === 1 && roundIndex === 0 && index === 0 && phase === 'search' && !isOver;

  /* ---------- Walking and digging ---------- */

  const { reducedMotion, speed } = env;
  useEffect(() => {
    if (shown >= walked) return;
    const timer = setTimeout(() => {
      setShown(reducedMotion ? walked : shown + 1);
      api.sfx('step');
    }, (reducedMotion ? 0 : STEP_TIME) / speed);
    return () => clearTimeout(timer);
  }, [shown, walked, reducedMotion, speed, api]);

  const dig = useEffectEvent(async () => {
    setPhase('found');
    api.sfx('collect');
    const item = env.resource(find.item ?? '');
    api.announce(t(S.found, { name: t(item?.name ?? S.coin) }));
    api.sparkle(stage.current!.querySelector(`[data-square="${find.at.x} ${find.at.y}"]`));
    await heard(item ? api.sayResource(item) : api.say(S.coin), speed);
    if (isLast) return setTold(true);
    wasPaused.current = true;
    setIndex(index + 1);
    setWalked(0);
    setShown(0);
    setPhase('search');
  });
  const isThere = phase === 'walk' && shown >= walked;
  useEffect(() => {
    if (isThere) void dig();
  }, [isThere]);

  useEffect(() => {
    if (!missed) return;
    const timer = setTimeout(() => setMissed(null), ANSWER_TIME / speed);
    return () => clearTimeout(timer);
  }, [missed, speed]);

  const press = (square: Square) => {
    setFocus(square);
    if (!isSearching) return;
    const question = `treasure-${index}`;
    if (same(square, find.at)) {
      setMissed(null);
      api.attempt({ question, correct: true, resourceId: find.item ?? undefined });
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
    const answer = words.answerOf(square);
    if (answer) api.announce(answer);
  };

  if (size.width === 0) return <div ref={stage} className="trs-stage" />;
  const { unit, isWide, panel, size: things, card } = mapRoom(size, round, env.scale);

  /* ---------- What the map shows ---------- */

  const done = phase === 'found' ? index + 1 : index;
  const seen = env.reveal ? way.length - 1 : shown;
  const nextEnd = isWay ? (legEnds(find.legs).find((end) => end > walked) ?? way.length - 1) : 0;
  const lookOf = (square: Square): SquareLook => {
    const dug = finds.findIndex(({ at }, i) => (i < done || env.reveal) && same(at, square));
    const step = isWay ? way.findIndex((other) => same(other, square)) : -1;
    const look: SquareLook = {};
    if (dug >= 0) look.treasure = { resource: env.resource(finds[dug].item ?? ''), isNew: dug === index };
    else if (step > 0 && step <= seen) look.print = turnAt(step);
    else if (step > walked && strength > 1) look.isDot = true;
    if (missed && same(missed.square, square)) look.call = 'retry';
    else if (isWay && strength > 1 && step === way.length - 1) look.call = 'look';
    else if (isWay && strength === 1 && step === (hasFriend && guide === 'arrows' ? nextEnd : walked)) look.call = 'look';
    else if (isGentle && isWay && step === nextEnd) look.call = 'glimmer';
    return look;
  };
  /** Where the feet on a square point to: they arrived with this step. */
  const turnAt = (step: number) => DEGREES[find.legs[legEnds(find.legs).findIndex((end) => end >= step)].to];

  const litSquare = missed?.square ?? (!isWay && (strength > 0 || isGentle || env.reveal) ? find.at : null);
  const lit = {
    column: litSquare?.x,
    row: litSquare && (missed || strength !== 1) ? litSquare.y : undefined,
    bands: strength > 0 && !missed,
  };
  const answer = missed && words.answerOf(missed.square);

  return (
    <div ref={stage} className="trs-stage" data-wide={isWide || undefined} style={{ '--panel': `${panel}px`, '--s': `${things}px`, '--card': `${card}px` } as CSSProperties}>
      <MapBoard
        round={round}
        unit={unit}
        isWide={isWide}
        words={words}
        lookOf={lookOf}
        lit={lit}
        focus={focus}
        friend={hasFriend ? { id: env.friend, at: way[Math.min(seen, way.length - 1)], hasFound: phase === 'found' || env.reveal } : null}
        onPress={press}
      >
        {answer && (
          <Caption key={missed.count} className={missed.square.y === 0 ? 'trs-answer trs-answer-low' : 'trs-answer'} style={{ '--x': missed.square.x, '--y': missed.square.y } as CSSProperties}>
            <bdi>{answer}</bdi>
          </Caption>
        )}
      </MapBoard>
      <div className="trs-panel trs-map-panel" data-upright={isWide || undefined} data-guide={guide}>
        {guide === 'compass' && <Rose />}
        <Cards
          key={index}
          round={round}
          find={find}
          words={words}
          walked={walked}
          hasArrows={strength > 0 || env.reveal}
          isLittle={env.difficulty === 1 && guide === 'arrows'}
          isOver={isOver}
          onListen={() => !env.paused && order()}
        />
        <span className="trs-chest" aria-hidden="true">
          {finds.map(({ item }, i) => (
            <span key={i} data-found={i < done || env.reveal || undefined} data-now={i === index || undefined}><Loot resource={env.resource(item ?? '')} isShadow={i >= done && !env.reveal} /></span>
          ))}
        </span>
      </div>
    </div>
  );
}

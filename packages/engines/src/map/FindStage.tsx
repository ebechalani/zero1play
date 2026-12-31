import { useEffect, useEffectEvent, useMemo, useState } from 'react';
import { useEnding, useMarks, type Size, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { usePlaces } from '../kit/match/places.ts';
import { Ask } from './Ask.tsx';
import { Board, type LandLook } from './Board.tsx';
import { Labels } from './Labels.tsx';
import { LandPiece } from './LandPiece.tsx';
import { boardFor, FINGER } from './layout.ts';
import type { LandRound } from './logic.ts';
import { outlineOf } from './maps.ts';
import { Hole, Window } from './marks.tsx';
import { labelsFor } from './naming.ts';
import { paintsFor } from './paints.ts';
import { isOcean, oceanAt, OCEANS, placeOf } from './plan.ts';
import { fontFor, isTiny, windowSize, within } from './spots.ts';
import { S } from './strings.ts';
import { told } from './told.ts';
import { useWords } from './words.ts';

/** Milliseconds until the question is heard: long enough to look at the map first. */
const BEGINNING = 500;

/** "Where is Lebanon?" One place after the other is looked for and touched. */
export function FindStage({ round: { map, ids, capitals, colours }, env, api, size }: { round: LandRound; env: StageEnv; api: StageApi; size: Size }) {
  const words = useWords();
  const small = Math.min(size.width, size.height);
  const { frame, bar, gap } = useMemo(() => boardFor(size, map, ids), [size, map, ids]);
  const [count, setCount] = useState(0);
  /** The next question waits until the last answer was heard. */
  const [heard, setHeard] = useState(0);
  const [used, setUsed] = useState(0);
  const [isAsked, setAsked] = useState(false);
  const marks = useMarks(env.speed);
  const isDone = count === ids.length;
  const now = env.reveal ? undefined : ids[count];
  useEnding(isDone, heard === ids.length, env, api);

  const ask = async () => {
    if (!now) return;
    setAsked(true);
    await api.say(words.question(map, now, capitals, words.spoken));
    setAsked(false);
  };
  const begin = useEffectEvent(() => void ask());
  const isOpen = !isDone && !env.paused && !env.reveal && heard === count;
  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(begin, BEGINNING / env.speed);
    return () => clearTimeout(timer);
  }, [isOpen, count, env.speed]);

  const font = fontFor(small, env.scale);
  const lens = windowSize(small, env.scale);
  const { land, lands } = outlineOf(map);
  const paint = paintsFor(map, ids.filter((id) => !isOcean(id)), (id) => land(id).tint);
  const isSmall = (id: string) => !isOcean(id) && isTiny(land(id).spot.r, frame.scale);
  const at = ([x, y]: readonly [number, number]) => ({ x: (x - frame.x) * frame.scale, y: (y - frame.y) * frame.scale });
  const spotOf = (id: string) => within(at(isOcean(id) ? OCEANS[id][0] : [placeOf(map, id)[0], placeOf(map, id)[1]]), frame, lens / 2 + 3);
  const isFound = (id: string) => env.reveal || ids.indexOf(id) < count && ids.includes(id);

  const choose = (id: string, element: Element | null) => {
    if (!now || env.paused || heard < count) return;
    const correct = id === now;
    api.attempt({ question: now, correct });
    if (!correct) {
      marks.flash(id, 'retry');
      void api.say(words.spoken(S.thatIs, { name: words.inSentence(map, id, capitals) }));
      return;
    }
    api.sparkle(element);
    setCount(count + 1);
    setUsed(env.hint);
    void told(api.say(words.spoken(S.isHere, { name: words.inSentence(map, id, capitals) })), env.speed).then(() => setHeard(count + 1));
  };
  /** Small lands are found with a finger beside them, too. */
  const touch = (point: { x: number; y: number }, touched: string | undefined, target: Element) => {
    const near = ids.filter(isSmall).map((id) => ({ id, way: Math.hypot(placeOf(map, id)[0] - point.x, placeOf(map, id)[1] - point.y) * frame.scale })).sort((a, b) => a.way - b.way)[0];
    const id = near && near.way < Math.max(FINGER, lens) / 2 ? near.id : touched === undefined && map === 'continents' && ids.some(isOcean) ? oceanAt(point) : touched;
    if (id) choose(id, id === near?.id || !touched ? document.querySelector(`[data-find="${id}"]`) ?? target : target);
    else if (now) api.sfx('bump');
  };

  const hint = isDone ? 0 : env.hint - used;
  const others = ids.filter((id) => id !== now && !isFound(id));
  const glows = hint < 1 || !now ? [] : [now, ...(hint > 1 ? [] : (others.length > 0 ? others : lands.map(({ id }) => id).filter((id) => id !== now)).slice(0, 1))];
  const look = (id: string): LandLook => {
    if (marks.of(id) === 'retry') return 'no';
    if (isFound(id)) return 'full';
    if (glows.includes(id)) return 'glow';
    return colours && ids.includes(id) ? 'full' : 'rest';
  };

  // What was found keeps its name, and a wrong one shows it for a moment.
  const wrong = [...lands.map(({ id }) => id), ...Object.keys(OCEANS)].filter((id) => marks.of(id) === 'retry');
  const named = [...wrong, ...ids.filter((id) => isFound(id) && !wrong.includes(id))];
  const labels = labelsFor(
    named.flatMap((id) => {
      const wish = { text: words.place(map, id, capitals), away: isOcean(id) ? 0 : lens / 2 + 2, isBeside: isSmall(id) };
      return isOcean(id) ? OCEANS[id].map((point, i) => ({ id: `${id}@${i}`, ...within(at(point), frame, lens / 2 + 3), ...wish })) : [{ id, ...spotOf(id), ...wish }];
    }),
    frame, font, ids.filter(isSmall).map((id) => ({ ...spotOf(id), r: lens / 2 })),
  );
  const targets = ids.map((id) => ({ id, ...spotOf(id) }));
  const keys = usePlaces(targets);
  return (
    <div className="mp-find" style={{ gap }}>
      <Ask text={now ? words.question(map, now, capitals, words.t) : words.t(env.reveal ? S.allShown : S.allFound)} style={{ height: bar }} isHeard={isAsked && isOpen} isDone={isDone} onPress={() => isOpen && void ask()} />
      <Board map={map} paint={paint} frame={frame} look={look} isArriving={!env.reducedMotion} onTap={(point, touched, event) => touch(point, touched, event.target as Element)}>
        {targets.map(({ id, x, y }, i) => (
          <span key={id} className="mp-findable" data-find={id} style={{ left: x - lens / 2, top: y - lens / 2, width: lens, height: lens }}>
            {isSmall(id) && (
              <Window size={lens} isFull={look(id) === 'full' || look(id) === 'no'} isHinted={glows.includes(id)}>
                {look(id) === 'full' || look(id) === 'no' ? <LandPiece map={map} id={id} paint={paint(id)} /> : <Hole map={map} id={id} />}
              </Window>
            )}
            {isOcean(id) && glows.includes(id) && <span className="mp-buoy" data-hint style={{ width: lens, height: lens }} />}
            {/* For keys and screen readers. Fingers touch the map itself. */}
            <button type="button" className="mp-key" aria-label={words.place(map, id, capitals)} aria-disabled={isFound(id) || undefined} onClick={(event) => !isFound(id) && choose(id, event.currentTarget)} {...keys.of(i)} />
          </span>
        ))}
        <Labels labels={labels} font={font} tone={(id) => (wrong.includes(id.split('@')[0]) ? 'no' : isOcean(id.split('@')[0]) ? 'sea' : undefined)} fresh={ids[count - 1]} />
      </Board>
    </div>
  );
}

import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from 'react';
import { FitText, heard, useEnding, useMarks, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { walkWithArrows } from '@zero1/engine-sdk/layout/arrows.ts';
import { useLocale } from '@zero1/i18n';
import { planRoom } from './layout.ts';
import type { OddConfig, OddRound } from './logic.ts';
import './odd-one-out.css';
import { Look, Place } from './Place.tsx';
import { Strip } from './Strip.tsx';
import { S } from './strings.ts';
import { useRiddle } from './useRiddle.ts';
import { useSounds } from './useSounds.ts';

/** Milliseconds: the right one hops, and everybody goes to a new place. */
const JOY = 700;
const LEAVING = 900;

/** Somebody plays with keys. Every round is a new stage, so this is remembered outside of it. */
let hasKeys = false;

/** `ask`, then the right one is `found`, the others come `together`, and the odd one says `bye`. */
type Phase = 'ask' | 'found' | 'together' | 'bye' | 'over';

export function Stage({ round, env, api }: StageProps<OddConfig, OddRound>) {
  const { t, dir } = useLocale();
  const stage = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(stage);
  const { things, odd, reason, question, sign } = useRiddle(round, env);
  const marks = useMarks(env.speed);
  const [phase, setPhase] = useState<Phase>('ask');
  /** Those that were touched and belong, before anybody stepped aside. */
  const [tried, setTried] = useState<readonly number[]>([]);
  const now = phase === 'ask' && env.reveal ? 'found' : phase;
  const isAsking = now === 'ask';
  useEnding(!isAsking && !env.reveal, phase === 'over', env, api);

  const isLoud = round.by === 'sound';
  const sounds = useSounds(things.map(({ resource }) => resource), isLoud && isAsking && !env.paused, env, api);

  const tell = useEffectEvent(async () => {
    api.announce(t(reason));
    await heard(api.say(reason), env.speed);
  });
  const { speed, reveal } = env;
  /** The sentence at the end is said once, also when somebody opens a menu in the middle of it. */
  const telling = useRef<Promise<void>>(undefined);
  const isResting = env.paused && !reveal;
  useEffect(() => {
    if (now === 'ask' || now === 'over' || isResting) return;
    let isGone = false;
    const goOn = (next: Phase) => !isGone && setPhase(next);
    // The shown solution stays as it is until the player goes on.
    if (now === 'together') void (telling.current ??= tell()).then(() => !reveal && goOn('bye'));
    const timer = now === 'together' ? undefined : setTimeout(goOn, (now === 'found' ? JOY : LEAVING) / speed, now === 'found' ? 'together' : 'over');
    return () => {
      isGone = true;
      clearTimeout(timer);
    };
  }, [now, speed, reveal, isResting]);

  const others = things.flatMap((_, i) => (i === odd ? [] : i));
  /** The second hint: one that belongs steps aside, best one that nobody has tried. */
  const aside = isAsking && env.hint > 1 ? (others.find((i) => !tried.includes(i)) ?? others[0]) : -1;
  const help = useEffectEvent(() => {
    if (!isAsking) return;
    sounds.stop();
    void api.say(env.hint === 1 ? question : S.aside);
  });
  useEffect(() => {
    if (env.hint > 0) help();
  }, [env.hint]);

  const isReady = width > 0;
  useEffect(() => {
    // What had the focus is gone with the last round. Whoever plays with keys goes on here.
    if (isReady && hasKeys && document.activeElement === document.body) stage.current!.querySelector<HTMLElement>('[data-thing] button')!.focus({ preventScroll: true });
  }, [isReady]);

  const choose = (index: number, tile: HTMLElement) => {
    if (!isAsking || env.paused || index === aside) return;
    const correct = index === odd;
    const { id, resource } = things[index];
    api.attempt({ question: 'odd', correct, resourceId: things[odd].resource?.id });
    if (correct) {
      api.sparkle(tile);
      return setPhase('found');
    }
    marks.flash(id, 'retry');
    if (env.hint < 2 && !tried.includes(index)) setTried([...tried, index]);
    if (!resource || sounds.heard !== null) return;
    void (isLoud ? api.playSound(resource) : api.sayResource(resource));
  };

  const room = isReady ? planRoom({ width, height, count: things.length, scale: env.scale, least: isLoud ? 72 : 54 }) : null;
  const areTogether = now === 'together' || now === 'bye' || now === 'over';
  const spotOf = (index: number) => {
    if (!areTogether) return room!.places[index];
    if (index !== odd) return room!.group[others.indexOf(index)];
    return now === 'together' ? room!.odd : { ...room!.odd, x: width + room!.size * 0.4 };
  };
  const moodOf = (index: number) => {
    if (areTogether) return index === odd ? 'waving' : 'cheering';
    return index === aside ? 'aside' : sounds.heard === index ? 'heard' : 'waiting';
  };
  const stateOf = (index: number) => {
    if (!isAsking) return index === odd ? 'correct' : 'idle';
    return index === aside ? 'disabled' : marks.of(things[index].id);
  };

  const box = ({ x, y, width, height }: { x: number; y: number; width: number; height: number }) => ({ left: x, top: y, width, height });
  return (
    <div
      ref={stage}
      className="odd-stage"
      dir="ltr"
      data-phase={now}
      data-calm={env.reducedMotion || undefined}
      style={{ '--z1-speed': env.speed } as CSSProperties}
      onKeyDownCapture={() => void (hasKeys = true)}
      onPointerDownCapture={() => void (hasKeys = false)}
    >
      {room && (
        <>
          <Strip room={room} sign={isAsking && env.hint > 0 ? sign : null} isHidden={!isAsking} sounds={isLoud ? { isHeard: sounds.heard !== null, again: sounds.again } : null} />
          <span className="odd-mat" data-shown={areTogether || undefined} style={{ ...box(room.mat), '--round': `${Math.min(room.mat.height, room.group[0].scale * room.size + 40) / 2}px` } as CSSProperties} />
          <div role="group" aria-label={t(S.things)} onKeyDown={walkWithArrows}>
            {things.map((thing, i) => (
              <Place
                key={thing.id}
                thing={thing}
                at={spotOf(i)}
                size={room.size}
                index={areTogether ? others.indexOf(i) : i}
                state={stateOf(i)}
                mood={moodOf(i)}
                word={env.showWords && thing.resource ? thing.label : undefined}
                onPress={(tile) => choose(i, tile)}
              />
            ))}
          </div>
          {/* A picture is drawn for its size, which takes a moment. So it waits here unseen, and the sentence never begins with a gap. */}
          <span className="odd-reason-sign odd-ready" style={{ '--h': `${room.caption.height}px` } as CSSProperties} aria-hidden="true"><Look {...sign} /></span>
          {areTogether && (
            <div className="odd-reason" style={{ ...box(room.caption), '--h': `${room.caption.height}px` } as CSSProperties}>
              <span className="odd-reason-label" dir={dir}>
                <span className="odd-reason-sign"><Look {...sign} /></span>
                <FitText>{t(reason)}</FitText>
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
}

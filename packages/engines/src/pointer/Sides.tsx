import { useEffect, useEffectEvent, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { Drawing } from '@zero1/art';
import { heard, Picture, useEnding, useLater, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Invite, useInvite } from './Invite.tsx';
import { noRepeat, useArrows } from './keys.ts';
import type { PointerConfig } from './logic.ts';
import { useSpokenHint } from './moments.ts';
import type { Side, SidesRound } from './plan.ts';
import './sides.css';
import { alongSlide, planSlides, type Box } from './slides.ts';
import { S } from './strings.ts';
import { MOUSE, PAW, PLATE, TUBS } from './toys.ts';

const SIDES: Side[] = ['left', 'right'];
const other = (side: Side): Side => (side === 'left' ? 'right' : 'left');
const place = ({ x, y, width, height }: Box): CSSProperties => ({ left: x, top: y, width, height });
/** Milliseconds: down the slide, a shake of the head, and the time the signs need to change places. */
const SLIDE = 620;
const SHAKE = 460;
const SWAP = 1100;

/** Things wait on a table. The left mouse button sends them down the left slide, the right button down the right one. */
export function Sides({ round, roundIndex, env, api }: Omit<StageProps<PointerConfig, SidesRound>, 'roundCount'>) {
  const { t, spoken, listOf } = useLocale();
  const root = useRef<HTMLDivElement>(null);
  const thing = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(root);
  const plan = planSlides(width, height, env.scale);

  const [index, setIndex] = useState(0);
  const [inside, setInside] = useState<Record<Side, string[]>>({ left: [], right: [] });
  const [down, setDown] = useState<Side | null>(null);
  const [deeds, setDeeds] = useState(0);
  const [misses, setMisses] = useState(0);
  const [isHeard, setIsHeard] = useState(false);
  /** Something is on its way, and a further click would hit the wrong thing. */
  const isBusy = useRef(false);
  /** The thing says no. */
  const shake = useRef<Animation>(undefined);
  /** Somebody clicked on the right basket with the left button. The hand shows them the other button. */
  const [isAsking, setIsAsking] = useState(false);
  const isInviting = useInvite(env, roundIndex === 0, deeds) || misses > 1 || isAsking;

  const now = round.things.at(index);
  const shown: Side | undefined = isAsking ? 'right' : now?.side;
  const isDone = index >= round.things.length;
  const isSwapped = round.swapAt !== null && index >= round.swapAt;
  const pause = 1 / env.speed;
  const { later, wait } = useLater(env.held);

  const waiting = useRef(0);
  const arrive = useEffectEvent(() => {
    waiting.current = index;
    if (isDone) return void heard(undefined, env.speed).then(() => later(() => setIsHeard(true), 0));
    const name = () => {
      const resource = env.resource(now!.id);
      if (resource) void api.sayResource(resource);
    };
    if (index === round.swapAt) {
      isBusy.current = true;
      later(() => (isBusy.current = false), env.reducedMotion ? 0 : SWAP * pause);
      api.sfx('whoosh');
      void api.say(S.swapped).then(() => later(() => waiting.current === index && name(), 0));
      return;
    }
    name();
  });
  useEffect(() => arrive(), [index]);
  useEffect(() => {
    if (!down) return;
    return later(() => setDown(null), 220);
  }, [down, deeds, later]);
  useSpokenHint(env.hint, () => {
    const resource = now && env.resource(now.id);
    if (resource) void api.say(spoken(now.side === 'left' ? S.goesLeft : S.goesRight, { name: spoken(resource.name) }));
  });

  const send = async (side: Side) => {
    if (env.paused || isBusy.current || !now) return;
    const isRight = side === now.side;
    // Whoever is quick to try the other button does not have to wait for the end of the shake. The same one again says nothing new.
    if (!isRight && shake.current?.playState === 'running') return;
    shake.current?.cancel();
    setDown(side);
    setIsAsking(false);
    setDeeds(deeds + 1);
    api.attempt({ question: `thing-${index}`, correct: isRight, resourceId: now.id });
    const start = plan.slides[side][0];
    const at = (share: number, tail = '') => {
      const [x, y] = alongSlide(plan.slides[side], share);
      return { transform: `translate(${x - start[0]}px, ${y - start[1]}px)${tail}` };
    };
    if (!isRight) {
      setMisses(misses + 1);
      const way = side === 'left' ? -1 : 1;
      if (!env.reducedMotion) {
        const lean = (share: number) => ({ transform: `translateX(${way * share * 100}%) rotate(${way * share * 40}deg)` });
        shake.current = thing.current?.animate([lean(0), lean(0.22), lean(0.1), lean(0.2), lean(-0.05), lean(0)], { duration: SHAKE * pause, easing: 'ease-in-out' });
      }
      return;
    }
    isBusy.current = true;
    if (!env.reducedMotion) {
      const turn = side === 'left' ? -1 : 1;
      const frames = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1].map((share) => at(share, ` rotate(${turn * share * 24}deg) scale(${1 - share * 0.5})`));
      await thing.current?.animate(frames, { duration: SLIDE * pause, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
    }
    // Ends here when the child has left in the meantime.
    await wait(0);
    isBusy.current = false;
    api.note(side === 'left' ? 60 : 67, { instrument: 'marimba', volume: 0.6 });
    setMisses(0);
    setInside({ ...inside, [side]: [...inside[side], now.id] });
    setIndex(index + 1);
  };

  const hop = () => {
    if (env.paused || isBusy.current) return;
    api.sfx('tap');
    if (!env.reducedMotion) thing.current?.animate([{ transform: 'none' }, { transform: 'translateY(-14%)' }, { transform: 'none' }], { duration: 320 * pause, easing: 'ease-out' });
  };
  /** The whole stage is the mouse pad. A finger has no buttons, so it presses the drawn mouse or a basket. */
  const click = (event: PointerEvent<HTMLElement>) => {
    const target = event.target as Element;
    const half = target.closest<HTMLElement>('[data-half]')?.dataset.half as Side | undefined;
    const tub = target.closest<HTMLElement>('[data-tub]')?.dataset.tub as Side | undefined;
    if (event.pointerType !== 'mouse') {
      if (half ?? tub) void send((half ?? tub)!);
      else hop();
    } else if (event.button === 2 || (event.button === 0 && event.ctrlKey)) void send('right');
    else if (event.button === 0 && !half && tub === 'right') {
      // The right basket with the wrong button: that is no wrong answer.
      if (now && !env.paused) setIsAsking(true);
      hop();
    } else if (event.button === 0) void send(half ?? 'left');
  };
  useEffect(() => {
    // Also beside the stage: a menu would frighten everybody who practises the right button.
    const stop = (event: Event) => event.preventDefault();
    window.addEventListener('contextmenu', stop);
    return () => window.removeEventListener('contextmenu', stop);
  }, []);
  useArrows(root, !env.paused);
  useEnding(isDone, isHeard, env, api);

  const names = (side: Side) => listOf(round.signs[isSwapped ? other(side) : side].map((id) => t(env.resource(id)?.name)));
  const path = (side: Side) => {
    const [a, b, c, d] = plan.slides[side];
    return `M${a}C${b} ${c} ${d}`;
  };
  const wideOf = plan.tubs.left.width;
  return (
    <div className="ptr-sides" dir="ltr" ref={root} style={{ '--speed': env.speed, '--tub': `${wideOf}px` } as CSSProperties} onPointerDown={click} {...noRepeat}>
      {width > 0 && (
        <>
          <svg className="ptr-slides" aria-hidden>
            {SIDES.map((side) => (
              <g key={side} className={`ptr-slide-${side}`} fill="none" strokeLinecap="round">
                <path d={path(side)} strokeWidth={wideOf * 0.3} transform={`translate(0 ${wideOf * 0.045})`} data-edge />
                <path d={path(side)} strokeWidth={wideOf * 0.3} />
                <path d={path(side)} strokeWidth={wideOf * 0.17} data-inside />
              </g>
            ))}
          </svg>
          {SIDES.map((side) => (
            <div key={side} className="ptr-tub" data-tub={side} role="img" aria-label={t(side === 'left' ? S.leftBasket : S.rightBasket, { names: names(side) })} style={place(plan.tubs[side])}>
              <span key={inside[side].length} className="ptr-tub-body" data-bounce={inside[side].length > 0 || undefined}>
                <Drawing svg={TUBS[side].back} />
                <span className="ptr-tub-things">
                  {inside[side].slice(-6).map((id, i, all) => (
                    <span key={inside[side].length - all.length + i} style={{ left: `${[50, 28, 72, 40, 62, 18][i]}%`, rotate: `${[4, -14, 13, -6, 9, -18][i]}deg` }}>
                      <Picture resource={env.resource(id)} alt="" />
                    </span>
                  ))}
                </span>
                <Drawing svg={TUBS[side].front} />
              </span>
            </div>
          ))}
          {SIDES.map((group) => {
            const box = plan.tubs[isSwapped ? other(group) : group];
            return (
              <span key={group} className="ptr-sign" data-count={round.signs[group].length} data-swapped={isSwapped || undefined} style={{ transform: `translate(${box.x + box.width / 2}px, ${box.y + box.height * 0.61}px)` }}>
                <span>
                  {round.signs[group].map((id) => (
                    <Picture key={id} resource={env.resource(id)} alt="" />
                  ))}
                </span>
              </span>
            );
          })}
          <Drawing className="ptr-plate" svg={PLATE} style={place(plan.plate)} />
          {now && (
            <div key={index} className="ptr-thing" data-thing={index} data-side={now.side} ref={thing} style={place(plan.thing)}>
              <Picture resource={env.resource(now.id)} />
            </div>
          )}
          <div className="ptr-mouse" role="group" aria-label={t(S.mouse)} style={place(plan.mouse)}>
            <Drawing svg={MOUSE.body} />
            {SIDES.map((side) => (
              <button
                key={side}
                type="button"
                data-half={side}
                data-choice
                data-down={down === side || undefined}
                data-glow={(isInviting && shown === side) || undefined}
                aria-label={t(side === 'left' ? S.left : S.right)}
                onClick={(event) => event.detail === 0 && void send(side)}
              >
                <Drawing svg={MOUSE[side]} />
                <Drawing className="ptr-paw" svg={PAW} />
              </button>
            ))}
            <Drawing className="ptr-wheel" svg={MOUSE.wheel} />
            {isInviting && now && <Invite gesture="tap" size={plan.mouse.width * 0.56} style={{ left: shown === 'left' ? '27%' : '73%', top: '38%' }} />}
          </div>
        </>
      )}
    </div>
  );
}

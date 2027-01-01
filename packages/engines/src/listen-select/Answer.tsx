import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import type { Resource } from '@zero1/core';
import { Picture, useLater, useStageSize, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { usePen } from './letters.ts';
import type { Listening } from './listening.ts';
import { HANG, planAnswer } from './room.ts';
import { Toy } from './Toy.tsx';

/** Milliseconds. */
const FLIGHT = 560;
/** The picture as a share of the ring. Its corners reach over the rim, so that it seems to look out of the hole. */
const PICTURE = 0.66;

interface AnswerProps {
  resource: Resource | undefined;
  /** Where the toy and the picture come from. */
  toy: RefObject<HTMLElement | null>;
  picture(): Element | null | undefined;
  env: Pick<StageEnv, 'speed' | 'reducedMotion' | 'scale' | 'held'>;
  api: Pick<StageApi, 'sfx'>;
  listening: Pick<Listening, 'isHeard' | 'tell' | 'hush'>;
  /** The name was said. */
  onTold(): void;
}

/**
 * The toy knows the answer: it comes to the middle, the picture jumps into its ring, and
 * the name is said and written below.
 */
export function Answer({ resource, toy, picture, env, api, listening, onTold }: AnswerProps) {
  const { t } = useLocale();
  const room = useRef<HTMLDivElement>(null);
  const bigToy = useRef<HTMLDivElement>(null);
  const bigPicture = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(room);
  const capsuleFor = usePen();
  const [hasLanded, setLanded] = useState(false);
  const name = t(resource?.name);
  const plan = useMemo(
    () => (width > 0 ? planAnswer({ width, height, scale: env.scale }, (letters) => [capsuleFor([name], letters, 1), capsuleFor([name], letters, 2)]) : null),
    [width, height, env.scale, name, capsuleFor],
  );
  const { speed, reducedMotion, held } = env;
  const { later } = useLater(held);

  const isThere = plan !== null;
  const takeOff = useEffectEvent(() => {
    fly(bigToy.current!, toy.current, FLIGHT / speed);
    fly(bigPicture.current!, picture(), FLIGHT / speed);
  });
  useLayoutEffect(() => {
    if (isThere && !reducedMotion) takeOff();
  }, [isThere, reducedMotion]);

  const land = useEffectEvent(() => {
    setLanded(true);
    api.sfx('drop');
  });
  useEffect(() => later(land, reducedMotion ? 0 : FLIGHT / speed), [later, reducedMotion, speed]);

  // A menu has a voice of its own. Whoever opens it in the middle of the name hears the name once more afterwards.
  const [isTold, setTold] = useState(false);
  const tell = useEffectEvent(async (isGone: () => boolean) => {
    await listening.tell();
    if (isGone()) return;
    setTold(true);
    onTold();
  });
  useEffect(() => {
    if (!hasLanded || isTold || held) return;
    let isGone = false;
    void tell(() => isGone);
    return () => {
      isGone = true;
    };
  }, [hasLanded, isTold, held]);
  useEffect(() => {
    if (held) listening.hush();
  }, [held, listening.hush]);

  return (
    <div ref={room} className="ls-answer" data-landed={hasLanded || undefined} aria-hidden>
      {plan && (
        <div className="ls-answer-both" style={{ width: plan.ring, height: plan.ring + plan.foot.height * HANG }}>
          <div ref={bigToy} style={{ height: plan.ring }}>
            <Toy size={plan.ring} foot={plan.foot} word={name} isHeard={listening.isHeard}>
              <span className="ls-screen" />
            </Toy>
          </div>
          <div ref={bigPicture} className="ls-answer-picture" style={{ width: plan.ring * PICTURE, height: plan.ring * PICTURE, inset: plan.ring * (0.5 - PICTURE / 2) }}>
            <Picture resource={resource} alt="" />
          </div>
        </div>
      )}
    </div>
  );
}

/** Lets something arrive from where another thing is. */
function fly(element: HTMLElement, from: Element | null | undefined, duration: number) {
  if (!from) return;
  const [a, b] = [from.getBoundingClientRect(), element.getBoundingClientRect()];
  // Somebody may show the whole stage smaller or bigger.
  const zoom = b.width / element.offsetWidth || 1;
  const [x, y] = [(a.left + a.width / 2 - b.left - b.width / 2) / zoom, (a.top + a.height / 2 - b.top - b.height / 2) / zoom];
  element.animate([{ transform: `translate(${x}px, ${y}px) scale(${a.width / b.width})` }, { transform: 'none' }], { duration, easing: 'cubic-bezier(0.3, 1.25, 0.5, 1)' });
}

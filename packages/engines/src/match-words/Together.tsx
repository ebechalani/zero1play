import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import type { Resource } from '@zero1/core';
import { heard, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { planPair, useRoom } from './room.ts';
import { ReadingLine, Word, Zero } from './things.tsx';

/** Milliseconds. */
const FLIGHT = 520;

export interface TogetherProps {
  resource: Resource | undefined;
  /** Where the two come from. */
  picture: RefObject<HTMLElement | null>;
  word: RefObject<HTMLElement | null>;
  env: Pick<StageEnv, 'speed' | 'reducedMotion' | 'scale' | 'reveal'>;
  api: Pick<StageApi, 'sayResource' | 'sfx'>;
  /** The word was said. */
  onHeard(): void;
}

/**
 * The moment in which reading is learned. The picture and its word come together in the
 * middle of the stage, the Zero on top of the One, and the word is said while a little
 * ball rolls below its letters.
 */
export function Together({ resource, picture, word, env, api, onHeard }: TogetherProps) {
  const { t } = useLocale();
  const room = useRef<HTMLDivElement>(null);
  const zero = useRef<HTMLDivElement>(null);
  const one = useRef<HTMLDivElement>(null);
  const [isReading, setReading] = useState(false);
  const size = useRoom(room);
  const name = t(resource?.name);
  const pair = planPair(size, env.scale, name);
  const { speed, reducedMotion } = env;

  const isThere = pair.picture > 0;
  useLayoutEffect(() => {
    if (!isThere || reducedMotion) return;
    fly(zero.current!, picture.current!, FLIGHT / speed);
    fly(one.current!, word.current!, FLIGHT / speed);
    // They fly once, when they appear.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isThere]);

  const latest = useRef(onHeard);
  useLayoutEffect(() => {
    latest.current = onHeard;
  });
  useEffect(() => {
    let isGone = false;
    const meet = setTimeout(async () => {
      setReading(true);
      api.sfx('drop');
      await heard(resource && api.sayResource(resource), speed);
      if (!isGone) latest.current();
    }, reducedMotion ? 0 : FLIGHT / speed);
    return () => {
      isGone = true;
      clearTimeout(meet);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div ref={room} className="mw-together" data-reading={isReading || undefined} aria-hidden>
      {isThere && (
        <div className="mw-pair" style={{ '--z1-speed': speed } as CSSProperties}>
          <i className="mw-glow" />
          <div ref={zero} style={{ '--piece-w': `${pair.picture}px` } as CSSProperties}>
            <Zero resource={resource} />
          </div>
          <div ref={one} className="mw-foot" style={{ '--piece-w': `${pair.word.width}px`, '--piece-h': `${pair.word.height}px`, marginTop: -pair.overlap } as CSSProperties}>
            <Word text={name} state={isReading ? 'correct' : 'idle'}>
              {isReading && <ReadingLine speed={speed} />}
            </Word>
          </div>
        </div>
      )}
    </div>
  );
}

/** Lets something arrive from where another thing is. */
function fly(element: HTMLElement, from: HTMLElement, duration: number) {
  const [a, b] = [from.getBoundingClientRect(), element.getBoundingClientRect()];
  // Somebody may show the whole stage smaller or bigger.
  const zoom = b.width / element.offsetWidth || 1;
  const [x, y] = [(a.left + a.width / 2 - b.left - b.width / 2) / zoom, (a.top + a.height / 2 - b.top - b.height / 2) / zoom];
  element.animate([{ transform: `translate(${x}px, ${y}px) scale(${a.height / b.height})` }, { transform: 'none' }], { duration, easing: 'cubic-bezier(0.3, 1.25, 0.5, 1)' });
}

// The picture dictionary: a big picture on one page, its word on the other.
import { useEffect, useEffectEvent, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useAudio } from '@zero1/audio';
import type { Lang } from '@zero1/core';
import { FitText, Picture, usePress, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { Icon } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { nameIn } from './asks.ts';
import { S } from './strings.ts';
import type { Telling } from './telling.ts';
import { Trail } from './Trail.tsx';

export interface BookProps {
  things: readonly string[];
  second: Lang | null;
  visited: ReadonlySet<string>;
  isHelped: boolean;
  telling: Telling;
  env: StageEnv;
  api: StageApi;
  onVisit(id: string): void;
  onEnd(): void;
}

/** Pixels a finger has to travel before it turns a page. */
const SWIPE = 44;

export function Book({ things, second, visited, isHelped, telling, env, api, onVisit, onEnd }: BookProps) {
  const { t, n, listOf, dir } = useLocale();
  const audio = useAudio();
  const book = useRef<HTMLDivElement>(null);
  const from = useRef<number | null>(null);
  const [page, setPage] = useState(0);
  const id = things[page];
  const thing = env.resource(id);
  const foreign = second ? nameIn(thing, second) : '';
  const isActive = !env.paused && !env.reveal;
  /** To the next page the leaf moves against the direction of reading. */
  const forward = dir === 'rtl' ? 1 : -1;

  const tell = () => {
    if (!thing) return;
    void telling.tell(
      // The instruction is heard to its end first.
      () => api.say(''),
      () => api.sayResource(thing),
      ...(second && foreign ? [() => audio.say(foreign, second)] : []),
      ...(thing.sounds.length > 0 ? [() => api.playSound(thing)] : []),
    );
  };
  const show = useEffectEvent(() => {
    onVisit(id);
    api.announce(listOf([t(thing?.name), foreign].filter((name) => !!name)));
    tell();
  });
  useEffect(() => {
    if (!env.paused) show();
  }, [page, env.paused]);

  const turn = (by: 1 | -1) => {
    if (!isActive) return;
    if (page + by === things.length) return onEnd();
    if (page + by < 0) return void (!env.reducedMotion && book.current?.animate([{ transform: 'none' }, { transform: `translateX(${forward * -10}px)` }, { transform: 'none' }], { duration: 200 }));
    telling.stop();
    api.sfx('flip');
    setPage(page + by);
    if (!env.reducedMotion) {
      const way = forward * by;
      book.current?.querySelectorAll('.di-leaf-in').forEach((leaf) => leaf.animate([{ transform: `translateX(${way * -18}%) rotate(${way * -3}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300 / env.speed, easing: 'cubic-bezier(0.3, 1.2, 0.6, 1)' }));
    }
  };
  const keys = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    turn((event.key === 'ArrowRight') === (dir === 'ltr') ? 1 : -1);
  };
  const release = ({ clientX }: PointerEvent) => {
    const way = from.current === null ? 0 : clientX - from.current;
    from.current = null;
    if (Math.abs(way) >= SWIPE) turn(Math.sign(way) === forward ? 1 : -1);
  };
  const again = usePress(() => isActive && tell());

  return (
    <div className="di-stage" data-topic="words" onKeyDown={keys}>
      <div className="di-place di-reading" onPointerDown={({ clientX }) => void (from.current = clientX)} onPointerUp={release} onPointerCancel={() => void (from.current = null)}>
        <div ref={book} className="di-book">
          <button type="button" className="di-page" data-side="picture" aria-label={`${t(thing?.name)}. ${t(S.again)}`} {...again}>
            <span className="di-leaf-in">
              <Picture resource={thing} alt="" />
            </span>
          </button>
          <div className="di-page" data-side="word">
            <div className="di-leaf-in">
              <FitText className="di-word">{t(thing?.name)}</FitText>
              {second && foreign && (
                <span className="di-foreign" lang={second} dir={second === 'ar' ? 'rtl' : 'ltr'}>
                  <FitText className="di-word">{foreign}</FitText>
                </span>
              )}
              <span className="di-ear" data-telling={telling.isTelling || undefined} aria-hidden="true">
                <Icon name="sound" />
              </span>
            </div>
            <span className="di-number" aria-hidden="true">{n(page + 1)}</span>
          </div>
        </div>
      </div>
      <Trail things={things} visited={visited} isWhole={things.every((one) => visited.has(one))} isHelped={isHelped} pages={{ onBack: () => turn(-1), isFirst: page === 0, isLast: page === things.length - 1 }} onNext={() => turn(1)} />
    </div>
  );
}

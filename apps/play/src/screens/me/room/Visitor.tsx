import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import type { IconName } from '@zero1/art';
import type { Expression } from '@zero1/core';
import { CharacterView } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { SpeechBubble, ToyButton } from '@zero1/ui';
import { AwaitedPicture } from './Awaited.tsx';
import { makeWay } from './bubble.ts';
import type { Point } from './placing.ts';
import { hopFrom } from './reactions.ts';
import { follow } from './units.ts';
import type { RewardState } from './useRewards.ts';

export interface Remark {
  text: string;
  /** The same for the voice, with all vowel marks. */
  spoken: string;
  expression: Expression;
  /** The present it talks about. */
  present?: RewardState;
  /** Something to do about it. */
  action?: { label: string; icon: IconName; run(origin: Element): void };
}

export interface VisitorProps {
  /** Zero, One, or another character. */
  id: string;
  name: string;
  at: Point;
  depth: number;
  view: RefObject<HTMLElement | null>;
  /** What it says at the moment. Null when it is quiet. */
  remark: Remark | null;
  talking: boolean;
  onArrive(): void;
  onAsk(): void;
  onRepeat(): void;
  /** Said and read. The bubble goes away and shows the room again. */
  onQuiet(): void;
}

/** The companion comes by, stands next to the child and has something to tell. */
export function Visitor({ id, name, at, depth, view, remark, talking, onArrive, onAsk, onRepeat, onQuiet }: VisitorProps) {
  const { dir } = useLocale();
  const figure = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLButtonElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const [isWalking, setWalking] = useState(true);
  const hasArrived = useRef(false);
  const was = useRef(at);

  useLayoutEffect(() => {
    // At first it comes from the nearer side of the room.
    const from = hasArrived.current ? was.current : { x: at.x < 800 ? at.x - 700 : at.x + 700, y: at.y };
    was.current = at;
    const unit = body.current!.offsetWidth / 200;
    const time = hopFrom(figure.current!, (from.x - at.x) * unit, (from.y - at.y) * unit, 14 * unit);
    if (hasArrived.current) return;
    const timer = setTimeout(() => {
      hasArrived.current = true;
      setWalking(false);
      onArrive();
    }, time);
    return () => clearTimeout(timer);
    // Only a new place makes it walk.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at]);

  useEffect(() => {
    const box = bubble.current;
    const frame = view.current;
    if (!box || !frame) return;
    const words = box.firstElementChild as HTMLElement;
    const move = (shift: number, sink: number) => {
      box.style.setProperty('--shift', `${shift}px`);
      box.style.setProperty('--sink', `${sink}px`);
    };
    const place = () => {
      move(0, 0);
      const { top, bottom, left, right } = box.getBoundingClientRect();
      // The words stand in the middle of their box. Their own rectangle is still growing when they have just come.
      const side = (right - left - words.offsetWidth) / 2;
      const { shift, sink } = makeWay(
        { top, bottom, left: left + side, right: right - side },
        {
          view: frame.getBoundingClientRect(),
          sign: frame.querySelector('.room-name')!.getBoundingClientRect(),
          home: frame.closest('.room-stage')!.querySelector('.room-head button')!.getBoundingClientRect(),
        },
      );
      move(shift, sink);
    };
    place();
    return follow(frame, place, words);
  }, [view, remark, at, isWalking]);

  useEffect(() => {
    if (!remark || talking || isWalking) return;
    const timer = setInterval(() => {
      if (!bubble.current?.matches(':hover, :focus-within')) onQuiet();
    }, 5000 + remark.text.length * 70);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only new words start the time again
  }, [remark, talking, isWalking]);

  const place = { '--x': at.x, '--y': at.y } as CSSProperties;
  return (
    <>
      <div className="room-figure" ref={figure} style={{ ...place, zIndex: depth }}>
        <button type="button" className="room-visitor" ref={body} aria-label={name} onClick={onAsk}>
          <CharacterView id={id} expression={isWalking ? 'walking' : talking && remark ? remark.expression : 'idle'} talking={talking} />
        </button>
      </div>
      {remark && !isWalking && (
        // In front of everything, also of the dusk. Touched, it makes way for the room.
        <div className="room-figure room-words" style={place}>
          <div className="room-bubble" ref={bubble} dir={dir} onClick={(event) => !(event.target as Element).closest('button') && onQuiet()}>
            <SpeechBubble tail="bottom" speaking={talking} onListen={onRepeat} live>
              {remark.present && <AwaitedPicture state={remark.present} />}
              <span className="room-bubble-words">{remark.text}</span>
              {remark.action && (
                <ToyButton color="yellow" icon={remark.action.icon} className="room-bubble-go" onClick={(event) => remark.action!.run(event.currentTarget)}>
                  {remark.action.label}
                </ToyButton>
              )}
            </SpeechBubble>
          </div>
        </div>
      )}
    </>
  );
}

// Fingers, the mouse and keys: whoever shoots, and in a game for two also whoever keeps the goal.
import { useEffect, useEffectEvent, useRef, type PointerEvent, type RefObject } from 'react';
import { aimOfDrag, aimOfTap, firstAim, PULL, turnAim, wayOfDrag, type Way } from './aiming.ts';
import { distance, type Aim, type Pitch, type Spot } from './pitch.ts';
import { toPitch, type Place } from './place.ts';

/** What is being aimed right now. */
export interface Aiming {
  aim: Aim;
  /** Length of the rubber band. */
  pull: number;
  by: 'finger' | 'keys';
}

interface Finger {
  role: 'shoot' | 'keep';
  /** The ball was ready for it. Whoever takes hold while it still rolls gets it as soon as it has come to rest. */
  hasBall: boolean;
  start: Spot;
  way: Way | null;
}

interface AimingOptions {
  place: Place;
  pitch: Pitch;
  /** False while somebody else is at work, or the game is paused. */
  isOn: boolean;
  /** A second child moves the keeper. */
  forTwo: boolean;
  /** Brings an aim close to a good one, when help was asked for. */
  improve(aim: Aim, by: Aiming['by']): Aim;
  /** Gets the ball ready. False while it still rolls. */
  onBegin(): boolean;
  onAim(aiming: Aiming | null): void;
  onShoot(aim: Aim): void;
  /** Where the keeper should go: a place on the pitch, or a direction for as long as a key is held. */
  onKeeper(wish: { x: number } | { go: -1 | 0 | 1 }): void;
  /** Every touch, anywhere. In pixels of the stage. */
  onTouch(spot: Spot): void;
}

const ORIGIN: Spot = { x: 0, y: 0 };
/** Degrees and tenths of the strength. */
const KEYS: Partial<Record<string, [number, number]>> = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
/** For the left hand of somebody who sits beside the shooter. On a French keyboard the A is where others have the Q. */
const KEEPER_KEYS: Partial<Record<string, -1 | 1>> = { KeyA: -1, KeyQ: -1, KeyD: 1 };

export function useAiming(board: RefObject<HTMLElement | null>, options: AimingOptions) {
  const { place, pitch, isOn, forTwo } = options;
  const fingers = useRef(new Map<number, Finger>());
  const aiming = useRef<Aiming | null>(null);

  const show = (next: Aiming | null) => {
    aiming.current = next;
    options.onAim(next);
  };
  const shoot = (aim: Aim) => {
    show(null);
    options.onShoot(aim);
  };
  const spotOf = ({ clientX, clientY }: PointerEvent): { pixels: Spot; spot: Spot } => {
    const { left, top } = board.current!.getBoundingClientRect();
    const pixels = { x: clientX - left, y: clientY - top };
    return { pixels, spot: toPitch(place, pixels) };
  };
  const isKeepers = ({ x, y }: Spot) => forTwo && y < 1.75 && Math.abs(x - pitch.goal.x) < pitch.goal.width / 2 + 1;

  const cancel = useEffectEvent(() => {
    fingers.current.clear();
    if (aiming.current) show(null);
  });
  useEffect(() => {
    if (!isOn) cancel();
  }, [isOn]);

  const press = useEffectEvent((event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey || !isOn) return;
    const { target, key, code } = event;
    const go = KEEPER_KEYS[code];
    if (forTwo && go) return options.onKeeper({ go });
    if (target !== board.current && target !== document.body) return;
    const turn = KEYS[key];
    const isKick = key === 'Enter' || key === ' ';
    if (!turn && !isKick) return;
    event.preventDefault();
    if ((event.repeat && isKick) || !options.onBegin()) return;
    const now = aiming.current?.aim ?? firstAim(pitch);
    if (isKick) return shoot(options.improve(now, 'keys'));
    // The first press only shows the arrow. Holding Shift turns it a little at a time.
    const [degrees, power] = aiming.current ? turn! : [0, 0];
    show({ aim: turnAim(pitch, now, event.shiftKey ? degrees / 3 : degrees, power), pull: 0, by: 'keys' });
  });
  const release = useEffectEvent(({ code }: KeyboardEvent) => {
    if (forTwo && KEEPER_KEYS[code]) options.onKeeper({ go: 0 });
  });
  /** Nobody hears of a key that is let go in another window. */
  const leave = useEffectEvent(() => {
    if (forTwo) options.onKeeper({ go: 0 });
  });
  useEffect(() => {
    window.addEventListener('keydown', press);
    window.addEventListener('keyup', release);
    window.addEventListener('blur', leave);
    return () => {
      window.removeEventListener('blur', leave);
      window.removeEventListener('keydown', press);
      window.removeEventListener('keyup', release);
    };
  }, []);

  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (!isOn || event.button > 0) return;
      const { pixels, spot } = spotOf(event);
      options.onTouch(pixels);
      const role = isKeepers(spot) ? 'keep' : 'shoot';
      if (role === 'keep') options.onKeeper({ x: spot.x });
      else if ([...fingers.current.values()].some((finger) => finger.role === 'shoot')) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      fingers.current.set(event.pointerId, { role, hasBall: role === 'shoot' && options.onBegin(), start: spot, way: null });
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const finger = fingers.current.get(event.pointerId);
      if (!finger) return;
      const { spot } = spotOf(event);
      if (finger.role === 'keep') return options.onKeeper({ x: spot.x });
      finger.hasBall ||= options.onBegin();
      if (!finger.hasBall) return;
      const drag = { x: spot.x - finger.start.x, y: spot.y - finger.start.y };
      const length = distance(ORIGIN, drag);
      if (length < PULL.least) {
        if (finger.way) show(null);
        return;
      }
      finger.way ??= wayOfDrag(drag);
      show({ aim: options.improve(aimOfDrag(pitch, drag, finger.way), 'finger'), pull: finger.way === 'pull' ? length : 0, by: 'finger' });
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      const finger = fingers.current.get(event.pointerId);
      if (!finger) return;
      fingers.current.delete(event.pointerId);
      if (finger.role === 'keep' || !finger.hasBall) return;
      if (aiming.current?.by === 'finger') shoot(aiming.current.aim);
      // A finger that came back to where it began has changed its mind. One that never left has tapped.
      else if (!finger.way && distance(finger.start, pitch.ball) > 0.8) shoot(options.improve(aimOfTap(pitch, finger.start), 'finger'));
    },
    onPointerCancel(event: PointerEvent<HTMLElement>) {
      const finger = fingers.current.get(event.pointerId);
      fingers.current.delete(event.pointerId);
      if (finger?.role === 'shoot') show(null);
    },
  };
}

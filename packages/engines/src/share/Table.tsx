// The table with everything on it. Both games use it: things are dealt out by hand, or as a check.
import { useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Resource } from '@zero1/core';
import { DragPiece, DropTarget, Picture, UNKNOWN, usePress, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Friend, FriendPaints, LOOKS, Paws, type Mood } from './Friend.tsx';
import { fitThings, heap, inGroups, insideOf, inRows, type Box, type Spot, type TablePlan } from './layout.ts';
import type { ShareRound } from './logic.ts';
import { JAR_ROOM, JarBack, JarFront } from './Jar.tsx';
import { at, type Laid, type Place } from './sharing.ts';
import { NAMES, S } from './strings.ts';

export const placeAt = ({ x, y, width, height }: Box): CSSProperties => ({ left: x, top: y, width, height });
export const targetId = (place: Place) => (typeof place === 'number' ? `plate${place}` : place);
export const placeOfTarget = (id: string): Place => (id === 'jar' || id === 'platter' ? id : Number(id.slice(5)));
export const thingId = (thing: number) => `t${thing}`;
export const thingOf = (id: string) => Number(id.slice(1));

/** How much wider than high the sign with a wish is. */
const SIGN_SHAPE = 1.9;

const shifted = (box: Box, { x, y }: { x: number; y: number }): Box => ({ ...box, x: box.x + x, y: box.y + y });

export interface TableProps {
  round: ShareRound;
  env: StageEnv;
  plan: TablePlan;
  laid: Laid;
  isActive: boolean;
  mood: Mood;
  /** Who looks at whose plate. */
  envied: { by: number[]; plate: number } | null;
  /** The number on the plates and on the jar, or a question mark. */
  signOf(place: Place): ReactNode;
  /** So many empty places can be seen on a plate. */
  slotsOf?(plate: number): number;
  /** A plate or the jar that asks for something. */
  calls?(place: Place): 'softly' | 'loudly' | undefined;
  /** Something should be taken back from here. */
  callsBack?(place: Place): boolean;
  /** Without these the table is only there to look at. */
  give?(place: Place): void;
  takeBack?(place: Place): void;
  /** A button for that would be too much on every plate all the time. */
  hasBack?(place: Place): boolean;
  sayWish?(): void;
  /** Where nothing can be given, a friend who is touched says hello. */
  greet?(plate: number): void;
  /** A big question mark: how many belong here? */
  asks?: 'plates' | 'jar';
  /** On the platter the things stand in groups, one for each friend. */
  isGrouped?: boolean;
  /** Grows whenever the things on the platter should shake their heads. */
  shakes?: number;
  /** The first thing on the platter shows that it can be taken. */
  isInviting?: boolean;
}

export function Table({ round, env, plan, laid, isActive, mood, envied, signOf, slotsOf, calls, callsBack, give, takeBack, hasBack, sayWish, greet, asks, isGrouped = false, shakes = 0, isInviting = false }: TableProps) {
  const { t, n } = useLocale();
  const { friends, count, seed, wish } = round;
  const { seat, seats, tables, platter, jar } = plan;
  const resource = env.resource(round.resourceId);
  const name = t(resource?.name) || t(S.thing);
  const largest = seat.friend * 0.5;

  const signSize = Math.max(32, Math.min(70, seat.friend * 0.38));
  const right = Math.max(...tables.map((table) => table.x + table.width));
  /** A wish hangs beside the face, on the side where there is room for it, and never so far away that it could be the neighbour’s. */
  const wishAt = (i: number) => {
    const [middle, wide] = [seat.plate.x + seat.plate.width / 2, signSize * SIGN_SHAPE];
    const away = Math.min(seat.friend * 0.34, seats[i].width - middle - wide * 0.8);
    const isLeft = seats[i].x + middle + away + wide > right;
    return { isLeft, style: { top: seat.plate.y - signSize * 0.78, [isLeft ? 'right' : 'left']: middle + away } };
  };

  const [hellos, setHellos] = useState<readonly number[]>(() => friends.map(() => 0));
  const sayHello = (i: number) => {
    setHellos(hellos.with(i, hellos[i] + 1));
    greet?.(i);
  };

  const thingsBox = useRef<HTMLDivElement>(null);
  const shake = useEffectEvent(() => {
    if (env.reducedMotion) return;
    for (const body of thingsBox.current!.querySelectorAll('[data-on="platter"]')) body.animate([0, -9, 8, -6, 0].map((x) => ({ transform: `translateX(${x}%)` })), { duration: 420 / env.speed });
  });
  useEffect(() => {
    if (shakes > 0) shake();
  }, [shakes]);

  const onPlatter = useMemo(() => {
    const room = shifted(insideOf(platter, 'platter'), platter);
    return isGrouped ? inGroups(count, friends.length, room, largest * 1.2) : { ...heap(count, room, largest * 1.2, seed), groups: [] };
  }, [platter, count, friends.length, seed, isGrouped, largest]);

  /* Things have the same size on all plates, so the plates can be compared. */
  const inside = insideOf(seat.plate, 'plate');
  const slots = friends.map((_, i) => Math.max(laid.plates[i].length, slotsOf?.(i) ?? 0));
  const fit = fitThings(Math.max(4, ...round.shares, ...slots), inside, largest);
  const spotsOn = (plate: number) => inRows(slots[plate], shifted(shifted(inside, seat.plate), seats[plate]), fit);
  const jarBox = jar && jarIn(jar);
  const inJar = jarBox && heap(laid.jar.length, { x: jarBox.x + jarBox.width * JAR_ROOM.x, y: jarBox.y + jarBox.height * JAR_ROOM.y, width: jarBox.width * JAR_ROOM.width, height: jarBox.height * JAR_ROOM.height }, jarBox.width * 0.42, seed);

  const things: { thing: number; spot: Spot; size: number; place: Place }[] = [
    ...laid.platter.map((thing) => ({ thing, spot: onPlatter.spots[thing], size: onPlatter.size, place: 'platter' as const })),
    ...laid.plates.flatMap((plate, i) => {
      const spots = spotsOn(i);
      return plate.map((thing, k) => ({ thing, spot: spots[k], size: fit.size * 0.96, place: i }));
    }),
    ...laid.jar.map((thing, k) => ({ thing, spot: inJar!.spots[k], size: inJar!.size, place: 'jar' as const })),
  ];
  // The same order all the time, so that nothing has to be built again when it moves.
  things.sort((a, b) => a.thing - b.thing);

  /** How a friend looks along the table, or down at the things. */
  const lookOf = (i: number): readonly [number, number] => {
    if (!envied) return [0, 0.8];
    const [from, to] = [seats[i], seats[envied.plate]];
    if (i === envied.plate) return [0, 1];
    return [Math.sign(Math.round(to.x - from.x)), to.y > from.y ? 0.9 : to.y < from.y ? -0.9 : 0.35];
  };

  return (
    <div className="share-table" dir="ltr">
      <FriendPaints friends={friends} />
      {tables.map((table, i) => <span key={i} className="share-board" style={{ ...placeAt(table), '--edge': `${seat.edge}px` } as CSSProperties} />)}

      {friends.map((friend, i) => {
        const who = t(NAMES[friend]);
        const own = wish?.friend === i ? wish : null;
        const have = laid.plates[i].length;
        return (
          <DropTarget
            key={friend}
            id={targetId(i)}
            label={t(S.plateOf, { friend: who })}
            accepts={(id) => !at(laid, i).includes(thingOf(id))}
            className="share-seat"
            onPointerDown={greet && (() => sayHello(i))}
            data-calls={calls?.(i)}
            style={{ ...placeAt(seats[i]), '--friend': `${seat.friend}px` } as CSSProperties}
          >
            <Hopping count={have} hellos={hellos[i]} speed={env.speed} isCalm={env.reducedMotion} blinks={env.paused ? null : i} className="share-friend" style={{ bottom: seats[i].height - seat.plate.y - seat.friend * 0.12, '--turn': i, scale: own?.kind === 'fewer' ? 0.84 : own?.kind === 'more' ? 0.9 : undefined } as CSSProperties}>
              <Friend id={friend} look={lookOf(i)} mood={mood === 'calm' && envied?.by.includes(i) ? 'curious' : mood} hasHat={own?.kind === 'more'} />
            </Hopping>
            <span className="share-paws-place" style={{ top: seat.plate.y - seat.friend * 0.08, width: seat.friend }}><Paws id={friend} /></span>
            <span className="share-plate z1-paint" data-paint={LOOKS[friend].own} style={placeAt(seat.plate)} />
            {give && <SeatButton label={t(S.plate, { friend: who, n: n(have) })} disabled={!isActive} onPress={() => give(i)} />}
            {spotsOn(i).slice(have).map(({ x, y }, k) => <i key={k} className="share-slot" style={placeAt({ x: x - seats[i].x - fit.size * 0.42, y: y - seats[i].y - fit.size * 0.42, width: fit.size * 0.84, height: fit.size * 0.84 })} />)}
            {calls?.(i) === 'softly' && have === 0 && !slots[i] && <i className="share-slot share-call" style={placeAt(middleOf(seat.plate, Math.min(seat.plate.height * 0.6, largest)))} />}
            {asks === 'plates' && have === 0 && <Question at={middleOf(seat.plate, Math.min(seat.plate.height, seat.plate.width) * 0.62)} />}
            <span className="share-sign-place" style={{ left: seat.plate.x + seat.plate.width / 2, top: seat.plate.y + seat.plate.height * 0.97 }}>{signOf(i)}</span>
            {own && <WishSign wish={own} resource={resource} size={signSize} at={wishAt(i).style} isLeft={wishAt(i).isLeft} label={t(S.wishAgain)} onPress={sayWish} />}
            {takeBack && have > 0 && isActive && hasBack?.(i) && <BackButton label={t(S.back, { friend: who })} size={backSize(seat.friend)} isCalling={callsBack?.(i)} style={{ [own && wishAt(i).isLeft ? 'right' : 'left']: 0, top: seat.plate.y - backSize(seat.friend) * 0.86 }} onPress={() => takeBack(i)} />}
          </DropTarget>
        );
      })}

      {jar && jarBox && (
        <DropTarget id="jar" label={t(S.jarName)} accepts={(id) => !laid.jar.includes(thingOf(id))} className="share-jar" data-calls={calls?.('jar')} style={placeAt(jar)}>
          <span className="share-jar-place" style={placeAt(shifted(jarBox, { x: -jar.x, y: -jar.y }))}><JarBack /></span>
          {give && <SeatButton label={t(S.jar, { n: n(laid.jar.length) })} disabled={!isActive} onPress={() => give('jar')} />}
          <span className="share-jar-place share-glass" style={placeAt(shifted(jarBox, { x: -jar.x, y: -jar.y }))}><JarFront /></span>
          {asks === 'jar' && <Question at={middleOf(shifted(jarBox, { x: -jar.x, y: -jar.y + jarBox.height * 0.08 }), jarBox.width * 0.6)} />}
          <span className="share-sign-place" style={{ left: jar.width / 2, top: jarBox.y - jar.y + jarBox.height * 0.93 }}>{signOf('jar')}</span>
          {takeBack && laid.jar.length > 0 && isActive && hasBack?.('jar') && <BackButton label={t(S.backFromJar)} size={backSize(jarBox.width)} isCalling={callsBack?.('jar')} style={{ left: 0, top: 0 }} onPress={() => takeBack('jar')} />}
        </DropTarget>
      )}

      <DropTarget id="platter" label={t(S.platter, { n: n(laid.platter.length) })} accepts={(id) => !laid.platter.includes(thingOf(id))} role="group" onPointerDown={greet && (() => shake())} aria-label={t(S.platter, { n: n(laid.platter.length) })} className="share-platter z1-paint" data-paint="turquoise" style={{ ...placeAt(platter), '--round': `${Math.min(platter.width, platter.height) * 0.3}px` } as CSSProperties}>
        {onPlatter.groups.map((group, i) => <i key={i} className="share-group" data-part={(i + 1) * friends.length > count || undefined} style={placeAt(shifted(group, { x: -platter.x, y: -platter.y }))} />)}
        <span className="share-sign-place" style={{ left: platter.width / 2, top: platter.height }}>{signOf('platter')}</span>
      </DropTarget>

      <div ref={thingsBox} className="share-things">
        {things.map(({ thing, spot: { x, y, tilt }, size, place }) => (
          <DragPiece
            key={thing}
            id={thingId(thing)}
            label={name}
            disabled={!isActive || !give}
            // On a plate a tap means the plate: one more, please.
            everyTap={place !== 'platter'}
            className="share-thing"
            style={{ ...placeAt({ x: x - size / 2, y: y - size / 2, width: size, height: size }), '--piece-w': `${size}px`, '--piece-round': 0.5 } as CSSProperties}
          >
            <span className="share-body" data-on={place === 'platter' ? 'platter' : 'plate'} data-inviting={(isInviting && thing === laid.platter[0]) || undefined} style={{ rotate: `${tilt}deg` }}>
              <Picture resource={resource} still alt="" className="share-picture" />
            </span>
          </DragPiece>
        ))}
      </div>
    </div>
  );
}

const middleOf = ({ x, y, width, height }: Box, size: number): Box => ({ x: x + (width - size) / 2, y: y + (height - size) / 2, width: size, height: size });
const backSize = (around: number) => Math.max(32, Math.min(48, around * 0.32));

/** A jar keeps its shape, whatever room it has. */
const JAR_SHAPE = 0.88;
function jarIn({ x, y, width, height }: Box): Box {
  const high = Math.min(height, width / JAR_SHAPE);
  return { x: x + (width - high * JAR_SHAPE) / 2, y: y + (height - high) / 2, width: high * JAR_SHAPE, height: high };
}

/** Covers a friend with the plate, or the jar: a touch anywhere on it gives one more. */
function SeatButton({ label, disabled, onPress }: { label: string; disabled: boolean; onPress(): void }) {
  return <button type="button" className="share-give" aria-label={label} aria-disabled={disabled || undefined} {...usePress(onPress)} />;
}

function BackButton({ label, size, isCalling, style, onPress }: { label: string; size: number; isCalling?: boolean; style: CSSProperties; onPress(): void }) {
  return (
    <button type="button" className="share-back" data-calls={isCalling || undefined} aria-label={label} style={{ ...style, '--size': `${size}px` } as CSSProperties} {...usePress(onPress)}>
      <svg viewBox="-20 -20 40 40" aria-hidden><path d="M9-8Q11 8-6 6M-1-1-8 6-1 12" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </button>
  );
}

/** +2, twice, -1: the wish of a friend, with the thing that it is about. */
function WishSign({ wish, resource, size, at, isLeft, label, onPress }: { at: CSSProperties; isLeft: boolean; wish: NonNullable<ShareRound['wish']>; resource: Resource | undefined; size: number; label: string; onPress?(): void }) {
  const { n } = useLocale();
  const sign = { more: '+', twice: '×', fewer: '−' }[wish.kind];
  return (
    <button type="button" className="share-wish" data-kind={wish.kind} data-left={isLeft || undefined} aria-label={label} style={{ ...at, '--size': `${size}px` } as CSSProperties} {...usePress(() => onPress?.())}>
      <b dir="ltr">{sign}{n(wish.amount)}</b>
      <Picture resource={resource} still alt="" />
    </button>
  );
}

/** A friend nods when something lands on the plate, and blinks now and then: `blinks` is the turn, so that not all do it together. */
function Hopping({ count, hellos, speed, isCalm, blinks, children, ...rest }: { count: number; hellos: number; speed: number; isCalm: boolean; blinks: number | null; className: string; style: CSSProperties; children: ReactNode }) {
  const element = useRef<HTMLSpanElement>(null);
  const before = useRef({ count, hellos });
  useEffect(() => {
    const isMore = count > before.current.count || hellos > before.current.hellos;
    before.current = { count, hellos };
    if (isMore && !isCalm) element.current!.animate([{ transform: 'none' }, { transform: 'translateY(4%) scale(1.04, .95)', offset: 0.35 }, { transform: 'translateY(-4%) scale(.98, 1.03)', offset: 0.7 }, { transform: 'none' }], { duration: 380 / speed, easing: 'ease-out' });
  }, [count, hellos, isCalm, speed]);
  useEffect(() => {
    if (isCalm || blinks === null) return;
    // An animation without an end would draw every friend again in every picture of the screen.
    const blink = () => {
      for (const eye of element.current!.querySelectorAll('.share-eye')) eye.animate([{ transform: 'none' }, { transform: 'scaleY(.08)' }, { transform: 'none' }], { duration: 240 / speed });
    };
    const timer = setInterval(blink, (4300 + blinks * 730) / speed);
    return () => clearInterval(timer);
  }, [isCalm, blinks, speed]);
  return <span ref={element} {...rest}>{children}</span>;
}

const Question = ({ at }: { at: Box }) => {
  const { t } = useLocale();
  return <b className="share-question" style={{ ...placeAt(at), fontSize: at.height * 0.78 }} aria-hidden>{t(UNKNOWN)}</b>;
};

/** A number on a plate, on the platter or on the jar. */
export const Sign = ({ children, kind }: { children: ReactNode; kind?: 'right' | 'wanted' }) => (
  <b className="share-sign" data-kind={kind} dir="ltr">{children}</b>
);

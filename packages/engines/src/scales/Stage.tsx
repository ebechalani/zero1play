import { useMemo, useRef, type CSSProperties, type ReactNode } from 'react';
import { CharacterView, DragArea, DragPiece, DropTarget, UNKNOWN, usePress, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { cx } from '@zero1/ui';
import { useFirstFocus, WATCH_KEYS } from '../counting/counting.ts';
import type { Place } from './balance.ts';
import { FactCards } from './FactCards.tsx';
import { Labels } from './Labels.tsx';
import { pile, planStage } from './layout.ts';
import type { ScalesConfig, ScalesRound } from './logic.ts';
import { Beam, Dial, Stand } from './Machine.tsx';
import { Pan } from './Pan.tsx';
import { Parcel, shareOf, Thing, Weight } from './Pieces.tsx';
import './scales.css';
import { Screen } from './Screen.tsx';
import { S } from './strings.ts';
import { angleOf } from './swing.ts';
import { pieceId, useScales } from './useScales.ts';
import { useSwing } from './useSwing.ts';
import { useWeightWords } from './words.ts';

/** A big balance, and a box with what can be put on it. */
export function Stage({ round, roundIndex, env, api }: StageProps<ScalesConfig, ScalesRound>) {
  const { t, n, dir } = useLocale();
  const { mode, unit, left, supply, both, facts, isMixed } = round;
  const words = useWeightWords(unit);
  const stage = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(stage);
  const hasScreen = mode !== 'things';
  const plan = useMemo(
    () => (width > 0 ? planStage({ width, height, scale: env.scale, count: supply.length, facts: facts.length, hasScreen }) : null),
    [width, height, env.scale, supply.length, facts.length, hasScreen],
  );
  const nameOf = (id: string | undefined, value: number) => (id === undefined ? t(S.weight, { weight: words.say(value) }) : t(env.resource(id)?.name) || t(S.thing));
  const game = useScales({ round, env, api, words, nameOf: (i) => nameOf(supply[i].id, supply[i].value), dial: () => stage.current!.querySelector('.scales-dial') });
  const { places, now, difference, isActive, isBalanced, wanted } = game;
  const { parts, push } = useSwing(angleOf(difference, Math.max(now.left, now.right)), plan?.machine ?? null, env);
  const touch = usePress<HTMLButtonElement>(() => push(difference > 0 ? -1 : 1));
  useFirstFocus(stage, plan !== null, '.scales-box [data-piece]');

  if (!plan) return <div ref={stage} className="scales-stage" />;
  const { machine, size, rim } = plan;
  const isParcel = mode === 'weigh';
  const write = isMixed ? words.writeSmall : words.write;

  const lookOf = (id: string | undefined, value: number) => (id === undefined ? <Weight {...{ value, unit, words }} share={shareOf(value, supply)} /> : <Thing resource={env.resource(id)} isLight={facts.length > 0 && value === 1} />);
  const piece = (index: number, style: CSSProperties, pieceSize: number) => {
    const { id, value } = supply[index];
    return (
      <DragPiece
        key={index}
        id={pieceId(index)}
        label={nameOf(id, value)}
        disabled={!isActive}
        className={cx('scales-piece', wanted?.index === index && 'scales-wanted')}
        style={{ ...style, '--m': `${pieceSize}px`, '--piece-w': `${pieceSize}px`, '--piece-round': 0.3 } as CSSProperties}
      >
        {lookOf(id, value)}
      </DragPiece>
    );
  };
  /** What lies on a pan: first what stood there from the beginning, then what somebody has put on. */
  const pan = (side: 'left' | 'right') => {
    const fixed = side === 'left' ? left : [];
    const added = supply.flatMap((_, i) => (places[i] === side ? [i] : []));
    // A parcel lies alone, so it may be as big as the bowl can carry.
    const { size: pieceSize, spots } = isParcel && side === 'left' ? pile(1, { ...machine.room, height: machine.room.height * 1.25 }, Infinity) : pile(fixed.length + added.length, machine.room, size, hasScreen ? 0.9 : 0.76);
    const at = (i: number): CSSProperties => ({ left: spots[i].x, bottom: spots[i].y });
    const things: ReactNode[] = [
      ...fixed.map(({ id, value }, i) => (
        <span key={`fixed${i}`} className="scales-fixed" style={{ ...at(i), '--m': `${pieceSize}px` } as CSSProperties}>
          {isParcel ? <Parcel paper={roundIndex} label={game.isLabelled ? write(value) : t(UNKNOWN)} isKnown={game.isLabelled} /> : lookOf(id, value)}
        </span>
      )),
      ...added.map((index, i) => piece(index, at(fixed.length + i), pieceSize)),
    ];
    const isSecret = isParcel && side === 'left';
    const lightest = facts.at(-1)?.of ?? left[0].id;
    return (
      <Pan
        side={side}
        ref={parts[side]}
        machine={machine}
        label={t(side === 'left' ? S.leftPan : S.rightPan)}
        accepts={side === 'right' || both}
        calls={side === 'right' && isActive && added.length === 0 ? (roundIndex === 0 && env.difficulty === 1 ? 'loud' : 'quiet') : undefined}
        isWanted={wanted?.to === side}
        sum={hasScreen && game.showsSums && !isSecret ? words.write(now[side]) || n(0) : null}
        gap={side === 'right' && game.showsGap ? <Gap amount={difference} text={words.write(Math.abs(difference))} dir={unit === 'plain' ? 'ltr' : dir} picture={lightest && <Thing resource={env.resource(lightest)} />} /> : null}
        gapAt={spots.length === 0 ? 0 : spots.at(-1)!.y + pieceSize}
      >
        {things}
      </Pan>
    );
  };

  const valuesOn = (side: Place) => supply.flatMap(({ value }, i) => (places[i] === side ? [value] : []));
  /** What the screen says about a side. Among many weights the unit stands only once: 500 + 200 + 50 g. */
  const terms = (values: readonly number[]) => {
    if (values.length === 0) return [n(0)];
    const isShort = isParcel && values.length > 3 && new Set(values.map((value) => words.onWeight(value).sign)).size === 1;
    return values.map((value, i) => (isShort && i < values.length - 1 ? words.onWeight(value).number : words.write(value)));
  };
  const screen = {
    left: isParcel ? [game.isLabelled ? write(now.left) : t(UNKNOWN)] : terms([...left.map(({ value }) => value), ...valuesOn('left')]),
    right: game.isLabelled && isMixed ? [words.write(now.right)] : terms(valuesOn('right')),
  };
  return (
    <div ref={stage} className="scales-stage" data-mode={mode} style={{ '--z1-speed': env.speed, '--rim': `${rim}px` } as CSSProperties} {...WATCH_KEYS}>
      <DragArea
        env={{ ...env, paused: env.paused || isBalanced }}
        // The pieces ring by themselves, and the stage says what lies where.
        api={{ sfx: (name) => name !== 'drop' && api.sfx(name), announce: () => {} }}
        onDrop={game.drop}
        // Whoever pulls something off a pan does not want it there.
        onMiss={(id) => game.drop({ pieceId: id, targetId: 'home' })}
        // With one free pan a tap or a key is enough. With two of them somebody has to choose.
        placeFor={(id) => (places[Number(id.slice(1))] !== 'home' ? 'home' : both ? undefined : 'right')}
        help={both ? undefined : t(S.howTo)}
      >
        {plan.facts && <FactCards box={plan.facts} facts={facts} env={env} />}
        <div className="scales-scale" dir="ltr" style={{ left: plan.scale.x, top: plan.scale.y, width: plan.scale.width, height: plan.scale.height }}>
          <Stand machine={machine} hasScreen={hasScreen} />
          <span ref={parts.friend} className="scales-friend" style={{ left: machine.pivot.x, top: machine.pivot.y - machine.dial * 0.86, '--w': `${machine.friend}px`, '--drop': `${machine.dial * 0.86}px` } as CSSProperties}>
            <CharacterView id={env.friend} expression={isBalanced ? 'celebrating' : 'idle'} look={[Math.sign(difference) * 0.7, 1]} />
          </span>
          {pan('left')}
          {pan('right')}
          <Beam ref={parts.beam} machine={machine} />
          <Dial machine={machine} isLevel={difference === 0} needle={parts.needle} />
          <button type="button" className="scales-push" tabIndex={-1} aria-label={t(S.scales)} style={{ left: machine.pivot.x - machine.friend / 2, top: machine.pivot.y - machine.dial - machine.friend, width: machine.friend, height: machine.friend + 2 * machine.dial }} {...touch} />
          {hasScreen && <Screen machine={machine} {...screen} difference={difference} />}
        </div>

        <div className="scales-supply" style={{ left: plan.supply.x, top: plan.supply.y, width: plan.supply.width, height: plan.supply.height }}>
          {game.asksForLabel ? (
            <Labels {...{ round, env, api, words, write }} onRight={game.onLabel} />
          ) : (
            <DropTarget id="home" label={t(S.box)} accepts={(id) => places[Number(id.slice(1))] !== 'home'} className="scales-box" data-kind={hasScreen ? 'weights' : 'things'}>
              <span className="scales-box-look" aria-hidden />
              {supply.map((_, i) => <span key={i} className="scales-hole" style={{ left: plan.spots[i].x, top: plan.spots[i].y, width: size, height: size }} aria-hidden />)}
              {supply.map((_, i) => places[i] === 'home' && piece(i, { left: plan.spots[i].x, top: plan.spots[i].y }, size))}
            </DropTarget>
          )}
        </div>
      </DragArea>
    </div>
  );
}

/** How much is missing on a pan, or how much too much lies there. */
const Gap = ({ amount, text, dir, picture }: { amount: number; text: string; dir: 'ltr' | 'rtl'; picture: ReactNode }) => (
  <span className="scales-gap" data-over={amount > 0 || undefined} dir={dir}>
    <b>{amount > 0 ? '−' : '+'}{text}</b>
    {picture}
  </span>
);

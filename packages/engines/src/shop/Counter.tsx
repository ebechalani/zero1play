import { useMemo, useRef, type CSSProperties } from 'react';
import { Icon } from '@zero1/art';
import { DragArea, DragPiece, DropTarget, usePress, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { cx } from '@zero1/ui';
import { useFirstFocus, WATCH_KEYS } from '../counting/counting.ts';
import { Bell } from './Bell.tsx';
import { inner, pack, planCounter } from './layout.ts';
import type { LayRound, ShopConfig } from './logic.ts';
import { Meter } from './Meter.tsx';
import { fewestOf, SYSTEMS } from './money.ts';
import { Piece, widthOf } from './Piece.tsx';
import { Pile } from './Pile.tsx';
import './shop.css';
import { Good, placeAt, Stall } from './Stall.tsx';
import { S } from './strings.ts';
import { HOME, TRAY, useLaying } from './useLaying.ts';
import { fewestAmong } from './ways.ts';
import { useMoneyWords } from './words.ts';

/** Width of a thing with its price, compared with its height. */
const GOOD = 0.84;

/** Names are written small in some lists, but this one stands alone on a sign. */
const capital = (name: string) => name.charAt(0).toLocaleUpperCase() + name.slice(1);

/** A shop: the friend behind the counter, a tray, and the purse or the till. */
export function Counter({ round, roundIndex, env, api }: Omit<StageProps<ShopConfig, LayRound>, 'config' | 'roundCount'>) {
  const { t, dir } = useLocale();
  const { task, money, goods, paid, goal, pieces, hasSum, fewest } = round;
  const words = useMoneyWords(money);
  const stage = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(stage);
  const isRtl = dir === 'rtl';
  const [isTill, isShopping] = [task === 'change', task === 'spend'];

  const things = useMemo(
    () => (isShopping ? goods.map(({ price }, i) => ({ id: `g${i}`, value: price })) : pieces.map((value, i) => ({ id: `${isTill ? 'v' : 'p'}${i}`, value }))),
    [isShopping, isTill, goods, pieces],
  );
  const wide = (value: number) => (isShopping ? GOOD : widthOf(money, value));
  const plan = useMemo(
    () => (width > 0 ? planCounter({ width, height, scale: env.scale, widths: things.map(({ value }) => (isShopping ? GOOD : widthOf(money, value))), hasBell: !hasSum, isRtl, areGoods: isShopping }) : null),
    [width, height, env.scale, things, isShopping, money, hasSum, isRtl],
  );
  const game = useLaying({ round, env, api, words, things, tray: () => stage.current!.querySelector('.shop-tray') });
  const { laid, supply, sum, from, isActive, isRight, wanted } = game;
  useFirstFocus(stage, plan !== null, '.shop-supply [data-piece]');
  const bell = usePress(game.check);

  if (!plan) return <div ref={stage} className="shop-stage" />;

  const nameOf = (id: string, value: number) => {
    if (!isShopping) return words.nameOf(value);
    return t(S.good, { name: t(env.resource(goods[Number(id.slice(1))].id)?.name) || t(S.thing), price: words.say(value) });
  };
  const lookOf = (id: string, value: number, size: number) =>
    isShopping ? <Good resource={env.resource(goods[Number(id.slice(1))].id)} price={words.write(value)} className="shop-good-card" /> : <Piece {...{ money, value, size, words }} />;
  const piece = ({ id, value }: { id: string; value: number }, spot: { x: number; y: number }, size: number, isCopy = false) => (
    <DragPiece
      key={id}
      id={id}
      label={nameOf(id, value)}
      copy={isCopy}
      disabled={!isActive}
      className={cx('shop-thing', wanted.includes(id) && 'shop-wanted')}
      style={{ left: spot.x, top: spot.y, '--m': `${size}px`, '--piece-w': `${wide(value) * size}px`, '--piece-h': `${size}px`, '--piece-round': isShopping || wide(value) > 1 ? 0.2 : 0.5 } as CSSProperties}
    >
      {lookOf(id, value, size)}
    </DragPiece>
  );
  const onTray = pack({ widths: laid.map(({ value }) => wide(value)), ...inner(plan.tray, plan.rim), max: plan.packing.size, align: 'start', isRtl });
  const [first] = goods;
  const resource = env.resource(first.id);
  /** The shorter way to pay, for those who found a longer one. */
  const better = game.isLong ? (isTill ? fewestOf(pieces, goal)! : fewestAmong(pieces, goal)!.map((i) => pieces[i])) : [];
  const { unit } = SYSTEMS[money];
  const isWhole = [from, goal, ...things.map(({ value }) => value)].every((amount) => amount % unit === 0);

  return (
    <div ref={stage} className="shop-stage" data-task={task} style={{ '--z1-speed': env.speed, '--rim': `${plan.rim}px` } as CSSProperties} {...WATCH_KEYS}>
      <DragArea
        env={env}
        // The money makes its own sounds, and the stage says how much lies there, which is more than "placed".
        api={{ sfx: (name) => name !== 'drop' && api.sfx(name), announce: () => {} }}
        onDrop={game.drop}
        // Whoever pulls a coin off the tray does not want it there.
        onMiss={(pieceId) => laid.some(({ id }) => id === pieceId) && game.drop({ pieceId, targetId: HOME })}
        // Every piece has only one other place, so a tap or a key is enough.
        placeFor={(pieceId) => (laid.some(({ id }) => id === pieceId) ? HOME : TRAY)}
        help={t(isShopping ? S.howToGoods : S.howToMoney)}
      >
        <Stall box={plan.stall} friend={env.friend} expression={isRight ? 'celebrating' : 'idle'} sign={isShopping ? t(S.spend) : capital(t(resource?.name))}>
          {isShopping ? (
            <span className="shop-pouch"><Pile {...{ money, values: paid, words }} /></span>
          ) : (
            <Good resource={resource} price={words.write(first.price)} className={isRight ? 'shop-sold' : undefined} />
          )}
          {isTill && <span className="shop-paid"><Pile {...{ money, values: paid, words }} /></span>}
        </Stall>

        <div className="shop-top" style={placeAt(plan.bar)}>
          <Meter from={from} now={from + sum} goal={from + goal} step={isWhole ? unit : null} isSecret={game.isSecret} words={words} />
          {fewest !== null && (
            <span className="shop-star" data-won={game.hasStar || undefined} role="img" aria-label={t(S.star)}>
              <Icon name="star" />
            </span>
          )}
          {!hasSum && (
            <button type="button" className="shop-bell" aria-label={t(S.bell)} data-calls={game.doesBellCall || undefined} aria-disabled={!isActive || undefined} {...bell}>
              <Bell />
            </button>
          )}
        </div>

        <div className="shop-place" style={placeAt(plan.tray)}>
          <DropTarget id={TRAY} label={t(isShopping ? S.basket : S.tray)} className="shop-tray">
            <span key={game.misses} className="shop-dish" data-no={game.misses > 0 || undefined} />
            {laid.length === 0 && isActive && <span className="shop-slot" data-calls={(env.difficulty === 1 && roundIndex === 0) || undefined} style={{ '--m': `${plan.packing.size}px` } as CSSProperties} aria-hidden />}
            <div className="shop-pieces">{laid.map((thing, i) => piece(thing, onTray.spots[i], onTray.size))}</div>
            {better.length > 0 && (
              <span className="shop-better" aria-hidden>
                <Icon name="star" />
                <Pile {...{ money, values: better, words }} />
              </span>
            )}
          </DropTarget>
        </div>

        <div className="shop-place" style={placeAt(plan.supply)}>
          <DropTarget id={HOME} label={t(isShopping ? S.shelf : isTill ? S.till : S.purse)} accepts={(id) => laid.some((thing) => thing.id === id)} className="shop-supply" data-kind={isShopping ? 'shelf' : isTill ? 'till' : 'purse'}>
            <span className="shop-supply-look" aria-hidden />
            <div className="shop-pieces">
              {isTill && things.map(({ id, value }, i) => <span key={id} className="shop-drawer" style={{ left: plan.packing.spots[i].x, top: plan.packing.spots[i].y, width: wide(value) * plan.packing.size, height: plan.packing.size }} />)}
              {things.map((thing, i) => supply.includes(thing) && piece(thing, plan.packing.spots[i], plan.packing.size, isTill))}
            </div>
          </DropTarget>
        </div>
      </DragArea>
    </div>
  );
}

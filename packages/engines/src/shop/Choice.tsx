import { Fragment, useEffect, useEffectEvent, useRef, useState, type CSSProperties } from 'react';
import { FitPieces, heard, Tile, useChoices, useEnding, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { clamp } from '../kit/pictures.ts';
import type { PickRound, ShopConfig } from './logic.ts';
import { sumOf } from './money.ts';
import { Pile } from './Pile.tsx';
import './shop.css';
import { Good, Stall } from './Stall.tsx';
import { S } from './strings.ts';
import { useMoneyWords } from './words.ts';

/** "What can we buy?" with a purse and a few things, or "How much is it together?" with a few sums. */
export function Choice({ round, env, api }: Pick<StageProps<ShopConfig, PickRound>, 'round' | 'env' | 'api'>) {
  const { t, spoken, dir } = useLocale();
  const { task, money, goods, paid, sums, answer, hasSum } = round;
  const words = useMoneyWords(money);
  const stage = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(stage);
  const isAdding = task === 'total';
  const ids = isAdding ? sums.map((sum) => `${sum}`) : goods.map((_, i) => `${i}`);
  const [isHeard, setHeard] = useState(false);
  /** What was chosen is said once more, with its price. */
  const onRight = () => {
    const said = isAdding ? words.say(answer) : nameOf(answer);
    api.announce(said);
    void heard(api.say(said), env.speed).then(() => setHeard(true));
  };
  const choices = useChoices({ env, api, ids, answerId: `${answer}`, question: task, onRight });
  useEnding(choices.isSolved, isHeard, env, api);

  const begin = useEffectEvent(() => {
    void api.say(spoken(S[task]));
    api.announce(isAdding ? t(S.total) : `${t(S.one)} ${t(S.have, { paid: words.say(sumOf(paid)) })}`);
  });
  useEffect(() => {
    // The question changes from round to round, the instruction does not.
    const timer = setTimeout(begin);
    return () => clearTimeout(timer);
  }, []);

  /** For the ear, also where the vowel marks are not shown. */
  const nameOf = (i: number) => spoken(S.good, { name: spoken(env.resource(goods[i].id)?.name) || spoken(S.thing), price: words.say(goods[i].price) });
  const gap = Math.round(clamp(Math.min(width, height) * 0.022, 6, 16));
  const isTall = height > width;
  // What is added up is the picture to look at. What is chosen from needs more room when it is a picture itself.
  const share = isTall ? (isAdding ? 0.56 : 0.4) : isAdding ? 0.62 : 0.42;
  const box = isTall
    ? { x: 0, y: 0, width, height: Math.round((height - gap) * share) }
    : { x: 0, y: 0, width: Math.round((width - gap) * share), height };
  const rest = isTall ? { left: 0, top: box.height + gap, width, height: height - box.height - gap } : { insetInlineStart: box.width + gap, top: 0, width: width - box.width - gap, height };
  const stall = { ...box, x: dir === 'rtl' && !isTall ? width - box.width : 0 };

  return (
    <div ref={stage} className="shop-stage" data-task={task} style={{ '--z1-speed': env.speed } as CSSProperties}>
      {width > 0 && (
        <>
          <Stall box={stall} friend={env.friend} expression={choices.isSolved ? 'celebrating' : 'idle'} sign={t(S[task])}>
            {isAdding ? (
              goods.map(({ id, price }, i) => (
                <Fragment key={i}>
                  {i > 0 && <span className="shop-plus" aria-hidden>+</span>}
                  <span role="img" aria-label={nameOf(i)} className="shop-good-place"><Good resource={env.resource(id)} price={words.write(price)} /></span>
                </Fragment>
              ))
            ) : (
              <span className="shop-pouch" role="img" aria-label={t(S.have, { paid: words.say(sumOf(paid)) })}>
                <Pile {...{ money, values: paid, words }} />
                {(hasSum || env.hint > 0 || env.reveal) && <span className="shop-plate">{words.write(sumOf(paid))}</span>}
              </span>
            )}
          </Stall>
          <div className="shop-place shop-choices" style={rest}>
            <FitPieces count={ids.length} gap={18} aspect={isAdding ? 1.7 : 0.9} max={(isAdding ? 240 : 230) * env.scale}>
              {ids.map((id, i) =>
                isAdding ? (
                  <Tile key={id} className="shop-sum" paint="yellow" label={words.say(sums[i])} state={choices.stateOf(id)} onPress={(tile) => choices.choose(id, tile)}>
                    <b style={{ '--digits': words.write(sums[i]).length } as CSSProperties}>{words.write(sums[i])}</b>
                  </Tile>
                ) : (
                  <Tile
                    key={id}
                    label={nameOf(i)}
                    state={choices.stateOf(id)}
                    onPress={(tile) => {
                      if (goods[i].price > sumOf(paid) && !env.paused && !env.reveal && !choices.isSolved) void api.say(spoken(S.tooDear));
                      choices.choose(id, tile);
                    }}
                  >
                    <Good resource={env.resource(goods[i].id)} price={words.write(goods[i].price)} />
                  </Tile>
                ),
              )}
            </FitPieces>
          </div>
        </>
      )}
    </div>
  );
}

import type { CSSProperties, ReactNode } from 'react';
import { AnswerBox, ExercisePages, Picture, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { ShopConfig, ShopRound } from './logic.ts';
import { isNote, sumOf, type Money } from './money.ts';
import './paper.css';
import type { Good } from './rounds.ts';
import { PAPER, S } from './strings.ts';
import { fewestAmong } from './ways.ts';
import { useMoneyWords, type MoneyWords } from './words.ts';

/** Circle what makes the price, count on to what was paid, or go shopping with a purse. */
export function Worksheet({ config: { mode }, rounds, env, answers }: WorksheetProps<ShopConfig, ShopRound>) {
  const { t } = useLocale();
  return (
    <ExercisePages items={rounds} perPage={mode === 'change' ? 5 : 4} instruction={t(PAPER[mode])}>
      {(round) => <Exercise {...{ round, env, answers }} />}
    </ExercisePages>
  );
}

function Exercise({ round, env, answers }: Pick<WorksheetProps<ShopConfig, ShopRound>, 'env' | 'answers'> & { round: ShopRound }) {
  const { t } = useLocale();
  const words = useMoneyWords(round.money);
  const { money, goods, paid } = round;
  const thing = (good: Good, isRight = false) => <Thing key={good.id} picture={<Picture resource={env.resource(good.id)} still alt="" />} price={words.write(good.price)} isRight={answers && isRight} />;
  const purse = <Pieces {...{ money, words }} values={paid} />;

  if (round.task === 'pay') {
    const right = fewestAmong(round.pieces, round.goal) ?? [];
    return <div className="shop-paper">{thing(goods[0])}<Pieces {...{ money, words }} values={round.pieces} right={answers ? right : []} isWide /></div>;
  }
  if (round.task === 'change') {
    return (
      <div className="shop-paper">
        {thing(goods[0])}
        {purse}
        <span className="shop-paper-sum" dir="ltr">
          <Amount>{words.write(goods[0].price)}</Amount> + <Box>{words.write(round.goal)}</Box> = <Amount>{words.write(sumOf(paid))}</Amount>
        </span>
      </div>
    );
  }
  if (round.task === 'total') {
    return (
      <div className="shop-paper" data-row dir="ltr">
        {goods.map((good, i) => <span key={good.id} className="shop-paper-part">{i > 0 && <b>+</b>}{thing(good)}</span>)}
        <b>=</b>
        <Box>{words.write(round.answer)}</Box>
      </div>
    );
  }
  const right = round.task === 'one' ? [round.answer] : (fewestAmong(goods.map(({ price }) => price), sumOf(paid)) ?? []);
  return (
    <div className="shop-paper" data-task="shelf">
      <span className="shop-paper-ask"><span>{t(round.task === 'one' ? S.one : PAPER.spend)}</span>{purse}<Amount>{words.write(sumOf(paid))}</Amount></span>
      <span className="shop-paper-shelf">{goods.map((good, i) => thing(good, right.includes(i)))}</span>
    </div>
  );
}

/** Sums run from left to right, but an amount is written as its language does it. */
function Amount({ children }: { children: string }) {
  const { dir } = useLocale();
  return <bdi className="shop-paper-amount" dir={dir}>{children}</bdi>;
}
const Box = ({ children }: { children: string }) => <AnswerBox size={14} style={{ '--piece-w': '34mm' } as CSSProperties}><Amount>{children}</Amount></AnswerBox>;

const Thing = ({ picture, price, isRight }: { picture: ReactNode; price: string; isRight: boolean }) => (
  <span className="shop-paper-thing" data-right={isRight || undefined}>{picture}<b><Amount>{price}</Amount></b></span>
);

/** Money as line drawings, so that a pencil can be seen on it and no printer needs much ink. */
function Pieces({ money, values, words, right = [], isWide = false }: { money: Money; values: readonly number[]; words: MoneyWords; right?: readonly number[]; isWide?: boolean }) {
  return (
    <span className="shop-paper-pieces" data-wide={isWide || undefined}>
      {values.map((value, i) => {
        const { number, sign } = words.onPiece(value);
        return (
          <span key={i} className="shop-paper-piece" data-kind={isNote(money, value) ? 'note' : 'coin'} data-long={number.length > 3 || undefined} data-right={right.includes(i) || undefined}>
            <b>{number}</b>
            {sign && <small>{sign}</small>}
          </span>
        );
      })}
    </span>
  );
}

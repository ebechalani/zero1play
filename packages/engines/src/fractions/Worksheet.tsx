import type { ReactNode } from 'react';
import { ExercisePages, TickCircle, WorksheetPage, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { FractionsConfig, FractionsRound } from './logic.ts';
import { Frac } from './Numbers.tsx';
import { EmptyDecimal, EmptyFraction, PaperBars, PaperWhole } from './paper.tsx';
import './fractions.css';
import './paper.css';
import { resultOf, rightCards, shownFraction, wantedParts, wholesOf, type MakeRound, type NameRound, type SameRound, type SumRound, type TenthsRound } from './rounds.ts';
import { PAPER } from './strings.ts';
import { fractionWords, writeTenths } from './words.ts';

const range = (count: number) => Array.from({ length: count }, (_, i) => i);

export function Worksheet({ rounds, answers }: WorksheetProps<FractionsConfig, FractionsRound>) {
  const locale = useLocale();
  const { t } = locale;
  const first = rounds[0];
  if (!first) return null;

  if (first.mode === 'make') {
    return (
      <Fields items={rounds as MakeRound[]} perPage={8} instruction={t(PAPER.make)}>
        {(round) => {
          const wanted = wantedParts(round);
          return (
            <>
              <span className="fx-paper-ask">
                <Frac {...round.ask} />
                <small>{fractionWords(t, round.ask)}</small>
              </span>
              <Wholes round={round} count={wanted} isGrey={(part) => answers && part < wanted} />
            </>
          );
        }}
      </Fields>
    );
  }
  if (first.mode === 'name') {
    return (
      <Fields items={rounds as NameRound[]} perPage={8} instruction={t(PAPER.name)}>
        {(round) => (
          <>
            <Wholes round={round} count={round.shown.length} isGrey={(part) => round.shown.includes(part)} />
            <EmptyFraction {...shownFraction(round)} />
          </>
        )}
      </Fields>
    );
  }
  if (first.mode === 'same') {
    const items = rounds as SameRound[];
    const asks = new Set(items.map(({ ask }) => ask));
    return (
      <ExercisePages items={items} perPage={5} instruction={t(asks.size > 1 ? PAPER.both : asks.has('same') ? PAPER.same : PAPER.more)}>
        {(round) => {
          const right = rightCards(round);
          const { cards, look, isBare, ask } = round;
          return (
            <span className="fx-paper-cards" dir="ltr">
              {asks.size > 1 && <b className="fx-paper-sign">{ask === 'same' ? '=' : '>'}</b>}
              {cards.map((card, i) => (
                <span key={i}>
                  {!isBare && <PaperWhole look={look} parts={card.below} isGrey={(part) => part < card.above} height={cards.length > 4 ? 17 : 23} />}
                  <Frac {...card} />
                  <TickCircle right={right.includes(i)} />
                </span>
              ))}
            </span>
          );
        }}
      </ExercisePages>
    );
  }
  if (first.mode === 'tenths') {
    return (
      <Fields items={rounds as TenthsRound[]} perPage={6} instruction={t(PAPER.tenths)}>
        {({ way, tenths, asFraction, room }) => {
          const bars = way === 'lay' ? room : Math.ceil(tenths / 10);
          return (
            <>
              {way === 'lay' ? asFraction ? <Frac above={tenths} below={10} /> : <b className="fx-paper-number" dir="ltr">{writeTenths(locale, tenths)}</b> : null}
              <PaperBars bars={bars} grey={way === 'read' || answers ? tenths : 0} width={44} isTall />
              {way === 'read' && <EmptyDecimal tenths={tenths} />}
            </>
          );
        }}
      </Fields>
    );
  }
  return (
    <Fields items={rounds as SumRound[]} perPage={8} instruction={t(PAPER.sums)}>
      {(round) => {
        const { sign, a, b } = round;
        const isPlus = sign === 'plus';
        const bars = Math.ceil((isPlus ? a + b : a) / 10);
        return (
          <span className="fx-paper-sum">
            <span dir="ltr">
              <b className="fx-paper-number">{writeTenths(locale, a)} <i>{isPlus ? '+' : '−'}</i> {writeTenths(locale, b)} <i>=</i></b>
              <EmptyDecimal tenths={resultOf(round)} />
            </span>
            {/* The first number is there. The second one is coloured or crossed out with a pencil. */}
            <PaperBars bars={bars} grey={a} light={answers && isPlus ? b : 0} crossed={answers && !isPlus ? b : 0} width={bars > 3 ? 36 : 62} />
          </span>
        );
      }}
    </Fields>
  );
}

/** Two exercises beside each other, on as many pages as they need. */
function Fields<T>({ items, perPage, instruction, children }: { items: T[]; perPage: number; instruction: string; children(item: T): ReactNode }) {
  const { n } = useLocale();
  const pages = Math.ceil(items.length / perPage);
  return range(pages).map((page) => (
    <WorksheetPage key={page} instruction={instruction} page={page + 1} pages={pages}>
      <ol className="fx-paper" data-rows={Math.ceil(Math.min(items.length, perPage) / 2)}>
        {items.slice(page * perPage, (page + 1) * perPage).map((item, i) => (
          <li key={i}>
            <b className="fx-paper-count">{n(page * perPage + i + 1)}</b>
            {children(item)}
          </li>
        ))}
      </ol>
    </WorksheetPage>
  ));
}

const Wholes = ({ round: { look, parts }, count, isGrey }: { round: MakeRound | NameRound; count: number; isGrey(part: number): boolean }) => {
  const { n } = useLocale();
  const wholes = wholesOf(count, parts);
  return (
    <span className="fx-paper-wholes" dir="ltr">
      {range(wholes).map((whole) => (
        <span key={whole}>
          <PaperWhole look={look} parts={parts} isGrey={(part) => isGrey(whole * parts + part)} height={wholes > 1 ? 25 : 40} />
          {/* As on the screen: every one of them is a whole. */}
          {wholes > 1 && <b>= {n(1)}</b>}
        </span>
      ))}
    </span>
  );
};

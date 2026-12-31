import { CutCards, FitText, PictureBox, WorksheetPage, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { BigText, SumText, Things } from './Face.tsx';
import type { MemoryCard, MemoryConfig, MemoryRound } from './logic.ts';
import './memory.css';
import { PAPER } from './strings.ts';

/** More pairs than this would make cards that are too small for little hands. */
const PAIRS_PER_PAGE = 8;

/** One big game for the table: all pairs of all rounds, to cut out. */
export function Worksheet({ config, rounds, env, answers }: WorksheetProps<MemoryConfig, MemoryRound>) {
  const { t, n } = useLocale();
  const pages = pagesOf(rounds);
  let before = 0;
  return pages.map((cards, page) => {
    const pairs = [...new Set(cards.map(({ resourceId }) => resourceId))];
    const first = before;
    before += pairs.length;
    return (
      <WorksheetPage key={page} instruction={t(answers || config.pairing === 'sounds' ? PAPER.answers : PAPER[config.pairing])} page={page + 1} pages={pages.length}>
        <CutCards max={78}>
          {cards.map((card) => {
            const resource = env.resource(card.resourceId);
            return (
              <span key={card.key} className="mem-print" data-numbered={answers || undefined}>
                {card.face === 'word' ? (
                  <FitText>{t(resource?.name)}</FitText>
                ) : card.face === 'letter' || card.face === 'form' || card.face === 'number' ? (
                  <BigText card={card} />
                ) : card.face === 'sum' ? (
                  <SumText sum={card.sum!} />
                ) : card.face === 'things' ? (
                  <Things count={card.value!} picture={env.resource(card.pictureId ?? '')} aspect={1} />
                ) : (
                  <PictureBox resource={resource} silhouette={card.face === 'shadow'} showName={config.pairing === 'same'} plain />
                )}
                {answers && <b>{n(first + pairs.indexOf(card.resourceId) + 1)}</b>}
              </span>
            );
          })}
        </CutCards>
      </WorksheetPage>
    );
  });
}

/** The pairs of all rounds, every one of them once, on pages of similar size. A pair is never torn apart. */
function pagesOf(rounds: readonly MemoryRound[]): MemoryCard[][] {
  const cards = new Map(rounds.flatMap((round) => round.cards).map((card) => [card.key, card]));
  const pairs = [...new Set([...cards.values()].map(({ resourceId }) => resourceId))];
  const count = Math.ceil(pairs.length / PAIRS_PER_PAGE);
  return Array.from({ length: count }, (_, page) => {
    const here = pairs.slice(Math.round((page * pairs.length) / count), Math.round(((page + 1) * pairs.length) / count));
    return [...cards.values()].filter(({ resourceId }) => here.includes(resourceId));
  });
}

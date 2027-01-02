import { Drawing } from '@zero1/art';
import { AnswerBox, CutCards, ExercisePages, FitText, useWorksheet, WorksheetPage, WritingLine, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { deal, type Deal } from './deal.ts';
import type { OrderConfig, OrderRound } from './logic.ts';
import './order.css';
import type { PictureRound } from './Pictures.tsx';
import { sceneOf } from './scenes/index.ts';
import { PAPER } from './strings.ts';
import { picturesOf } from './tales.ts';
import { lineOf, useYears } from './tell.ts';

/** Millimetres: the room beside the number of an exercise. */
const WIDTH = 164;
/** Exercises that share a page. Words to write, long stories and the longest trains need more room. */
function perPage(rounds: readonly OrderRound[]) {
  if (rounds.some((round) => round.mode === 'words')) return 3;
  if (rounds[0]?.mode === 'story') return rounds.some((round) => round.mode === 'story' && picturesOf(round.id, round.count).length > 4) ? 2 : 3;
  return rounds.some((round) => round.mode === 'numbers' && round.values.length > 7) ? 4 : 5;
}

export function Worksheet({ config, rounds, env }: WorksheetProps<OrderConfig, OrderRound>) {
  const { t } = useLocale();
  if (config.mode === 'history') return rounds.map((round, i) => round.mode === 'history' && <Cards key={i} round={round} env={env} page={i + 1} pages={rounds.length} />);
  return (
    <ExercisePages items={rounds} perPage={perPage(rounds)} instruction={t(todoFor(rounds))}>
      {(round) => <Task round={round} dealt={deal(round, env.lang, env.numerals)} />}
    </ExercisePages>
  );
}

function todoFor(rounds: readonly OrderRound[]) {
  const [first] = rounds;
  if (first.mode !== 'numbers') return PAPER[first.mode];
  const down = rounds.filter((round) => round.mode === 'numbers' && round.down).length;
  return down === 0 ? PAPER.numbersUp : down === rounds.length ? PAPER.numbersDown : PAPER.numbersBoth;
}

function Task({ round, dealt }: { round: OrderRound; dealt: Deal }) {
  const { t } = useLocale();
  if (round.mode === 'story') return <PicturesToNumber round={round} dealt={dealt} />;
  const { cards, tray } = dealt;
  const isSentence = round.mode === 'sentence';
  const isWords = round.mode === 'words';
  const box = isWords ? 36 : Math.min(20, (WIDTH - 20) / cards.length - 2);
  // A card that lies in its place from the start is printed there as well.
  return (
    <div className="order-paper-task">
      <ul className="order-paper-cards">
        {tray.map((index) => (
          <li key={index} dir={round.mode === 'numbers' ? 'ltr' : undefined}>
            {t(cards[index].text)}
          </li>
        ))}
      </ul>
      {isSentence ? (
        <WritingLine height={12}>{t(cards.map(({ text }) => text).join(' '))}</WritingLine>
      ) : (
        <div className="order-paper-line">
          {round.mode === 'numbers' && <Way isBig={round.down} />}
          <ol className="order-paper-row" data-words={isWords || undefined}>
            {cards.map(({ id, text }, place) => (
              <li key={id} dir={round.mode === 'numbers' ? 'ltr' : undefined} data-long={text.length > 4 || undefined}>
                {place < round.given ? <Given size={box}>{t(text)}</Given> : <AnswerBox style={sized(box)}>{t(text)}</AnswerBox>}
              </li>
            ))}
          </ol>
          {round.mode === 'numbers' && <Way isBig={!round.down} />}
        </div>
      )}
    </div>
  );
}

/** A small and a big circle at the ends of a train say in which direction the numbers go. */
const Way = ({ isBig }: { isBig: boolean }) => <i className="order-paper-way" style={{ width: isBig ? '8mm' : '3.5mm', height: isBig ? '8mm' : '3.5mm' }} aria-hidden />;
const sized = (width: number) => ({ '--piece-w': `${width}mm`, '--piece-h': '15mm', width: `${width}mm`, height: '15mm' });
const Given = ({ size, children }: { size: number; children: string }) => (
  <span className="z1-print-box" style={sized(size)}>
    {children}
  </span>
);

function PicturesToNumber({ round, dealt: { cards, tray, orders } }: { round: Extract<OrderRound, { mode: 'story' }>; dealt: Deal }) {
  const { n } = useLocale();
  const all = [...orders[0].slice(0, round.given), ...tray];
  const cols = all.length > 4 ? 3 : all.length;
  const width = Math.min(52, (WIDTH - (cols - 1) * 3) / cols, all.length > 4 ? 44 : 52);
  return (
    <ul className="order-paper-pictures" style={{ gridTemplateColumns: `repeat(${cols}, ${width}mm)` }}>
      {all.map((index) => (
        <li key={index}>
          <Drawing svg={sceneOf(round.id, cards[index].value)} />
          <AnswerBox size={11}>{n(index + 1)}</AnswerBox>
        </li>
      ))}
    </ul>
  );
}

/** Real life is told on cards to cut out, two and two beside each other. */
function Cards({ round, env, page, pages }: { round: Extract<PictureRound, { mode: 'history' }>; page: number; pages: number } & Pick<WorksheetProps, 'env'>) {
  const { t, n } = useLocale();
  const { answers } = useWorksheet();
  const years = useYears(round.id);
  const { cards, tray } = deal(round, env.lang, env.numerals);
  return (
    <WorksheetPage instruction={t(PAPER.history)} page={page} pages={pages}>
      {/* Where the stage shows the years at the places, the paper shows them above the cards. */}
      {round.years === 'places' && !answers && (
        <ol className="order-paper-years">
          {cards.map(({ value }) => (
            <li key={value}>{years[value]}</li>
          ))}
        </ol>
      )}
      <CutCards cols={2} aspect={1.02} max={76}>
        {tray.map((index) => {
          const { value } = cards[index];
          return (
            <span key={index} className="order-paper-card">
              <Drawing svg={sceneOf(round.id, value)} />
              <span>
                <b>{answers ? `${n(index + 1)} · ${years[value]}` : round.years === 'cards' && years[value]}</b>
                <FitText>{t(lineOf(round.id, value))}</FitText>
              </span>
            </span>
          );
        })}
      </CutCards>
    </WorksheetPage>
  );
}

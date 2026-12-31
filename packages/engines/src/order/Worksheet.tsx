import { Drawing } from '@zero1/art';
import { AnswerBox, CutCards, ExercisePages, FitText, useWorksheet, WorksheetPage, WritingLine, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { deal, type Deal } from './deal.ts';
import type { OrderConfig, OrderRound } from './logic.ts';
import './order.css';
import type { PictureRound } from './Pictures.tsx';
import { sceneOf } from './scenes/index.ts';
import { PAPER } from './strings.ts';
import { lineOf, useYears } from './tell.ts';

/** Millimetres: the room beside the number of an exercise. */
const WIDTH = 164;
const PER_PAGE = { numbers: 5, letters: 5, sentence: 5, story: 3, history: 1 };

export function Worksheet({ config, rounds, env }: WorksheetProps<OrderConfig, OrderRound>) {
  const { t } = useLocale();
  if (config.mode === 'history') return rounds.map((round, i) => round.mode === 'history' && <Cards key={i} round={round} env={env} page={i + 1} pages={rounds.length} />);
  return (
    <ExercisePages items={rounds} perPage={PER_PAGE[config.mode]} instruction={t(todoFor(rounds))}>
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
  if (round.mode === 'story') return <PicturesToNumber round={round} dealt={dealt} />;
  const { cards, tray } = dealt;
  const isSentence = round.mode === 'sentence';
  // A card that lies in its place from the start is printed there as well.
  const box = Math.min(round.mode === 'words' ? 36 : 20, (WIDTH - 20) / cards.length - 2);
  return (
    <div className="order-paper-task">
      <ul className="order-paper-cards">
        {tray.map((index) => (
          <li key={index} dir={round.mode === 'numbers' ? 'ltr' : undefined}>
            {cards[index].text}
          </li>
        ))}
      </ul>
      {isSentence ? (
        <WritingLine height={13}>{cards.map(({ text }) => text).join(' ')}</WritingLine>
      ) : (
        <ol className="order-paper-row">
          {cards.map(({ id, text }, place) => (
            <li key={id} dir={round.mode === 'numbers' ? 'ltr' : undefined}>
              {place < round.given ? <Given size={box}>{text}</Given> : <AnswerBox style={sized(box)}>{<FitText>{text}</FitText>}</AnswerBox>}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
const sized = (width: number) => ({ '--piece-w': `${width}mm`, '--piece-h': '15mm', width: `${width}mm`, height: '15mm' });
const Given = ({ size, children }: { size: number; children: string }) => (
  <span className="z1-print-box" style={sized(size)}>
    <FitText>{children}</FitText>
  </span>
);

function PicturesToNumber({ round, dealt: { cards, tray, orders } }: { round: Extract<OrderRound, { mode: 'story' }>; dealt: Deal }) {
  const { n } = useLocale();
  const all = [...orders[0].slice(0, round.given), ...tray];
  const cols = all.length > 4 ? 3 : all.length;
  const width = Math.min(52, (WIDTH - (cols - 1) * 3) / cols, all.length > 4 ? 38 : 52);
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

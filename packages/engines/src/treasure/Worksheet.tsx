import type { CSSProperties, ReactNode } from 'react';
import { Drawing, Icon } from '@zero1/art';
import { AnswerBox, ExercisePages, Picture, useWorksheet, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale, type Phrase } from '@zero1/i18n';
import { ARROWS, Rose } from './Cards.tsx';
import { COIN, CROSS, PICTURES } from './drawings.ts';
import type { MapRound, TreasureConfig, TreasureRound } from './logic.ts';
import type { Find, Guide } from './plan.ts';
import './paper.css';
import './treasure.css';
import { PAPER } from './strings.ts';
import { useWords } from './useWords.ts';
import { follow, squaresOf, type Square } from './ways.ts';

/** Millimetres that a map can take on a sheet with two of them, with the signs at its edges. */
const ROOM = { width: 108, height: 94, largest: 24, sign: 10 } as const;
/** Ways with three or four parts are long sentences. They need the room more than the map does. */
const BESIDE_WORDS = 84;

const at = ({ x, y }: Square) => ({ '--x': x, '--y': y }) as CSSProperties;
/** On a map with letters the first place is told, and the others are seen: their names are written down. */
const isSeen = ({ guide }: MapRound, index: number) => guide === 'letters' && index > 0;

const TASKS: Record<Guide, Phrase> = { symbols: PAPER.symbols, letters: PAPER.letters, compass: PAPER.ways, arrows: PAPER.chain, words: PAPER.chain };
/** Ways that share a street lie beside each other, and every one is dashed differently. */
const BESIDE = 0.13;
const DASHES = ['none', '.02 .2', '.26 .2'];

/** The maps on paper: for crosses, for ways to draw, and for the names of squares. */
export function Worksheet({ rounds, env }: WorksheetProps<TreasureConfig, TreasureRound>) {
  const { t } = useLocale();
  const maps = rounds.filter((round) => round.kind === 'map');
  const guide = maps[0]?.guide;
  return (
    <ExercisePages items={maps} perPage={2} instruction={guide && t(TASKS[guide])}>
      {(round) => <Exercise round={round} resource={env.resource} />}
    </ExercisePages>
  );
}

function Exercise({ round, resource }: { round: MapRound; resource: WorksheetProps['env']['resource'] }) {
  const { n } = useLocale();
  const words = useWords(round);
  const { guide, finds, signs } = round;
  const picture = ({ item }: Find) => (item ? <Picture resource={resource(item)} still alt="" /> : <Drawing svg={COIN} />);
  return (
    <div className="trs-exercise">
      <PaperMap round={round} words={words} picture={picture} />
      <ul className="trs-tasks" data-guide={guide}>
        {guide === 'compass' && <li><Rose /></li>}
        {finds.map((find, i) => (
          <li key={i}>
            {find.from && <b className="trs-paper-number">{n(i + 1)}</b>}
            {guide === 'symbols' && (
              <>
                <span className="trs-paper-sign"><Drawing svg={PICTURES[signs.rows[find.at.y]]} /></span>
                <span className="trs-paper-sign"><Drawing svg={PICTURES[signs.cols[find.at.x]]} /></span>
              </>
            )}
            {guide === 'letters' && !isSeen(round, i) && <b className="trs-paper-code"><bdi>{words.place(find.at)}</bdi></b>}
            {isSeen(round, i) && (
              <>
                <span className="trs-paper-thing">{picture(find)}</span>
                <AnswerBox size={16}><b className="trs-paper-answer"><bdi>{words.place(find.at)}</bdi></b></AnswerBox>
              </>
            )}
            {(guide === 'compass' || guide === 'words') && <span>{words.order(find)}</span>}
            {guide === 'arrows' && find.legs.map(({ to, count }, leg) => <span key={leg} className="trs-paper-card">{n(count)}<Icon name={ARROWS[to]} /></span>)}
          </li>
        ))}
      </ul>
    </div>
  );
}

interface PaperMapProps {
  round: MapRound;
  words: ReturnType<typeof useWords>;
  picture(find: Find): ReactNode;
}

function PaperMap({ round, words, picture }: PaperMapProps) {
  const { n } = useLocale();
  const { answers } = useWorksheet();
  const { cols, rows, guide, signs, landmarks, finds } = round;
  const hasSigns = guide === 'symbols' || guide === 'letters';
  const sign = hasSigns ? ROOM.sign : 0;
  const isLong = (guide === 'compass' || guide === 'words') && finds.some(({ legs }) => legs.length > 2);
  const unit = Math.min(ROOM.largest, ((isLong ? BESIDE_WORDS : ROOM.width) - sign) / cols, (ROOM.height - sign) / rows);
  /** Everybody who follows cards begins here. */
  const start = guide === 'arrows' || guide === 'words' ? finds[0].from : null;
  return (
    <div className="trs-paper-map" dir="ltr" style={{ '--u': `${unit}mm`, '--sign': `${sign}mm`, width: `${cols * unit}mm`, height: `${rows * unit}mm` } as CSSProperties}>
      {squaresOf(round).map((square) => <i key={`${square.x} ${square.y}`} style={at(square)} />)}
      {landmarks.map((landmark) => <span key={landmark.id} style={at(landmark.at)}><Drawing svg={PICTURES[landmark.id]} /></span>)}
      {start && <span className="trs-paper-start" style={at(start)} />}
      {answers && (
        <svg viewBox={`0 0 ${cols} ${rows}`} aria-hidden="true">
          {finds.map(({ from, legs }, i) => {
            const middle = 0.5 + (i - (finds.length - 1) / 2) * BESIDE;
            return from && <polyline key={i} strokeDasharray={DASHES[i]} points={follow(from, legs).map(({ x, y }) => `${x + middle},${y + middle}`).join(' ')} />;
          })}
        </svg>
      )}
      {finds.map((find, i) => {
        if (isSeen(round, i)) return <span key={i} style={at(find.at)}>{picture(find)}</span>;
        if (!answers) return null;
        return <span key={i} className="trs-paper-cross" style={at(find.at)}>{find.from ? <b className="trs-paper-number">{n(i + 1)}</b> : <Drawing svg={CROSS} />}</span>;
      })}
      {hasSigns && Array.from({ length: cols }, (_, x) => (
        <span key={`x${x}`} className="trs-paper-edge" data-below style={at({ x, y: 0 })}>{guide === 'symbols' ? <Drawing svg={PICTURES[signs.cols[x]]} /> : <b>{words.columnSign(x)}</b>}</span>
      ))}
      {hasSigns && Array.from({ length: rows }, (_, y) => (
        <span key={`y${y}`} className="trs-paper-edge" style={at({ x: 0, y })}>{guide === 'symbols' ? <Drawing svg={PICTURES[signs.rows[y]]} /> : <b>{words.rowNumber(y)}</b>}</span>
      ))}
    </div>
  );
}

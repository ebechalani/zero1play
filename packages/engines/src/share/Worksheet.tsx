import { useRef } from 'react';
import type { Resource } from '@zero1/core';
import { AnswerBox, ExercisePages, Picture, useStageSize, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { fitThings, inRows, type Box } from './layout.ts';
import type { FriendId, ShareConfig, ShareRound } from './logic.ts';
import './paper.css';
import { PAPER, S } from './strings.ts';

/** Share with a pencil: draw what lies on every plate, and write the sum. */
export function Worksheet({ rounds, env, answers }: WorksheetProps<ShareConfig, ShareRound>) {
  const { t } = useLocale();
  const hasWishes = rounds.some(({ wish }) => wish !== null);
  const most = Math.max(...rounds.map(({ count }) => count));
  return (
    <ExercisePages items={rounds} perPage={most > 24 ? 3 : 4} instruction={t(hasWishes ? PAPER.wishes : PAPER.sum)}>
      {(round) => <Exercise {...{ round, answers, hasWishes }} resource={env.resource(round.resourceId)} />}
    </ExercisePages>
  );
}

function Exercise({ round: { friends, count, shares, each, rest, wish, hasJar }, resource, answers, hasWishes }: { round: ShareRound; resource: Resource | undefined; answers: boolean; hasWishes: boolean }) {
  const { t, n } = useLocale();
  const { sign, amount } = { sign: { more: '+', twice: '×', fewer: '−' }[wish?.kind ?? 'more'], amount: wish?.amount ?? 0 };
  const left = hasJar && (
    <span className="share-paper-left">
      {t(PAPER.left)}
      <AnswerBox size={11}>{n(rest)}</AnswerBox>
    </span>
  );
  return (
    <div className="share-paper">
      <Things resource={resource} count={count} className="share-paper-things" />
      <div className="share-paper-plates" dir="ltr">
        {friends.map((friend, i) => (
          <span key={friend} className="share-paper-seat">
            <Face id={friend} hasHat={wish?.kind === 'more' && wish.friend === i} />
            {wish?.friend === i && <b className="share-paper-wish">{sign}{n(amount)}</b>}
            <span className="share-paper-plate">{answers && <Things resource={resource} count={shares[i]} className="share-paper-share" />}</span>
            {hasWishes && <AnswerBox size={10}>{n(shares[i])}</AnswerBox>}
          </span>
        ))}
      </div>
      <div className="share-paper-foot">
        {!hasWishes && (
          <span className="share-paper-sum" dir="ltr">
            {n(count)} <i>{t(S.divided)}</i> {n(friends.length)} <i>=</i>
            <AnswerBox size={11}>{n(each)}</AnswerBox>
          </span>
        )}
        {left}
      </div>
    </div>
  );
}

/** Pictures in rows, as big as the paper allows. */
function Things({ resource, count, className }: { resource: Resource | undefined; count: number; className: string }) {
  const paper = useRef<HTMLSpanElement>(null);
  const { width, height } = useStageSize(paper);
  const box: Box = { x: 0, y: 0, width, height };
  const fit = fitThings(count, box, 44);
  return (
    <span ref={paper} className={className}>
      {width > 0 && inRows(count, box, fit).map(({ x, y }, i) => (
        <span key={i} style={{ left: x - fit.size / 2, top: y - fit.size / 2, width: fit.size, height: fit.size }}>
          <Picture resource={resource} still alt="" />
        </span>
      ))}
    </span>
  );
}

const EARS: Record<FriendId, string> = {
  bear: 'M8 14a7 7 0 1 1 9-8M52 14a7 7 0 1 0-9-8',
  panda: 'M8 14a7 7 0 1 1 9-8M52 14a7 7 0 1 0-9-8',
  mouse: 'M9 18a10 10 0 1 1 11-13M51 18a10 10 0 1 0-11-13',
  rabbit: 'M18 7C10-14 16-20 20-19S27-8 26 5M42 7C50-14 44-20 40-19S33-8 34 5',
  cat: 'M8 17V-3L22 5M52 17V-3L38 5',
  chick: 'M26 4 22-6M30 3V-9M34 4 38-6',
  elephant: 'M7 12C-8 4-10 34 6 34M53 12C68 4 70 34 54 34',
  frog: 'M9 13a8 8 0 1 1 14-8M51 13a8 8 0 1 0-14-8',
};

/** A friend in lines, so that no printer needs much ink. */
const Face = ({ id, hasHat }: { id: FriendId; hasHat: boolean }) => (
  <svg className="share-paper-face" viewBox="-10 -22 80 72" aria-hidden>
    <g fill="none" stroke="#1e2a5a" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round">
      <path d={EARS[id]} />
      <ellipse cx="30" cy="25" rx="26" ry="22" fill="#fff" />
      {id === 'elephant' ? <path d="M26 25V38Q27 46 38 44M34 25V35Q34 38 38 37" /> : <path d="M22 33Q26 37 30 33 34 37 38 33" />}
      {id !== 'elephant' && <ellipse cx="30" cy="28" rx="3" ry="2" fill="#1e2a5a" />}
      {hasHat && <path d="M18 4 31-20 41 3Q30 8 18 4Z" fill="#fff" />}
    </g>
    <circle cx="20" cy="21" r="2.800" fill="#1e2a5a" /><circle cx="40" cy="21" r="2.800" fill="#1e2a5a" />
  </svg>
);

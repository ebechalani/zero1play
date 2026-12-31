// What happens at the lock: pegs go in and out, the key turns, the lock answers sign by sign, and the door opens.
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { createRng } from '@zero1/core';
import { heard, useEnding, type Drop, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { cleverTries, countOf, goalsFor, isOpen, judge, signsOut, tipFor, type Attempt, type Lock, type Mark, type Tip } from './lock.ts';
import type { LockRound, SecretCodeConfig } from './logic.ts';
import { PEGS } from './pegs.tsx';
import { S } from './strings.ts';

/** A peg in the door. Where there are plenty of each sign, each peg has a name of its own. */
export interface Held {
  id: string;
  sign: number;
}
type Row = readonly (Held | null)[];

export const TRAY = 'tray';
export const placeId = (place: number) => `place-${place}`;
export const signId = (sign: number) => `sign-${sign}`;

/** Milliseconds: the key turns, a lamp lights up, everybody looks. */
const TURN = 620;
const LAMP = 340;
const LOOK = 520;
/** The door needs so long to open. */
const SWING = 1000;
const RANK: Record<Mark, number> = { here: 0, near: 1, out: 2 };

export function useLock({ round, roundIndex, env, api }: StageProps<SecretCodeConfig, LockRound>) {
  const { t, n, spoken, lang } = useLocale();
  const { code, places, repeats, tells } = round;
  const lock: Lock = round;

  const [row, setRow] = useState<Row>(() => code.map(() => null));
  const [wanted, setWanted] = useState(0);
  const [tries, setTries] = useState<readonly Attempt[]>([]);
  /** What the lock is saying right now, and how many lamps are lit. */
  const [answer, setAnswer] = useState<{ attempt: Attempt; lamps: number } | null>(null);
  /** The answer of the last try stays on the lamps until the row changes. Only where single pegs say nothing. */
  const [isFresh, setFresh] = useState(false);
  const [isUnlocked, setUnlocked] = useState(false);
  const [isTold, setTold] = useState(false);
  const [pegs, setPegs] = useState(0);
  /** Goes up when the key does not turn. `twin` is the try that was the same. */
  const [refusal, setRefusal] = useState<{ count: number; twin: number | null }>({ count: 0, twin: null });
  const [tips, setTips] = useState<{ told: Tip[]; out: number[]; answered: number }>({ told: [], out: [], answered: 0 });

  const explained = useRef(new Set<Mark>());

  const isStill = env.paused || env.reveal;
  const mayPlay = !isStill && !answer && !isUnlocked;
  const isFull = row.every((peg) => peg !== null);
  const tip = tips.told.at(-1) ?? null;
  const nameOf = (sign: number) => t(PEGS[sign]!.name);

  /* ---------- Pegs ---------- */

  const change = (next: Row, waiting: number) => {
    setRow(next);
    setFresh(false);
    const free = next.findIndex((peg, i) => !peg && i >= waiting);
    setWanted(free >= 0 ? free : next.findIndex((peg) => !peg));
  };
  const drop = ({ pieceId, targetId }: Drop) => {
    const from = row.findIndex((peg) => peg?.id === pieceId);
    const next = [...row];
    if (targetId === TRAY) {
      next[from] = null;
      return change(next, from);
    }
    const to = Number(targetId.slice(6));
    const peg = row[from] ?? { id: repeats ? `peg-${pegs}` : pieceId, sign: Number(pieceId.slice(5)) };
    // Two pegs in the door change places. One from the tray sends the other one home.
    if (from >= 0) next[from] = row[to]!;
    else setPegs(pegs + 1);
    next[to] = peg;
    change(next, to);
  };
  const ghostAt = (place: number) => (tip?.kind === 'row' ? tip.row[place] : tip?.kind === 'sure' && tip.place === place ? tip.sign : undefined);
  /** One tap is enough: a peg goes to the place that waits, and from there back home. Into a full row the child chooses. */
  const placeFor = (pieceId: string) => {
    if (row.some((peg) => peg?.id === pieceId)) return TRAY;
    const sign = Number(pieceId.slice(5));
    const meant = row.findIndex((peg, place) => !peg && ghostAt(place) === sign);
    return meant >= 0 ? placeId(meant) : wanted >= 0 ? placeId(wanted) : undefined;
  };

  /* ---------- The key ---------- */

  const refuse = (twin: number | null) => {
    setRefusal({ count: refusal.count + 1, twin });
    api.sfx('bump');
    const why = twin === null ? S.missing : S.tried;
    api.announce(t(why));
    void api.say(spoken(why));
  };
  const turn = () => {
    if (!mayPlay) return;
    if (!isFull) return refuse(null);
    const signs = row.map((peg) => peg!.sign);
    const twin = tries.findIndex((attempt) => attempt.row.every((sign, i) => sign === signs[i]));
    if (twin >= 0) return refuse(twin);
    api.sfx('turn');
    setRefusal({ ...refusal, twin: null });
    setAnswer({ attempt: { row: signs, marks: judge(signs, code) }, lamps: 0 });
  };
  /** What is told, one after the other. Where only the numbers are told, the good ones come first, so that nobody learns which peg is meant. */
  const lampsOf = ({ marks }: Attempt) => (tells === 'count' ? [...marks].sort((a, b) => RANK[a] - RANK[b]) : marks);

  const learn = (attempt: Attempt) => {
    // Each kind of answer is explained once in the first round, one after a try.
    if (roundIndex > 0) return;
    if (tells === 'count') return tries.length === 0 && void api.say(spoken(S.learnCount));
    const mark = (['near', 'out'] as const).find((mark) => attempt.marks.includes(mark) && !explained.current.has(mark));
    if (!mark) return;
    explained.current.add(mark);
    void api.say(spoken(mark === 'near' ? S.learnNear : S.learnOut));
  };
  const words = ({ row: signs, marks }: Attempt) =>
    tells === 'count'
      ? t(S.counts, { here: n(countOf(marks, 'here')), near: n(countOf(marks, 'near')) })
      : signs.map((sign, i) => `${nameOf(sign)} ${t(S[marks[i]!])}`).join(lang === 'ar' ? '، ' : ', ');
  const describe = (attempt: Attempt, index: number) => t(S.attempt, { n: n(index + 1), what: words(attempt) });

  const go = useEffectEvent(() => {
    const { attempt, lamps } = answer!;
    if (lamps < places) {
      const mark = lampsOf(attempt)[lamps]!;
      if (mark === 'here') api.note([72, 76, 79, 84, 88][lamps]!, { instrument: 'marimba', seconds: 0.4 });
      else if (mark === 'near') api.note(67, { instrument: 'marimba', seconds: 0.3 });
      else api.note(50, { instrument: 'woodblock', seconds: 0.2 });
      return setAnswer({ attempt, lamps: lamps + 1 });
    }
    const all = [...tries, attempt];
    setTries(all);
    setAnswer(null);
    setTips({ ...tips, told: [] });
    api.announce(describe(attempt, all.length - 1));
    if (isOpen(attempt.marks)) return unlock(all.length);
    learn(attempt);
    if (tells === 'count') return setFresh(true);
    // Pegs that are right stay, the others go home.
    const kept = row.map((peg, i) => (attempt.marks[i] === 'here' ? peg : null));
    setRow(kept);
    setWanted(kept.findIndex((peg) => !peg));
  });
  const lamps = answer?.lamps;
  useEffect(() => {
    if (lamps === undefined || isStill) return;
    const timer = setTimeout(go, (lamps === 0 ? TURN : lamps < places ? LAMP : LOOK) / env.speed);
    return () => clearTimeout(timer);
  }, [lamps, isStill, places, env.speed]);

  /* ---------- The end ---------- */

  const unlock = (count: number) => {
    const { good, great } = goalsFor(cleverTries(lock, code, round.seed));
    setUnlocked(true);
    api.markSolved();
    api.sfx('unlock');
    // Whoever opens the door has one star, and more for thinking.
    [true, count <= good, count <= great].forEach((correct, i) => api.attempt({ question: ['open', 'good', 'great'][i]!, correct, quiet: true }));
  };
  const greet = useEffectEvent(async () => {
    const item = env.resource(round.item ?? '');
    api.sfx('collect');
    api.mascot('surprised', 1600);
    api.announce(`${t(S.opened)} ${t(item?.name ?? S.treasure)}`);
    await heard(item ? api.sayResource(item) : api.say(spoken(S.treasure)), env.speed);
    setTold(true);
  });
  const isSwinging = isUnlocked && !isTold;
  useEffect(() => {
    if (!isSwinging || env.paused) return;
    const timer = setTimeout(() => void greet(), (env.reducedMotion ? 200 : SWING) / env.speed);
    return () => clearTimeout(timer);
  }, [isSwinging, env.paused, env.reducedMotion, env.speed]);
  useEnding(isUnlocked, isTold, env, api);

  /* ---------- Tips ---------- */

  const advise = useEffectEvent(() => {
    const next = tipFor(lock, tries, tips.told, createRng(round.seed + tries.length * 100 + tips.told.length));
    setTips({ told: [...tips.told, next], out: next.kind === 'out' ? [...tips.out, next.sign] : tips.out, answered: env.hint });
    // The places have to be free, or nobody could see what is meant. A sign that cannot be goes home to fall asleep.
    if (next.kind === 'out' && row.some((peg) => peg?.sign === next.sign)) change(row.map((peg) => (peg?.sign === next.sign ? null : peg)), 0);
    if (next.kind === 'row') change(row.map((peg, i) => (peg?.sign === next.row[i] ? peg : null)), 0);
    if (next.kind === 'sure' && row[next.place]?.sign !== next.sign) change(row.map((peg, i) => (i === next.place ? null : peg)), next.place);
    const why = next.kind === 'out' ? S.tipOut : next.kind === 'sure' ? S.tipSure : tries.length === 0 ? S.tipFirst : S.tipRow;
    api.announce(`${t(why)} ${next.kind === 'row' ? next.row.map(nameOf).join(' ') : nameOf(next.sign)}`);
    void api.say(spoken(why));
  });
  const wantsTip = env.hint > tips.answered && mayPlay;
  useEffect(() => {
    if (wantsTip) advise();
  }, [wantsTip]);

  /* ---------- What can be seen ---------- */

  const shown: Row = env.reveal ? code.map((sign, i) => ({ id: repeats ? `peg-x${i}` : signId(sign), sign })) : row;
  const lampAt = (place: number): Mark | null => {
    if (env.reveal || isUnlocked) return 'here';
    if (answer) return place < answer.lamps ? answer.attempt.marks[place]! : null;
    const sign = row[place]?.sign;
    return tries.some((attempt) => attempt.marks[place] === 'here' && attempt.row[place] === sign) ? 'here' : null;
  };
  /** Where only the numbers are told: how many are right, as far as the lock has counted. */
  const told = env.reveal || isUnlocked ? row.map(() => 'here' as const) : answer ? lampsOf(answer.attempt).slice(0, answer.lamps) : isFresh ? tries.at(-1)!.marks : null;
  const counts = tells === 'count' ? { isLit: told !== null, here: countOf(told ?? [], 'here'), near: countOf(told ?? [], 'near') } : null;
  const asleep = [...tips.out, ...(tells === 'full' ? signsOut(tries) : [])];

  return {
    row: shown, wanted: mayPlay ? wanted : -1, tries, tip, refusal, mayPlay, isFull, isUnlocked,
    isTurning: answer !== null, asleep, nameOf, describe, lampAt, counts,
    ghostAt: (place: number) => (mayPlay ? ghostAt(place) : undefined),
    choose: (place: number) => mayPlay && setWanted(place),
    drop, placeFor, turn,
    /** Nobody has touched anything yet. */
    isNew: roundIndex === 0 && tries.length === 0 && row.every((peg) => !peg) && mayPlay,
  };
}
export type LockGame = ReturnType<typeof useLock>;

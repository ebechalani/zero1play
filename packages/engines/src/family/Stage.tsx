import { useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties } from 'react';
import { stripTashkeel } from '@zero1/core';
import { FitText, heard, showPace, Tile, useEnding, useMarks, useStageSize, type PieceState, type StageProps } from '@zero1/engine-sdk';
import { walkWithArrows } from '@zero1/engine-sdk/layout/arrows.ts';
import { useLocale } from '@zero1/i18n';
import { Board } from './Board.tsx';
import { find, kinOf, type Kin } from './kin.ts';
import { seat } from './layout.ts';
import type { FamilyConfig, FamilyRound } from './logic.ts';
import { ME } from './plan.ts';
import { divide } from './room.ts';
import { S } from './strings.ts';
import { sentences, useReader } from './talk.ts';
import { Tree, type Look } from './Tree.tsx';
import './family.css';

/** Around everything, for rings and signs. */
const EDGE = 6;
/** Milliseconds for one step on the way through the tree, and how long a tried person keeps the family word. */
const STEP = 1100;
const TOLD = 2600;

/** "grand-mère" stays on one line. A longer word may break at its hyphens. */
const whole = (words: string) => words.replace(/\S+/g, (one) => (one.length > 12 ? one : one.replaceAll('-', '\u2060-\u2060')));

/** All words of a question are written in one size. This is how many letters the longest piece has that stays on one line. */
const longestPiece = (texts: readonly string[]) => Math.max(...texts.flatMap((text) => stripTashkeel(whole(text)).split(/[\s-](?!\u2060)/).map((piece) => piece.replaceAll('\u2060', '').length)));

/** Somebody plays with keys. Every round is a new stage, so this is remembered outside of it. */
let hasKeys = false;

export function Stage({ round, roundIndex, roundCount, env, api }: StageProps<FamilyConfig, FamilyRound>) {
  const { mode, people, from, to, kin, fits, choices, decoy, fresh } = round;
  const { t, spoken, lang } = useLocale();
  const words = useMemo(() => sentences(t, people), [t, people]);
  const aloud = useMemo(() => sentences(spoken, people), [spoken, people]);
  const seats = useMemo(() => seat(people), [people]);

  /** Who was found. When a word fits several people, each of them is right. */
  const [found, setFound] = useState<string | null>(null);
  const [isTold, setTold] = useState(false);
  const isShown = found !== null || env.reveal;
  const isOpen = !isShown && !env.paused;
  /** A menu is open: nobody walks or talks on behind it. */
  const isResting = env.paused && !env.reveal;
  const goal = found ?? to;
  const marks = useMarks(env.speed);
  const [tried, setTried] = useState<readonly string[]>([]);
  /** Whose caption tells for a moment who that is. */
  const [told, setToldAbout] = useState<string | null>(null);

  const reader = useReader([aloud.question(round), ...(mode === 'name' ? choices.map((one) => aloud.choice(from, one)) : [])], isOpen, env.speed, api);
  useEnding(found !== null, isTold, env, api);

  /* ---------- The way through the tree ---------- */

  const way = words.way(from, goal);
  const isHelped = env.hint > 0;
  // Whoever still has to find somebody is not led to the very end.
  const last = isShown || mode === 'name' ? way.ids.length : way.ids.length - 1;
  const [walked, setWalked] = useState(0);
  const isWalking = isHelped || isShown;
  useEffect(() => {
    if (!isWalking || isResting || walked >= last) return;
    const pace = env.reducedMotion ? 0 : isShown && !env.reveal ? 260 : showPace(way.ids.length + 1, STEP / env.speed);
    const timer = setTimeout(() => setWalked(env.reducedMotion ? last : walked + 1), walked === 0 && !env.reducedMotion ? 200 : pace);
    return () => clearTimeout(timer);
  }, [isWalking, isResting, isShown, walked, last, way.ids.length, env.reveal, env.reducedMotion, env.speed]);
  const lit = isWalking ? way.ids.slice(0, Math.min(walked, last)) : [];
  const isThere = isShown && walked >= way.ids.length;

  const clue = way.words.join(lang === 'ar' ? '، ' : ', ');
  const help = useEffectEvent(() => {
    if (!isOpen) return;
    reader.stop();
    const { words } = aloud.way(from, to);
    api.announce(clue);
    void api.say(words.join(lang === 'ar' ? '، ' : ', '));
  });
  useEffect(() => {
    if (env.hint === 1) help();
  }, [env.hint]);

  /* ---------- Answers ---------- */

  const solve = (id: string, element: HTMLElement) => {
    setFound(id);
    setWalked(0);
    api.sparkle(element);
    api.announce(words.fact(from, id));
  };
  const isSaid = useRef(false);
  const finish = useEffectEvent(async () => {
    if (isSaid.current) return;
    isSaid.current = true;
    await heard(api.say(aloud.fact(from, goal)), env.speed);
    setTold(true);
  });
  useEffect(() => {
    if (!isThere || isResting) return;
    const timer = setTimeout(() => void finish(), 350 / env.speed);
    return () => clearTimeout(timer);
  }, [isThere, isResting, env.speed]);

  const choose = (one: Kin, tile: HTMLElement) => {
    if (!isOpen) return;
    reader.stop();
    const correct = one === kin;
    api.attempt({ question: 'who', correct });
    if (correct) return solve(to, tile);
    marks.flash(one, 'retry');
    setTried([...tried, one]);
  };

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const touch = (id: string, button: HTMLElement) => {
    if (!isOpen) return;
    reader.stop();
    if (mode === 'find') {
      const correct = fits.includes(id);
      api.attempt({ question: 'who', correct });
      if (correct) return solve(id, button);
      marks.flash(id, 'retry');
      setTried([...tried, id]);
      setToldAbout(id);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setToldAbout(null), TOLD / env.speed);
      void api.say(aloud.fact(from, id));
      return;
    }
    // Everybody says hello with their name.
    api.sfx('pick');
    if (!env.reducedMotion) button.firstElementChild!.animate([{ transform: 'none' }, { transform: 'translateY(-14%) scale(1.05)', offset: 0.4 }, { transform: 'none' }], { duration: 420 / env.speed, easing: 'ease-out' });
    void api.say(id === ME ? spoken(S.thisIsMe) : aloud.nameOf(id));
  };

  /* ---------- How everything looks ---------- */

  const isNarrow = env.hint > 1;
  const stateOf = (one: Kin, i: number): PieceState => {
    if (isShown) return one === kin && (found !== null || isThere) ? 'correct' : 'disabled';
    const mark = marks.of(one);
    if (mark !== 'idle') return mark;
    // The first wrong word that was not tried yet keeps the right one company.
    const other = choices.find((choice) => choice !== kin && !tried.includes(choice)) ?? choices.find((choice) => choice !== kin);
    return isNarrow && one !== kin && choices[i] !== other ? 'disabled' : 'idle';
  };
  const lookOf = (id: string): Look => {
    if (isShown && id === goal) return isThere ? 'right' : mode === 'name' ? 'asked' : 'idle';
    if (marks.of(id) === 'retry') return 'retry';
    if (isShown) return lit.includes(id) ? 'way' : id === from && from !== ME ? 'asking' : 'idle';
    if (mode === 'name' && id === to) return 'asked';
    if (id === from) return from === ME ? 'idle' : 'asking';
    if (isNarrow && mode === 'find') return id === to || id === decoy ? 'glow' : lit.includes(id) ? 'way' : 'far';
    return lit.includes(id) ? 'way' : 'idle';
  };
  const captionOf = (id: string) => {
    if (isThere && id === goal) return { text: words.choice(from, kinTo(goal)!), isWord: true };
    const step = lit.indexOf(id);
    if (step >= 0 && way.ids.length > 1) return { text: way.words[step]!, isWord: true };
    if (told === id && !isShown) {
      const theirs = kinTo(id);
      if (theirs) return { text: words.choice(from, theirs), isWord: true };
    }
    return { text: words.nameOf(id), isWord: false };
  };
  const kinTo = (id: string) => kinOf(people, from, id);
  const isParty = found !== null && isThere && roundIndex === roundCount - 1;

  /* ---------- Room ---------- */

  const ref = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(ref);
  const isReady = width > 0;
  const room = useMemo(() => divide({ width: width - 2 * EDGE, height: height - 2 * EDGE }, seats, mode === 'name' ? choices.length : 0, env.scale), [width, height, seats, mode, choices.length, env.scale]);
  useEffect(() => {
    if (!isReady || !hasKeys || document.activeElement !== document.body) return;
    ref.current?.querySelector<HTMLElement>(mode === 'name' ? '.fam-words button' : '.fam-person')?.focus({ preventScroll: true });
  }, [isReady, mode]);

  const faces = mode === 'name' ? [{ person: find(people, to), look: 'asked' as const }, ...(from === ME ? [] : [{ person: find(people, from), look: 'asking' as const }])] : [{ person: find(people, from), look: from === ME ? ('me' as const) : ('asking' as const) }];
  return (
    <div
      ref={ref}
      className="fam-stage"
      data-still={env.reducedMotion || undefined}
      style={{ '--z1-speed': env.speed } as CSSProperties}
      onKeyDown={walkWithArrows}
      onKeyDownCapture={() => void (hasKeys = true)}
      onPointerDownCapture={() => void (hasKeys = false)}
    >
      {isReady && (
        <div className="fam-table" data-beside={room.isBeside || undefined} style={{ gap: room.gap }}>
          <Board
            size={room.board}
            isTall={room.isBeside}
            faces={faces}
            text={isThere ? words.fact(from, goal) : words.question(round)}
            way={isHelped && !isShown ? way.words.join(lang === 'ar' ? ' ← ' : ' → ') : null}
            isGlad={isThere}
            isReading={reader.at === 0}
            hear={isShown ? null : { label: t(S.hear), onPress: () => isOpen && reader.read() }}
          />
          <Tree
            people={people} seats={seats} room={room} label={t(S.tree)}
            way={lit.length > 0 ? [from, ...lit] : []}
            lookOf={lookOf} captionOf={captionOf} aboutOf={words.about}
            moodOf={(id) => (isParty || (isThere && (id === goal || id === from)) ? 'laugh' : 'smile')}
            fresh={fresh}
            isParty={isParty}
            onPress={touch}
          />
          {mode === 'name' && (
            <div role="group" aria-label={t(S.answers)} className="fam-words" style={{ gap: room.gap, gridTemplateColumns: `repeat(${room.cols}, ${room.word.width}px)`, '--letters': longestPiece(choices.map((one) => words.choice(from, one))) } as CSSProperties}>
              {choices.map((one, i) => (
                <span key={one} data-word={one} data-spoken={reader.at === i + 1 || undefined}>
                  <Tile state={stateOf(one, i)} size={room.word} onPress={(tile) => choose(one, tile)} className="fam-choice">
                    <FitText>{whole(words.choice(from, one))}</FitText>
                  </Tile>
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

import { useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { heard, useEnding, usePress, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Creature, type Pose } from './Creature.tsx';
import type { Group, MoreRound, Side } from './groups.ts';
import { arrangeGroups, pairUp, roomForGroups, type Arrangement } from './layout.ts';
import { INSTRUCTIONS, type CompareConfig } from './logic.ts';
import { hop, shake } from './moves.ts';
import { Finding, Question } from './Question.tsx';
import { S } from './strings.ts';
import { Things } from './Things.tsx';
import { useMisses } from './useMisses.ts';
import { useSentences } from './useSentences.ts';
import { useTold } from './useTold.ts';

const SIDES: readonly Side[] = ['left', 'right'];
type Answer = MoreRound['answer'];

/** Two trays full of things. Where are there more? */
export function More({ round, config, env, api }: StageProps<CompareConfig, MoreRound>) {
  const { t, n, spoken } = useLocale();
  const words = useSentences();
  const stage = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(stage);
  const [isSolved, setSolved] = useState(false);
  const [isHeard, setHeard] = useState(false);
  const { refused, misses, refuse } = useMisses<Answer>(env.speed);
  useEnding(isSolved, isHeard, env, api);

  const { left, right, ask, answer, isInTens, hasSame } = round;
  const isOver = isSolved || env.reveal;
  /** After a mistake the things look for partners by themselves: that shows why. */
  const help = Math.max(env.hint, misses > 0 ? 1 : 0);

  // The question changes from round to round only where a teacher or level 3 wants that. Then it is read out.
  const level = config.levels[env.difficulty];
  const say = (text: string) => void (env.paused || api.say(text));
  const askAloud = useEffectEvent(() => void api.say(spoken(INSTRUCTIONS[ask])));
  useEffect(() => {
    if (level.ask === 'both') askAloud();
  }, [level.ask]);

  const [first, second] = answer === 'right' ? [right.count, left.count] : [left.count, right.count];
  const sentence = answer === 'same' ? words.counts(S.areSame, first, second, 'subject') : words.counts(ask === 'more' ? S.isMore : S.isFewer, first, second);

  // Whoever can not read yet hears what a shown solution says.
  useTold(env.reveal ? 3 : env.hint, env.reveal ? sentence.spoken : spoken(env.hint > 1 ? S.here : isInTens ? S.tens : S.partner), api);

  const element = (what: Answer) => stage.current?.querySelector(`[data-answer="${what}"] > span`);
  const choose = (what: Answer) => {
    if (isOver || env.paused) return;
    if (what === 'same' && !hasSame) return hop(element(what), env);
    const correct = what === answer;
    api.attempt({ question: 'groups', correct });
    if (!correct) {
      shake(element(what), env);
      return refuse(what);
    }
    setSolved(true);
    hop(element(what), env);
    api.sparkle(element(what) ?? null);
    api.announce(sentence.shown);
    void heard(api.say(sentence.spoken), env.speed).then(() => setHeard(true));
  };

  const room = roomForGroups(width, height);
  const rim = Math.max(8, Math.min(room.side.width, room.side.height) * 0.05);
  const badge = Math.max(30, Math.min(66, room.side.height * 0.16));
  const inner = { width: room.side.width - 2 * rim, height: room.side.height - 2 * rim - badge };
  const arranged = useMemo(() => (width > 0 ? arrangeGroups(round, inner.width, inner.height) : null), [round, width, height, inner.width, inner.height]);
  const pairs = useMemo(() => (arranged && !isInTens ? pairUp(arranged[0].spots, arranged[1].spots) : []), [arranged, isInTens]);
  const showsPairs = (help > 0 || isOver) && !isInTens;

  const pose: Pose = isOver ? (left.count > right.count ? 'greater' : left.count < right.count ? 'less' : 'equal') : hasSame ? 'equal' : 'shut';
  const style = {
    '--z1-speed': env.speed, '--band': `${room.band}px`, '--gap': `${room.gap}px`, '--side-w': `${room.side.width}px`, '--side-h': `${room.side.height}px`,
    '--rim': `${rim}px`, '--badge': `${badge}px`, '--middle': `${room.middle.width}px`,
  } as CSSProperties;

  const tray = (side: Side, i: 0 | 1) => {
    const group = round[side];
    const look = isOver ? (answer === side || answer === 'same' ? 'right' : 'other') : refused === side ? 'refused' : help > 1 && answer === side ? 'hint' : 'idle';
    const alone = showsPairs && look !== 'other' ? new Set(group.count > pairs.length ? Array.from({ length: group.count }, (_, k) => k).filter((k) => !pairs.some((pair) => pair[i] === k)) : []) : undefined;
    return (
      <Tray key={side} side={side} look={look} label={nameOf(group)} badge={isOver ? n(group.count) : null} onTouch={() => choose(side)}>
        {arranged && (
          <>
            {arranged[i].boxes.map((box, k) => <i key={k} className="cmp-box" style={{ left: box.x, top: box.y, width: box.width, height: box.height }}>{(help > 0 || isOver) && <b>{n(10)}</b>}</i>)}
            <Things env={env} spots={arranged[i].spots} size={arranged[i].size} pictureId={group.pictureId} paint={i === 0 ? 'coral' : 'blue'} alone={alone} />
            {isInTens && (help > 0 || isOver) && <Loose arrangement={arranged[i]} text={n(group.count % 10)} count={group.count % 10} />}
          </>
        )}
      </Tray>
    );
  };
  const nameOf = ({ pictureId, count }: Group) => t(S.group, { name: (pictureId !== null && t(env.resource(pictureId)?.name)) || t(S.ball), n: n(count) });

  return (
    <div ref={stage} className="cmp-stage cmp-more" dir="ltr" data-wide={room.isWide || undefined} style={style}>
      {width > 0 && (
        <>
          <div className="cmp-band">
            {isOver ? <Finding text={sentence.shown} onTouch={() => say(sentence.spoken)} /> : <Question ask={ask} onTouch={() => say(spoken(INSTRUCTIONS[ask]))} />}
          </div>
          <div className="cmp-groups">
            {SIDES.map((side, i) => tray(side, i as 0 | 1))}
            <Middle pose={pose} isAnswer={hasSame} isOver={isOver} isRight={isOver && answer === 'same'} isHinted={help > 1 && answer === 'same' && !isOver} label={t(S.same)} onTouch={() => choose('same')} />
            {showsPairs && arranged && <Partners arranged={arranged} pairs={pairs} shift={room.side.width + (room.isWide ? room.middle.width + 2 * room.gap : room.gap)} rim={rim} />}
          </div>
        </>
      )}
    </div>
  );
}

interface TrayProps {
  side: Side;
  look: 'idle' | 'right' | 'other' | 'refused' | 'hint';
  label: string;
  /** How many there are, once everybody may know. */
  badge: string | null;
  onTouch(): void;
  children: ReactNode;
}

function Tray({ side, look, label, badge, onTouch, children }: TrayProps) {
  return (
    <button type="button" className="cmp-tray" data-answer={side} data-side={side} data-look={look} aria-label={label} {...usePress(onTouch)}>
      <span>
        <span className="cmp-inside">{children}</span>
        <b className="cmp-badge" data-shown={badge !== null || undefined}>{badge}</b>
      </span>
    </button>
  );
}

/** How many lie beside the boxes of ten. */
function Loose({ arrangement: { spots, size }, count, text }: { arrangement: Arrangement; count: number; text: string }) {
  if (count === 0) return null;
  const last = spots[spots.length - 1];
  return <b className="cmp-loose" style={{ left: `min(${last.x + size * 0.95}px, 100% - 0.35em)`, top: last.y }}>{text}</b>;
}

/** The hungry sign between the trays. Where both can have the same, it is an answer, too. */
function Middle({ pose, isAnswer, isOver, isRight, isHinted, label, onTouch }: { pose: Pose; isAnswer: boolean; isOver: boolean; isRight: boolean; isHinted: boolean; label: string; onTouch(): void }) {
  return (
    <button type="button" className="cmp-same" data-answer="same" data-button={(isAnswer && !isOver) || undefined} data-look={isRight ? 'right' : isHinted ? 'hint' : 'idle'} aria-label={label} aria-hidden={!isAnswer || undefined} tabIndex={isAnswer ? 0 : -1} {...usePress(onTouch)}>
      <span><Creature pose={pose} mood={isOver ? 'happy' : 'waiting'} /></span>
    </button>
  );
}

/** Lines from thing to thing. Whoever has none is left over. */
function Partners({ arranged: [a, b], pairs, shift, rim }: { arranged: [Arrangement, Arrangement]; pairs: [number, number][]; shift: number; rim: number }) {
  return (
    <svg className="cmp-partners" aria-hidden>
      {pairs.map(([i, k], at) => {
        const [from, to] = [a.spots[i], b.spots[k]];
        const [ax, ay, bx, by] = [from.x + rim, from.y + rim, to.x + rim + shift, to.y + rim];
        // The line goes from edge to edge, so that it crosses nobody's face.
        const away = (size: number) => (size * 0.55) / Math.hypot(bx - ax, by - ay);
        const [s, e] = [away(a.size), away(b.size)];
        const [x1, y1, x2, y2] = [ax + (bx - ax) * s, ay + (by - ay) * s, bx - (bx - ax) * e, by - (by - ay) * e];
        return (
          <g key={i} style={{ '--at': at } as CSSProperties}>
            <path d={`M${x1} ${y1}L${x2} ${y2}`} />
            <circle cx={x1} cy={y1} r="6" />
            <circle cx={x2} cy={y2} r="6" />
          </g>
        );
      })}
    </svg>
  );
}

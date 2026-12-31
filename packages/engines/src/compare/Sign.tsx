import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from 'react';
import { heard, useEnding, usePress, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Creature, type Pose } from './Creature.tsx';
import { roomForSign } from './layout.ts';
import type { CompareConfig } from './logic.ts';
import { hop, shake } from './moves.ts';
import { LineHelp } from './LineHelp.tsx';
import { NumberCard } from './NumberCard.tsx';
import { Finding } from './Question.tsx';
import { RELATIONS, type Relation, type SignRound, type Value } from './sides.ts';
import { S } from './strings.ts';
import { useMisses } from './useMisses.ts';
import { useSentences } from './useSentences.ts';
import { useTold } from './useTold.ts';

const NAMES = { less: S.less, equal: S.equal, greater: S.greater };
const SENTENCES = { less: S.isLess, equal: S.isEqual, greater: S.isGreater };
/** What is on the keys of a keyboard. The arrows open the mouth to their side. */
const KEYS: Record<string, Relation> = { '<': 'less', '=': 'equal', '>': 'greater' };

/** Two numbers, and between them the hungry sign. Three signs below tell it where to open its mouth. */
export function Sign({ round, env, api }: StageProps<CompareConfig, SignRound>) {
  const { t, spoken } = useLocale();
  const words = useSentences();
  const stage = useRef<HTMLDivElement>(null);
  const mouth = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(stage);
  const [isSolved, setSolved] = useState(false);
  const [isHeard, setHeard] = useState(false);
  const { refused, misses, refuse } = useMisses<Relation>(env.speed);
  useEnding(isSolved, isHeard, env, api);

  const { left, right, answer, hasDots } = round;
  const isOver = isSolved || env.reveal;
  const help = Math.max(env.hint, misses > 1 ? 1 : 0);
  const sentence = words.compared(SENTENCES[answer], left, right, answer === 'equal' ? 'object' : 'after-min');
  useTold(env.reveal ? 3 : env.hint, env.reveal ? sentence.spoken : env.hint === 1 ? spoken(S.line) : '', api);

  const choose = (relation: Relation) => {
    if (isOver || env.paused) return;
    const correct = relation === answer;
    api.attempt({ question: 'sign', correct });
    if (!correct) {
      shake(mouth.current, env);
      return refuse(relation);
    }
    setSolved(true);
    api.sparkle(mouth.current);
    api.announce(sentence.shown);
    void heard(api.say(sentence.spoken), env.speed).then(() => setHeard(true));
  };
  const press = useEffectEvent((event: KeyboardEvent) => {
    const relation = KEYS[event.key];
    if (relation && !event.repeat && !event.ctrlKey && !event.metaKey) choose(relation);
  });
  useEffect(() => {
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, []);
  const touchNumber = (side: Value, card: HTMLElement) => {
    if (env.paused) return;
    hop(card.firstElementChild, env);
    void api.say(words.name(side));
  };

  const room = roomForSign(width, height);
  const pose: Pose = isOver ? answer : (refused ?? 'shut');
  const style = {
    '--z1-speed': env.speed, '--band': `${room.band}px`, '--gap': `${room.gap}px`, '--button': `${room.button}px`, '--middle': `${room.mouth}px`,
    '--side-w': `${room.card.width}px`, '--side-h': `${room.card.height}px`,
  } as CSSProperties;
  const card = (value: Value, side: 'left' | 'right') => (
    <NumberCard side={side} value={value} room={room.card} hasDots={hasDots} showsResult={help > 0 || isOver} look={!isOver ? 'idle' : answer === 'equal' || (answer === 'greater') === (side === 'left') ? 'right' : 'other'} onTouch={(element) => touchNumber(value, element)} />
  );
  return (
    <div ref={stage} className="cmp-stage cmp-sign" dir="ltr" style={style}>
      {width > 0 && (
        <>
          <div className="cmp-band">
            {isOver ? (
              <Finding text={sentence.shown} onTouch={() => void (env.paused || api.say(sentence.spoken))} />
            ) : (
              help > 0 && <LineHelp left={left} right={right} width={Math.min(width - 16, 860)} height={room.band} />
            )}
          </div>
          <div className="cmp-row">
            {card(left, 'left')}
            <div ref={mouth} className="cmp-mouth">
              <Creature pose={pose} mood={isSolved ? 'eating' : env.reveal ? 'happy' : refused ? 'no' : 'waiting'} />
            </div>
            {card(right, 'right')}
          </div>
          <div className="cmp-choices" role="group" aria-label={t(S.signs)}>
            {RELATIONS.map((relation) => (
              <Choice key={relation} relation={relation} label={t(NAMES[relation])} look={isOver ? (relation === answer ? 'right' : 'other') : relation === refused ? 'refused' : help > 1 && relation === answer ? 'hint' : 'idle'} onTouch={() => choose(relation)} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

const Choice = ({ relation, label, look, onTouch }: { relation: Relation; label: string; look: string; onTouch(): void }) => (
  <button type="button" className="cmp-choice" data-relation={relation} data-look={look} aria-label={label} {...usePress(onTouch)}>
    <span><Creature pose={relation} /></span>
  </button>
);

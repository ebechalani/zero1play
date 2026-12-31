import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { Icon } from '@zero1/art';
import { FitPieces, FitText, useChoices, useEnding, usePress, useStageSize, WordTile, type StageProps } from '@zero1/engine-sdk';
import { weekFrom } from './dates.ts';
import type { CalendarConfig } from './logic.ts';
import { Paints } from './Paints.tsx';
import { hubUnit, PIECE_SHAPE, planRingRoom, type RingPlan } from './ring.ts';
import { RingBoard, RingButton, RingPiece } from './Ring.tsx';
import { around, endOf, RING_SIZE, type StepsRound } from './rounds.ts';
import { S } from './strings.ts';
import { useHops } from './useHops.ts';
import { useSpokenSolution, useVoice } from './useVoice.ts';
import { useWords } from './useWords.ts';

const SCALE = [0, 2, 4, 5, 7, 9, 11];
/** How far the first hint counts along. */
const SHARE = 0.5;

/** Which month comes five months after October? On the ring it can be counted. Without the names it has to be known. */
export function Steps({ round, config, env, api }: StageProps<CalendarConfig, StepsRound>) {
  const { ring, start, add, choices: names } = round;
  const words = useWords(env.lang, config.monthNames);
  const order = useMemo(() => (ring === 'week' ? weekFrom(config.firstDay) : Array.from({ length: RING_SIZE[ring] }, (_, i) => i)), [ring, config.firstDay]);
  const box = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(box);
  const room = useMemo(() => (width > 0 ? planRingRoom(order.length, { width: width - 8, height: height - 8 }, names.length, Object.values(HUB_SHAPES)) : null), [width, height, order.length, names.length]);

  const answer = endOf(round);
  const isBlind = names.length > 0;
  const steps = Math.abs(add);
  const way = Math.sign(add);
  const [isFound, setFound] = useState(false);
  const name = (item: number) => words.itemName(ring, item);
  const voice = useVoice(env, api, words.askSteps(round));
  const saying = words.spoken(S.found, { name: name(answer) });
  const finish = () => voice.end(saying);
  const choices = useChoices({
    env, api, ids: (isBlind ? names : order).map(String), answerId: String(answer), question: 'steps',
    onRight() {
      setFound(true);
      if (env.reducedMotion) finish();
    },
  });
  const isOver = isFound || env.reveal;
  const hops = useHops({
    steps, isGoing: isOver, env,
    onStep(step) {
      api.note(60 + 12 * Math.floor((step - 1) / 7) + SCALE[(step - 1) % 7], { instrument: 'marimba', seconds: 0.4 });
      if (step === steps && isFound) finish();
    },
  });
  useEnding(isFound, voice.isHeard, env, api);

  const counted = isOver ? hops : env.hint > 1 ? steps : env.hint > 0 ? Math.max(1, Math.floor(steps * SHARE)) : 0;
  // Whoever goes around more than once sees the last number that a place got.
  const stepsOn = new Map(Array.from({ length: counted }, (_, i) => [around(start + way * (i + 1), order.length), i + 1]));
  const isDone = isOver && hops === steps;
  useSpokenSolution(env.reveal && isDone, () => voice.say(saying), steps);
  const touch = (item: number, element: HTMLElement) => {
    if (isOver || env.paused) return;
    if (item !== start && !isBlind) choices.choose(String(item), element);
    if (item !== answer && (!isBlind || item === start)) voice.say(name(item));
  };

  const phrase = words.t(words.steps(round));
  return (
    <div ref={box} className="cal-ring-stage cal-ring-room" data-direction={room?.direction} style={{ '--z1-speed': env.speed } as CSSProperties}>
      <Paints />
      {room && (
        <>
          <RingBoard
            ring={ring} order={order} plan={room.plan} size={room.ring} marker={{ place: order.indexOf(around(start + way * hops, order.length)), hops }}
            hub={<StepsHub plan={room.plan} count={words.n(steps)} phrase={phrase} isBack={add < 0} label={words.t(S.listen, { text: words.t(words.askSteps(round)) })} onListen={voice.ask} />}
          >
            {(item) => {
              const state = isDone && item === answer ? 'correct' : isBlind || isOver || item === start ? 'idle' : choices.stateOf(String(item));
              const isHidden = isBlind && item !== start && !isDone;
              const step = stepsOn.get(item);
              const piece = <RingPiece ring={ring} item={item} name={words.capital(words.t(name(item)))} isHidden={isHidden} state={state} step={step === undefined ? undefined : words.n(step)} />;
              if (isHidden) return piece;
              return <RingButton label={words.t(name(item))} onPress={(element) => touch(item, element)}>{piece}</RingButton>;
            }}
          </RingBoard>
          {isBlind && (
            <div className="z1-stage-tray cal-ring-tray" style={{ width: room.tray.width, height: room.tray.height }}>
              <FitPieces count={names.length} gap={8} aspect={room.direction === 'column' ? 2.1 : PIECE_SHAPE * 1.5}>
                {names.map((item) => <WordTile key={item} text={words.capital(words.t(name(item)))} state={choices.stateOf(String(item))} onPress={(tile) => {
                  const isOpen = !isOver && !env.paused;
                  choices.choose(String(item), tile);
                  if (isOpen && item !== answer) voice.say(name(item));
                }} />)}
              </FitPieces>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** The number beside the words, or above them, measured by the size of the number. */
const HUB_SHAPES = { row: { width: 2.7, height: 1.06 }, column: { width: 1.55, height: 1.95 } };

/** The question in the middle of the ring: how many steps, which way around, and from where. */
function StepsHub({ plan, count, phrase, isBack, label, onListen }: { plan: RingPlan; count: string; phrase: string; isBack: boolean; label: string; onListen(): void }) {
  const press = usePress<HTMLButtonElement>(onListen);
  const [beside, below] = [hubUnit(plan, HUB_SHAPES.row, 1.35), hubUnit(plan, HUB_SHAPES.column, 1.35)];
  const isStacked = below > beside;
  return (
    <button type="button" className="cal-steps-hub" data-stacked={isStacked || undefined} style={{ '--hub': `${Math.max(beside, below)}px` } as CSSProperties} aria-label={label} {...press}>
      <span className="cal-steps-turn">
        <svg viewBox="0 0 100 100" aria-hidden style={isBack ? { transform: 'scaleX(-1)' } : undefined}>
          <path d="M22 78A39 39 0 1 1 82 72" fill="none" stroke="#F4525C" strokeWidth="11" strokeLinecap="round" /><path d="M66 71 87 86 92 60Z" fill="#F4525C" stroke="#F4525C" strokeWidth="6" strokeLinejoin="round" />
        </svg>
        <b>{count}</b>
      </span>
      <span className="cal-steps-text"><FitText dir="auto">{phrase}</FitText></span>
      <Icon name="sound" />
    </button>
  );
}

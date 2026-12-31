import { useRef, useState, type CSSProperties } from 'react';
import { NumberPad, PadStage, useKeys, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { RoundButton } from '@zero1/ui';
import './guess.css';
import type { NumberRound, SecretCodeConfig } from './logic.ts';
import { Rope, Stones } from './Line.tsx';
import { Sky } from './Sky.tsx';
import { kindFor, skyRoom, spotOf } from './skyRoom.ts';
import { S } from './strings.ts';
import { useGuess, type GuessGame } from './useGuess.ts';

type GuessProps = StageProps<SecretCodeConfig, NumberRound>;

/** Somebody thinks of a number, and a balloon says where to look for it. */
export function Guess(props: GuessProps) {
  const game = useGuess(props);
  return props.round.input === 'pad' ? <Written game={game} {...props} /> : <World game={game} {...props} />;
}

/** The number is written, on the screen or with the keys of a keyboard. */
function Written({ game, ...props }: GuessProps & { game: GuessGame }) {
  const { round, env } = props;
  const [typed, setTyped] = useState('');
  const isClosed = !game.mayPlay;
  const write = (sign: string): void | false => {
    if (isClosed) return;
    const next = typed + sign;
    if (!/^[1-9]\d*$/.test(next) || Number(next) > round.max) return false;
    game.goOn();
    setTyped(next);
  };
  const erase = () => setTyped(typed.slice(0, -1));
  const enter = () => {
    if (isClosed || typed === '') return;
    game.ask(Number(typed));
    setTyped('');
  };
  useKeys({ lang: env.lang, paused: isClosed, signs: 'digits', onSign: write, onDelete: erase, onEnter: enter });
  return (
    <PadStage kind="numbers" pad={<NumberPad paused={isClosed} onKey={write} onDelete={erase} onEnter={enter} />}>
      <World game={game} typed={typed} {...props} />
    </PadStage>
  );
}

/** The sky with the balloon, the line below it, and the buttons of a long line. */
function World({ game, typed, round, env }: GuessProps & { game: GuessGame; typed?: string }) {
  const { t, n } = useLocale();
  const box = useRef<HTMLDivElement>(null);
  const size = useStageSize(box);
  const kind = kindFor(round.max, round.input);
  const hasButtons = kind === 'rope' && round.input === 'line';
  if (size.width === 0) return <div ref={box} className="sg-stage" />;
  const room = skyRoom(size, kind, round.max, hasButtons, env.scale);
  const { span, at, mayPlay, phase } = game;
  const spot = at === null ? room.sky.width / 2 : spotOf(at, span, room, kind);
  const value = at ?? span.low;
  const nudge = (by: number) => game.move(value + by);
  return (
    <div ref={box} className="sg-stage" data-low={room.isLow || undefined} dir="ltr" style={{ '--z1-speed': env.speed } as CSSProperties}>
      <div className="sg-world" style={{ width: room.sky.width, height: room.sky.height + room.strip, '--k': room.zoom } as CSSProperties}>
        <Sky game={game} room={room} spot={spot} typed={typed} isStones={kind === 'stones'} env={env} />
        {kind === 'stones' ? <Stones game={game} room={room} max={round.max} /> : <Rope game={game} room={room} canSlide={hasButtons} />}
      </div>
      {hasButtons && (
        <div className="sg-buttons" style={{ '--b': `${room.buttons}px` } as CSSProperties}>
          <RoundButton icon="minus" label={t(S.less)} color="white" disabled={!mayPlay} onClick={() => nudge(-1)} />
          <RoundButton size="lg" icon="check" label={t(S.ask, { n: n(value) })} color="leaf" disabled={!mayPlay} className={at !== null && phase === 'choose' && mayPlay ? 'sg-ask sg-ready' : 'sg-ask'} sound={null} onClick={() => (at === null ? game.move(value) : game.ask(value))} />
          <RoundButton icon="plus" label={t(S.more)} color="white" disabled={!mayPlay} onClick={() => nudge(1)} />
        </div>
      )}
    </div>
  );
}

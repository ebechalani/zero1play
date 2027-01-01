import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { useNumberVoice } from '../counting/counting.ts';
import { MatchTable } from '../kit/match/MatchTable.tsx';
import { other, type Side } from '../kit/match/rules.ts';
import { growing } from '../kit/match/search.ts';
import { useMatch } from '../kit/match/useMatch.ts';
import { advise, answerOf, STRENGTHS, TIPS } from './friends.ts';
import { chooseLayout } from './geometry.ts';
import type { MancalaConfig, MancalaRound } from './logic.ts';
import './mancala.css';
import { seedRules, sow, startOf, type Game } from './rules.ts';
import { SeedBoard } from './SeedBoard.tsx';
import { framesOf, pilesOf, timeOf, useSowing, type Frame } from './sowing.ts';
import { S, WORDS } from './strings.ts';

/** Every seed of a move sounds a little higher than the one before. */
const STEPS = [0, 2, 4, 7, 9];
const climbing = (index: number) => 55 + STEPS[index % 5]! + 12 * Math.floor(index / 5);

export function Stage({ round, roundIndex, roundCount, env, api }: StageProps<MancalaConfig, MancalaRound>) {
  const { t, n, spoken } = useLocale();
  const { say } = useNumberVoice(api, env.held);
  const { cols, chain, seeds, begins, aloud, numbers } = round;
  const game = useMemo<Game>(() => ({ cols, chain }), [cols, chain]);
  const rules = useMemo(() => seedRules(game), [game]);
  // Zero always has the ring, also when it is the friend.
  const child: Side = env.friend === 'zero' ? 1 : 0;
  const start = useMemo(() => startOf(game, seeds, begins === 'child' ? child : other(child)), [game, seeds, begins, child]);

  const harvest = (taken: number, high: number) => {
    for (let i = 0; i < Math.min(taken, 4); i++) api.note(67 + high * 2 + i * 5, { instrument: 'kalimba', seconds: 0.5, volume: 0.7 });
  };
  /** Two things that nobody expects are said. */
  const explainEnd = ({ kind }: Frame) => {
    if (kind === 'spare' || kind === 'gather') void api.say(spoken(kind === 'spare' ? S.spared : S.gather));
  };
  /** Matches that the friend has won in this round. */
  const [losses, setLosses] = useState(0);
  const strength = growing(STRENGTHS[round.friend], roundIndex, roundCount);
  const match = useMatch({
    rules,
    start,
    child,
    seed: round.seed,
    strength,
    tips: TIPS,
    // A friend that plans ahead looks at many positions, so the kit lets it think between two pictures.
    choose: round.friend === 'strong' && losses === 0 ? undefined : (state, rng, why) => (why === 'tip' ? advise(state, game) : answerOf(round.friend, strength, state, rng, game, losses)),
    // The friend waits until the last seed lies still.
    takes: (pit, state) => timeOf(framesOf(pilesOf(state), state, pit, game, aloud)),
    describe: (pit, state) => {
      const { taken, after } = sow(state, pit, game);
      const place = { pit: n((pit % cols) + 1) };
      return taken.length > 0 ? t(S.harvest, { ...place, n: n(after.stores[state.turn] - state.stores[state.turn]) }) : t(S.pit, { n: place.pit });
    },
    onMove: (pit, by, state) => {
      // Nothing moves in calm mode, so the whole move sounds at once.
      const { taken, after } = sow(state, pit, game);
      if (!env.reducedMotion || taken.length === 0) api.sfx('drop');
      else {
        harvest(taken.length + 1, 0);
        if (aloud) say(after.stores[by]);
      }
      if (env.reducedMotion) explainEnd(framesOf(pilesOf(state), state, pit, game, aloud).at(-1)!);
    },
    words: WORDS,
    env,
    api,
  });

  const isLost = match.ending?.isChoice === true;
  useEffect(() => {
    if (isLost) setLosses((count) => count + 1);
  }, [isLost]);

  const onFrame = (frame: Frame, index: number, frames: readonly Frame[]) => {
    const { kind, piles } = frame;
    if (kind === 'sow') {
      api.note(climbing(index - 1), { instrument: 'marimba', seconds: 0.3 });
      if (aloud) say(index);
    }
    if (kind === 'take') {
      harvest(frame.moving.length, frames.slice(0, index).filter((one) => one.kind === 'take').length);
      // What is in the tray now, once everything is there.
      if (aloud && frames[index + 1]?.kind !== 'take' && match.last !== null) say(piles[2 * cols + (match.last < cols ? 0 : 1)]!.length);
    }
    if (kind === 'gather') api.sfx('whoosh');
    explainEnd(frame);
  };
  const sowing = useSowing({ match, game, aloud, env, onFrame });

  // A tip that is a harvest says so.
  const { tip, state } = match;
  const explain = useEffectEvent((pit: number) => sow(state, pit, game).taken.length > 0 && void api.say(spoken(S.tip)));
  useEffect(() => {
    if (tip !== null) explain(tip);
  }, [tip]);

  const area = useRef<HTMLDivElement>(null);
  const stage = useStageSize(area);
  const layout = useMemo(() => chooseLayout({ cols, numbers, isLeft: env.dir === 'ltr' }, stage), [cols, numbers, env.dir, stage]);
  return (
    <div ref={area} className="mc-area">
      <MatchTable match={match} env={env} aspect={layout.width / layout.height}>
        {(size) => <SeedBoard match={match} round={round} game={game} layout={layout} sowing={sowing} size={size} env={env} api={api} />}
      </MatchTable>
    </div>
  );
}

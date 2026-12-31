import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { MatchTable } from '../kit/match/MatchTable.tsx';
import { other, type Side } from '../kit/match/rules.ts';
import { useMatch } from '../kit/match/useMatch.ts';
import { boardFor } from './board.ts';
import { Board } from './Board.tsx';
import { strengthOf } from './friends.ts';
import { chooseRacks, unitsOf } from './layout.ts';
import type { MillConfig, MillRound } from './logic.ts';
import './mill.css';
import { Rack } from './Rack.tsx';
import { millRules, startOf, type MillMove, type MillState } from './rules.ts';
import { S, wordsFor } from './strings.ts';
import { useHistory } from './useHistory.ts';
import { timeOf } from './useTravel.ts';

/** Three notes together, for a mill. */
const CHORD = [72, 76, 79];
/** Milliseconds after a move until its chord has rung out. Then there is room for a voice. */
const RINGS = 850;

export function Stage({ config, round, roundIndex, roundCount, env, api }: StageProps<MillConfig, MillRound>) {
  const { t, n, spoken } = useLocale();
  const root = useRef<HTMLDivElement>(null);
  const stage = useStageSize(root);
  const board = boardFor(round.board);
  const rules = useMemo(() => millRules(board, { flies: round.flies, lid: round.lid }), [board, round.flies, round.lid]);
  // Zero always has the rings, also when it is the friend.
  const child: Side = env.friend === 'zero' ? 1 : 0;
  const [reason, setReason] = useState<ReturnType<typeof rules.reason>>(null);
  const history = useHistory(config.history && roundIndex === roundCount - 1 ? spoken(S.history) : null, env, api);

  const placeName = (at: number) => t(S.place, { row: n(board.places[at]!.y + 1), col: n(board.places[at]!.x + 1) });
  const describe = (move: MillMove) => {
    if ('take' in move) return t(S.took, { place: placeName(move.take) });
    return move.from === undefined ? placeName(move.to) : t(S.slid, { from: placeName(move.from), to: placeName(move.to) });
  };
  const landing = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(landing.current), []);
  const onMove = (move: MillMove, _: Side, state: MillState) => {
    const next = rules.play(state, move);
    setReason(rules.reason(next));
    const flies = 'to' in move && rules.canFly(state, state.turn);
    if ('take' in move || flies) api.sfx('whoosh');
    else if (move.from !== undefined) api.sfx('step');
    // The rest is heard when the piece has arrived.
    clearTimeout(landing.current);
    landing.current = setTimeout(() => {
      if ('to' in move && move.from === undefined) api.sfx('drop');
      if (next.isMill) for (const pitch of CHORD) api.note(pitch, { instrument: 'marimba', volume: 0.7 });
    }, env.reducedMotion ? 0 : timeOf(move, flies) / env.speed);
  };
  const match = useMatch({
    rules,
    start: startOf(board, round.begins === 'child' ? child : other(child)),
    child,
    seed: round.seed,
    strength: strengthOf(round, roundIndex, roundCount),
    describe,
    takes: (move, state) => timeOf(move, 'to' in move && rules.canFly(state, state.turn)),
    onMove,
    words: wordsFor(reason),
    env,
    api: history.api,
  });
  const { state, moves } = match;

  /* Whoever cannot read hears once what is new: taking, sliding, flying. */
  const phase = moves.length === 0 ? null : state.isMill ? 'take' : state.hand[state.turn] > 0 ? 'put' : rules.canFly(state, state.turn) ? 'fly' : 'slide';
  const told = useRef(new Set<string>());
  const tell = useEffectEvent(() => {
    if (phase === null || phase === 'put' || told.current.has(phase)) return;
    told.current.add(phase);
    // From the second match on, everybody knows how the pieces move.
    if (phase === 'slide' && roundIndex > 0) return;
    api.announce(t(S[phase]));
    void api.say(spoken(S[phase]));
  });
  useEffect(() => {
    const timer = setTimeout(tell, phase === 'take' ? RINGS / env.speed : 0);
    return () => clearTimeout(timer);
  }, [phase, env.speed]);

  const racks = chooseRacks(stage, board);
  const units = unitsOf(board, racks);
  const rack = (side: Side) => <Rack side={side} board={board} state={state} name={match.names[side]} isNext={moves.length > 0 && state.turn === side && phase === 'put'} />;
  return (
    <div ref={root} className="ml-stage">
      <MatchTable match={match} env={history.isTelling ? { ...env, paused: true } : env} aspect={units.width / units.height} extra={racks === 'plates' ? rack : undefined}>
        {(size) => (
          <Board match={match} rules={rules} round={round} racks={racks} rack={rack} unit={size.width / units.width} isMirrored={env.dir === 'rtl'} placeName={placeName} env={env} api={api}>
            {history.isTelling && (
              <p className="ml-history" lang={env.lang} dir={env.dir}>
                {t(S.history)}
              </p>
            )}
          </Board>
        )}
      </MatchTable>
    </div>
  );
}

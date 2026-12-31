// The friend beats a rhythm on a small drum, and the child beats it back on the big one.
import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { useEnding, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Drum } from '../kit/music/index.ts';
import { Friend } from './Friend.tsx';
import type { MusicConfig, RoundOf } from './logic.ts';
import { judge, readRhythm, type Beat, type Judgement } from './rhythm.ts';
import { lineWidth, RhythmLine } from './RhythmLine.tsx';
import { BEATS, S } from './strings.ts';
import { useLater, useShow } from './useShow.ts';

/** Milliseconds of a short beat. */
const PACE = { 1: 340, 2: 300, 3: 260 };
/** So long everybody can compare the two rows of dots. */
const LOOK = { right: 1300, wrong: 2600 };
const SOUND = { instrument: 'handdrum', seconds: 0.5 } as const;
const DEEP = 48;
const LIGHT = 55;

/** Milliseconds to wait for the next beat, as this child plays. */
function patienceFor(beats: readonly Beat[], taps: readonly number[], pace: number): number {
  const [last, next] = [beats[taps.length - 1], beats[taps.length]];
  if (!last || !next) return 0;
  const own = taps.length > 1 ? (taps.at(-1)! - taps[0]!) / last.at : pace * 1.6;
  return Math.max(2500, (next.at - last.at) * own * 1.8 + 600);
}

export function Drumming({ round: { pattern }, env, api }: StageProps<MusicConfig, RoundOf<'rhythm'>>) {
  const { t, tn } = useLocale();
  const rhythm = useMemo(() => readRhythm(pattern), [pattern]);
  const { beats, units } = rhythm;
  const stage = useRef<HTMLDivElement>(null);
  const runner = useRef<SVGGElement>(null);
  const drum = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(stage);
  const [phase, setPhase] = useState<'listen' | 'play' | 'look' | 'done'>('listen');
  const [turn, setTurn] = useState(0);
  const [now, setNow] = useState<number | null>(null);
  /** How often the friend has hit the small drum. */
  const [hits, setHits] = useState(0);
  const [taps, setTaps] = useState<readonly number[]>([]);
  const [judgement, setJudgement] = useState<Judgement | null>(null);
  const [isEnjoyed, setEnjoyed] = useState(false);
  /** A hint makes the friend slower. */
  const pace = (PACE[env.difficulty] * (env.hint > 0 ? 1.3 : 1)) / env.speed;

  /** The ball shows where the music is. In calm mode only the dots light up. */
  const run = () => {
    const [first, last] = [beats[0]!.isLong ? 0.5 : 0.25, units].map((at) => (at / units) * lineWidth(units));
    if (!env.reducedMotion) runner.current?.animate([{ opacity: 1, transform: `translateX(${first}px)` }, { opacity: 1, transform: `translateX(${last}px)` }], { duration: (units - first! / 22) * pace, easing: 'linear' });
  };
  const stand = () => runner.current?.getAnimations().forEach((animation) => animation.cancel());
  const again = () => {
    setTaps([]);
    setJudgement(null);
    setPhase('listen');
    setTurn(turn + 1);
  };

  useShow({
    isOn: phase === 'listen' && (env.reveal || !env.paused),
    turn,
    // The pace knows already how fast the game is.
    speed: 1,
    api,
    perform() {
      run();
      return {
        cues: beats.flatMap(({ at, isLong }, index) => [
          { at: at * pace, run: () => (api.note(isLong ? DEEP : LIGHT, SOUND), setNow(index), setHits((before) => before + 1)) },
          { at: (at + 0.75) * pace, run: () => setNow(null) },
        ]),
        end: units * pace,
        onEnd() {
          setPhase(env.reveal ? 'done' : 'play');
          if (!env.reveal) api.announce(t(S.yourTurn));
        },
      };
    },
    onLeave: () => (setNow(null), stand()),
  });
  const helpNow = useEffectEvent(again);
  useEffect(() => {
    if (env.hint > 0 || env.reveal) helpNow();
  }, [env.hint, env.reveal]);

  /* ---------- The child ---------- */

  const decide = (played: readonly number[]) => {
    const result = judge(beats.map(({ at }) => at), played, env.difficulty);
    stand();
    setJudgement(result);
    setPhase(result.isRight ? 'done' : 'look');
    api.attempt({ question: 'rhythm', correct: result.isRight });
    if (result.isRight) api.sparkle(drum.current);
    else api.announce(t(played.length < beats.length ? S.tooFew : S.almost));
  };
  const beat = (time: number) => {
    api.note(DEEP, SOUND);
    if (phase !== 'play' || env.paused) return;
    const played = [...taps, time];
    setTaps(played);
    // The ball runs along with the youngest, and with everybody who asked for help twice.
    if (played.length === 1 && (env.difficulty === 1 || env.hint > 1)) run();
    if (played.length === beats.length) decide(played);
  };
  // Whoever stops too early gets some time, and then sees what is missing. Slow drummers get more.
  const patience = patienceFor(beats, taps, pace);
  const stop = useEffectEvent(() => decide(taps));
  const isTapping = phase === 'play' && taps.length > 0 && !env.paused;
  useEffect(() => {
    if (!isTapping) return;
    const timer = setTimeout(stop, patience);
    return () => clearTimeout(timer);
  }, [isTapping, taps.length, patience]);
  useLater(phase === 'look' && !env.paused, LOOK.wrong / env.speed, again);
  useLater(phase === 'done' && !env.paused, LOOK.right / env.speed, () => setEnjoyed(true));
  useEnding(phase === 'done', isEnjoyed, env, api);

  const words = [...pattern].map((sign) => t(sign === 'L' ? S.long : sign === 's' ? S.short : S.pause)).join(', ');
  return (
    <div ref={stage} className="mu-stage mu-rhythm" data-low={width > height * 1.9 || undefined}>
      <div className="mu-sheet">
        <RhythmLine
          rhythm={rhythm}
          now={now}
          taps={taps.length}
          judgement={judgement}
          runner={runner}
          label={`${t(S.rhythmIs, { beats: words })}. ${tn(BEATS, beats.length)}`}
        />
      </div>
      <div className="mu-drums">
        <Friend
          env={env}
          isPlaying={phase === 'listen'}
          expression={phase === 'done' ? 'celebrating' : phase === 'look' ? 'encouraging' : phase === 'listen' ? 'happy' : 'idle'}
          canAsk={phase === 'play' && !env.paused}
          onAgain={again}
          beats={hits}
        />
        <div ref={drum} className="mu-big-drum">
          <Drum onPlay={beat} disabled={env.paused} glows={phase === 'play' && taps.length === 0} label={t(S.drum)} />
        </div>
      </div>
    </div>
  );
}

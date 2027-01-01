// The friend plays a few notes, and the child plays them back. While all goes well, one note more comes every time.
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useAudio } from '@zero1/audio';
import { useEnding, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { lookOf, NoteSign, useNoteNames, Xylophone, type KeyState } from '../kit/music/index.ts';
import { Friend } from './Friend.tsx';
import type { MusicConfig, RoundOf } from './logic.ts';
import { S } from './strings.ts';
import { SOLUTION, useLater, useShow, useWords } from './useShow.ts';

/** Milliseconds from one note to the next. */
const BEAT = { 1: 680, 2: 580, 3: 500 };
/** So long a bar shakes its head before everything is played again, and so long everybody can enjoy the right tune. */
const SHAKE = 1000;
const JOY = 1000;
/** The last note has sounded before the sound for a right answer comes. */
const CHIME = 380;
const SOUND = { instrument: 'xylophone', seconds: 0.5 } as const;

export function Echo({ round: { bars, tune, start, lights }, env, api }: StageProps<MusicConfig, RoundOf<'echo'>>) {
  const { t, n } = useLocale();
  const { nameOf } = useNoteNames();
  const audio = useAudio();
  const { silence } = useWords(api);
  const stage = useRef<HTMLDivElement>(null);
  const beads = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(stage);

  const [length, setLength] = useState(start);
  const [phase, setPhase] = useState<'listen' | 'play' | 'missed' | 'right' | 'done'>('listen');
  const [turn, setTurn] = useState(0);
  /** How many notes of the child are right. */
  const [at, setAt] = useState(0);
  const [missed, setMissed] = useState<number | null>(null);
  /** This length was not right the first time, so the tune does not grow any more. */
  const [hasMissed, setHasMissed] = useState(false);
  /** Help is for one tune only: for that of this length. The next one is a game again. */
  const [helpFor, setHelpFor] = useState(0);
  /** Where the child was stuck, and the note that a second hint shows. */
  const stuckAt = useRef(0);
  const [called, setCalled] = useState<number | null>(null);
  const isHelped = helpFor === length;
  /** The note that the friend plays, and whether its bar shows it. */
  const [sounding, setSounding] = useState<{ index: number; isShown: boolean } | null>(null);

  const again = () => {
    setPhase('listen');
    setAt(0);
    setMissed(null);
    setTurn(turn + 1);
  };

  /* ---------- The friend ---------- */

  useShow({
    isOn: phase === 'listen' && !env.held && (env.reveal || !env.paused),
    turn,
    speed: env.speed,
    most: env.reveal ? SOLUTION : undefined,
    silence,
    perform() {
      const { muted, effects } = audio.settings;
      const isShown = (index: number) => index < lights || isHelped || hasMissed || env.reveal || muted || effects === 0;
      const beat = BEAT[env.difficulty] * (isHelped && !env.reveal ? 1.25 : 1);
      const notes = tune.slice(0, length);
      return {
        cues: notes.flatMap((pitch, index) => [
          { at: index * beat, run: () => (api.note(pitch, SOUND), setSounding({ index, isShown: isShown(index) })) },
          { at: (index + 0.7) * beat, run: () => setSounding(null) },
        ]),
        // Whoever answers in time begins a hair early, and that note has to count as well.
        end: (notes.length - 0.25) * beat,
        onEnd() {
          setPhase(env.reveal ? 'done' : 'play');
          if (env.reveal) return setAt(length);
          api.announce(t(S.yourTurn));
        },
      };
    },
    onLeave: () => setSounding(null),
  });
  const helpNow = useEffectEvent(() => {
    // After a right tune the longer one comes by itself, and the help is for that one.
    if (phase === 'right') return setHelpFor(length + 1);
    if (isHelped) return setCalled(phase === 'play' ? at : stuckAt.current);
    setHelpFor(length);
    if (phase !== 'listen') stuckAt.current = at;
    again();
  });
  useEffect(() => {
    if (env.hint > 0) helpNow();
  }, [env.hint]);
  const showAll = useEffectEvent(() => {
    setLength(tune.length);
    again();
  });
  useEffect(() => {
    if (env.reveal) showAll();
  }, [env.reveal]);

  /* ---------- The child ---------- */

  const play = (pitch: number) => {
    // While the friend plays, touching is allowed but does not count.
    if (phase !== 'play') return api.note(pitch, { ...SOUND, volume: 0.3 });
    api.note(pitch, SOUND);
    if (pitch !== tune[at]) {
      api.attempt({ question: `notes-${length}`, correct: false });
      stuckAt.current = at;
      setMissed(pitch);
      setHasMissed(true);
      setPhase('missed');
      return;
    }
    if (called === at) setCalled(null);
    setAt(at + 1);
    api.announce(t(S.notesDone, { done: n(at + 1), count: n(length) }));
    if (at + 1 < length) return;
    api.attempt({ question: `notes-${length}`, correct: true, quiet: true });
    api.mascot('happy', 1300);
    api.sparkle(beads.current);
    setPhase(length < tune.length && !hasMissed ? 'right' : 'done');
  };
  useLater(phase === 'missed' && !env.paused, SHAKE / env.speed, again);
  useLater((phase === 'right' || phase === 'done') && !env.paused, CHIME / env.speed, () => api.sfx('correct'));
  useLater(phase === 'right' && !env.paused, JOY / env.speed, () => {
    setLength(length + 1);
    stuckAt.current = 0;
    setCalled(null);
    again();
  });
  const [isEnjoyed, setEnjoyed] = useState(false);
  useLater(phase === 'done' && !env.paused, JOY / env.speed, () => setEnjoyed(true));
  useEnding(phase === 'done', isEnjoyed, env, api);

  const isPlaying = phase === 'listen';
  const next = phase === 'play' && called === at && !env.paused ? tune[at]! : null;
  // The bar that glows can be heard as well.
  const callNow = useEffectEvent(() => next !== null && api.note(next, SOUND));
  useEffect(() => void callNow(), [next]);
  const stateOf = (pitch: number): KeyState | undefined =>
    sounding?.isShown && tune[sounding.index] === pitch ? 'lit' : pitch === missed ? 'retry' : pitch === next ? 'hint' : undefined;

  return (
    <div ref={stage} className="mu-stage mu-echo" data-low={width > height * 1.9 || undefined}>
      <div className="mu-top">
        <Friend
          env={env}
          isPlaying={isPlaying}
          expression={phase === 'done' || phase === 'right' ? 'celebrating' : phase === 'missed' ? 'encouraging' : isPlaying ? 'happy' : 'idle'}
          canAsk={phase === 'play' && !env.paused}
          onAgain={again}
        />
        <div ref={beads} className="mu-beads" dir="ltr" role="img" aria-label={isPlaying ? t(S.listen) : t(S.notesDone, { done: n(at), count: n(length) })} data-turn={phase === 'play' || undefined}>
          {tune.slice(0, length).map((pitch, index) => {
            const { paint, sign } = lookOf(pitch);
            const isDone = index < at;
            const isNow = isPlaying ? sounding?.index === index : phase === 'play' && index === at;
            return (
              <span key={index} className="mu-bead z1-paint" data-paint={isDone ? paint : 'white'} data-done={isDone || undefined} data-now={isNow || undefined}>
                {isDone && <NoteSign name={sign} />}
              </span>
            );
          })}
        </div>
      </div>
      <div className="mu-instrument" data-waits={phase === 'play' || undefined}>
        <Xylophone glides={false} bars={bars} onPlay={play} stateOf={stateOf} disabled={env.paused} label={`${t(S.xylophone)}. ${next ? t(S.nextNote, { name: nameOf(next) }) : ''}`} />
      </div>
    </div>
  );
}

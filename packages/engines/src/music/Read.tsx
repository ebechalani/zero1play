// A little tune is written on the staff, and the child plays it on the piano, note by note.
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useEnding, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { RoundButton } from '@zero1/ui';
import { MIDDLE_C, Piano, Staff, useNoteNames, type KeyState, type StaffNote } from '../kit/music/index.ts';
import { notesOf, type MusicConfig, type RoundOf } from './logic.ts';
import { S } from './strings.ts';
import { useLater, useShow } from './useShow.ts';

const SOUND = { instrument: 'keys', seconds: 0.8 } as const;
/** Milliseconds of a black note with a stem. */
const BEAT = 470;
const SHAKE = 700;
const HALVES = ['beginning', 'ending'] as const;
/** Width divided by height of a staff with so many notes. */
const shapeOf = (notes: number) => (42 + 24 * notes) / 100;

export function Read({ round, roundIndex, env, api }: StageProps<MusicConfig, RoundOf<'read'>>) {
  const { t, n } = useLocale();
  const { nameOf } = useNoteNames();
  const tune = notesOf(round);
  const stage = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(sheet);
  const [at, setAt] = useState(0);
  const [missed, setMissed] = useState<number | null>(null);
  const [sounding, setSounding] = useState<number | null>(null);
  /** Goes up when somebody wants to hear the tune before playing it. */
  const [asked, setAsked] = useState(0);
  const [isPlaying, setPlaying] = useState(false);
  const [isHeard, setHeard] = useState(false);
  const isDone = at >= tune.length;
  const isHelped = round.help || env.hint > 0;

  // The first touch should sound at once, so the notes are prepared.
  useEffect(() => api.note(MIDDLE_C, { ...SOUND, volume: 0 }), [api]);

  /* ---------- The whole tune ---------- */

  useShow({
    isOn: (isPlaying && !env.paused) || (isDone && !isHeard && !env.paused) || env.reveal,
    turn: asked,
    lead: isDone ? 700 : 250,
    speed: env.speed,
    api,
    perform() {
      let time = 0;
      const cues = tune.flatMap(({ pitch, beats }, index) => {
        const start = time;
        time += beats * BEAT;
        return [
          { at: start, run: () => (api.note(pitch, { ...SOUND, seconds: Math.max(0.4, (beats * BEAT) / 1000) }), setSounding(index)) },
          { at: time - 70, run: () => setSounding(null) },
        ];
      });
      return { cues, end: time + 250, onEnd: () => (setPlaying(false), isDone && setHeard(true)) };
    },
    onLeave: () => setSounding(null),
  });
  useEnding(isDone, isHeard, env, api);
  const listen = () => {
    if (env.paused || isDone) return;
    setPlaying(true);
    setAsked(asked + 1);
  };
  const helpNow = useEffectEvent(listen);
  useEffect(() => {
    if (env.hint === 1) helpNow();
  }, [env.hint]);

  /* ---------- The child ---------- */

  const play = (pitch: number) => {
    api.note(pitch, SOUND);
    if (isDone || env.paused) return;
    setPlaying(false);
    const next = tune[at]!.pitch;
    if (pitch !== next) {
      api.attempt({ question: at < tune.length / 2 ? HALVES[0] : HALVES[1], correct: false });
      setMissed(pitch);
      return api.announce(t(S.tryNote, { name: nameOf(pitch) }));
    }
    setMissed(null);
    setAt(at + 1);
    api.announce(t(S.notesDone, { done: n(at + 1), count: n(tune.length) }));
    if (at + 1 < tune.length) return;
    // Told at the end, because the sound for a right answer would spoil the tune.
    HALVES.forEach((question) => api.attempt({ question, correct: true }));
    api.sparkle(sheet.current);
  };
  useLater(missed !== null, SHAKE / env.speed, () => setMissed(null));

  // The very first key glows, so that nobody has to be told what to do.
  const isInvited = env.difficulty === 1 && roundIndex === 0 && at === 0;
  const stateOf = (pitch: number): KeyState | undefined => {
    if (sounding !== null && tune[sounding]!.pitch === pitch) return 'lit';
    if (missed === pitch) return 'retry';
    return !isDone && !env.reveal && !isPlaying && tune[at]!.pitch === pitch && (env.hint > 1 || isInvited) ? 'hint' : undefined;
  };

  const notes = tune.map(({ pitch, beats }, index): StaffNote => ({
    pitch,
    beats,
    state: sounding === index ? 'sounds' : index < at || env.reveal ? 'right' : index === at ? (missed === null ? 'now' : 'retry') : undefined,
    label: isHelped || env.reveal ? nameOf(pitch) : undefined,
  }));
  /** On a narrow sheet the tune stands on two staves, if that makes the notes bigger. */
  const half = Math.ceil(notes.length / 2);
  const sizeOf = (count: number, rows: number) => Math.min(width / shapeOf(count), height / rows);
  const rows = notes.length > 3 && sizeOf(half, 2) > sizeOf(notes.length, 1) * 1.05 ? [notes.slice(0, half), notes.slice(half)] : [notes];
  const isColored = isHelped && env.difficulty === 1;

  return (
    <div ref={stage} className="mu-stage mu-read">
      <div className="mu-sheet mu-score">
        <div className="mu-with-button">
          <div ref={sheet} className="mu-staves">
            {rows.map((row, index) => (
              <Staff key={index} notes={row} places={rows.length > 1 ? half : notes.length} room={tune.map(({ pitch }) => pitch)} colors={isColored} labels={isHelped} label={`${t(S.staff)}: ${row.map(({ pitch }) => nameOf(pitch)).join(', ')}`} />
            ))}
          </div>
          <RoundButton icon="sound" color="yellow" label={t(S.again)} sound={null} onClick={listen} />
        </div>
      </div>
      <div className="mu-instrument">
        <Piano glides={false} from={MIDDLE_C} to={MIDDLE_C + 12} black={env.difficulty > 1} colors={isColored} names={isHelped || env.difficulty === 2} onPlay={play} stateOf={stateOf} disabled={env.paused && !isDone} label={t(S.piano)} />
      </div>
    </div>
  );
}

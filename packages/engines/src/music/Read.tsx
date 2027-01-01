// A little tune is written on the staff, and the child plays it on the piano, note by note.
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useEnding, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { RoundButton } from '@zero1/ui';
import { MIDDLE_C, Piano, Staff, useNoteNames, type KeyState, type StaffNote } from '../kit/music/index.ts';
import type { MusicConfig, RoundOf } from './logic.ts';
import { S, shortName, SONG_TITLES } from './strings.ts';
import { tuneOf } from './tunes.ts';
import { SOLUTION, useLater, useShow, useWords } from './useShow.ts';

const SOUND = { instrument: 'keys', seconds: 0.8 } as const;
/** Milliseconds of a black note with a stem, and in a whole song, which goes faster. */
const BEAT = 470;
const FAST = 330;
const SHAKE = 700;
const HALVES = ['beginning', 'ending'] as const;
/** Width divided by height of a staff with so many notes. */
const shapeOf = (notes: number) => (42 + 24 * notes) / 100;

export function Read({ round, roundIndex, env, api }: StageProps<MusicConfig, RoundOf<'read'>>) {
  const { t, n, listOf, spoken } = useLocale();
  const { nameOf, spokenNameOf } = useNoteNames();
  const { say, silence } = useWords(api);
  const stage = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(sheet);
  const [at, setAt] = useState(0);
  const [missed, setMissed] = useState<number | null>(null);
  const [sounding, setSounding] = useState<number | null>(null);
  /** The line that is seen. Only in the whole song at the end it is another one than that of the round. */
  const [shown, setShown] = useState(round.tuneId);
  const { song, notes: tune } = tuneOf(shown);
  /** Goes up when somebody wants to hear the tune before playing it. */
  const [asked, setAsked] = useState(0);
  const [isPlaying, setPlaying] = useState(false);
  const [isHeard, setHeard] = useState(false);
  const isDone = at >= tuneOf(round.tuneId).notes.length;
  /** All lines of the song were played, so now everybody hears them together. */
  const isConcert = isDone && round.song !== undefined;
  /** The note whose key a second hint shows. Only this one, or the rest would be no game. */
  const [called, setCalled] = useState(-1);
  /** So many lines of the song were heard. After a menu it goes on with the next one and not from the beginning. */
  const linesHeard = useRef(0);
  const isHelped = round.help || env.hint > 0;

  // The first touch should sound at once, so the notes are prepared.
  useEffect(() => api.note(MIDDLE_C, { ...SOUND, volume: 0 }), [api]);

  /* ---------- The whole tune, or the whole song ---------- */

  const announce = useEffectEvent(() => say(spoken(SONG_TITLES[song])));
  useEffect(() => {
    if (!isConcert) return;
    announce();
    api.mascot('celebrating', 2500);
  }, [isConcert, api]);

  useShow({
    isOn: !env.held && (((isPlaying || (isDone && !isHeard)) && !env.paused) || env.reveal),
    // The solution begins anew, also when the tune was just being heard.
    turn: env.reveal ? -1 : asked,
    lead: isDone ? 700 : 250,
    speed: env.speed,
    most: env.reveal ? SOLUTION : undefined,
    silence,
    perform() {
      let time = 0;
      const beat = isConcert ? FAST : BEAT;
      const lines = isConcert ? round.song!.slice(linesHeard.current) : [round.tuneId];
      const cues = lines.flatMap((id) =>
        tuneOf(id).notes.flatMap(({ pitch, beats }, index, { length }) => {
          const start = time;
          time += beats * beat;
          return [
            { at: start, run: () => (api.note(pitch, { ...SOUND, seconds: Math.max(0.4, (beats * beat) / 1000) }), setShown(id), setSounding(index)) },
            { at: time - 70, run: () => (setSounding(null), isConcert && index === length - 1 && (linesHeard.current += 1)) },
          ];
        }),
      );
      return { cues, end: time + 250, onEnd: () => (setPlaying(false), isDone && setHeard(true)) };
    },
    onLeave: () => setSounding(null),
  });
  useEnding(isDone, isHeard, env, api);
  const listen = () => {
    if (env.paused || isDone || env.reveal) return;
    setPlaying(true);
    setAsked(asked + 1);
  };
  const helpNow = useEffectEvent(listen);
  const callNow = useEffectEvent(() => {
    if (isDone) return;
    setPlaying(false);
    setCalled(at);
    say(spokenNameOf(tune[at]!.pitch));
  });
  useEffect(() => {
    if (env.hint === 1) helpNow();
    else if (env.hint > 1) callNow();
  }, [env.hint]);

  /* ---------- The child ---------- */

  const play = (pitch: number) => {
    api.note(pitch, SOUND);
    if (isDone || env.paused || env.reveal) return;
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
    // The tune that follows is the sound for it. Another one on top of the last note would spoil it.
    HALVES.forEach((question) => api.attempt({ question, correct: true, quiet: true }));
    api.mascot('happy', 1300);
    api.sparkle(sheet.current);
  };
  useLater(missed !== null && !env.held, SHAKE / env.speed, () => setMissed(null), missed);

  // The very first key glows, so that nobody has to be told what to do.
  const isInvited = env.difficulty === 1 && roundIndex === 0 && at === 0;
  const stateOf = (pitch: number): KeyState | undefined => {
    if (sounding !== null && tune[sounding]!.pitch === pitch) return 'lit';
    if (missed === pitch) return 'retry';
    return !isDone && !env.reveal && !isPlaying && tune[at]!.pitch === pitch && (called === at || isInvited) ? 'hint' : undefined;
  };

  const hasNames = isHelped || env.reveal;
  const notes = tune.map(({ pitch, beats }, index): StaffNote => ({
    pitch,
    beats,
    state: sounding === index ? 'sounds' : index < at || isDone || env.reveal ? 'right' : index === at ? (missed === null ? 'now' : 'retry') : undefined,
    label: hasNames ? shortName(pitch, nameOf) : undefined,
  }));
  /** In the whole song all lines have the same size. */
  const lines = isConcert ? round.song!.map((id) => tuneOf(id).notes) : [tune];
  const places = Math.max(...lines.map(({ length }) => length));
  const room = lines.flat().map(({ pitch }) => pitch);
  /** On a narrow sheet the tune stands on two staves, if that makes the notes bigger. */
  const half = Math.ceil(places / 2);
  const sizeOf = (count: number, rows: number) => Math.min(width / shapeOf(count), height / rows);
  const rows = places > 3 && sizeOf(half, 2) > sizeOf(places, 1) * 1.05 ? [notes.slice(0, half), notes.slice(half)] : [notes];
  const isColored = isHelped && env.difficulty === 1;

  return (
    <div ref={stage} className="mu-stage mu-read">
      <div className="mu-sheet mu-score">
        <div className="mu-with-button" data-concert={isConcert || undefined}>
          {isConcert && <h3 className="mu-title">{t(SONG_TITLES[song])}</h3>}
          <div ref={sheet} className="mu-staves">
            {rows.map((row, index) => (
              <Staff key={index} notes={row} places={rows.length > 1 ? half : places} room={room} colors={isColored} labels={hasNames} label={`${t(S.staff)}: ${listOf(row.map(({ pitch }) => nameOf(pitch)))}`} />
            ))}
          </div>
          {!isConcert && <RoundButton icon="sound" color="yellow" label={t(S.again)} sound={null} onClick={listen} />}
        </div>
      </div>
      <div className="mu-instrument">
        <Piano glides={false} from={MIDDLE_C} to={MIDDLE_C + 12} black={env.difficulty > 1} colors={isColored} names={isHelped || env.difficulty === 2} onPlay={play} stateOf={stateOf} disabled={env.paused && !isDone} label={t(S.piano)} />
      </div>
    </div>
  );
}

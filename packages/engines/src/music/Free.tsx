// A piano to play as you like. Nothing is asked, and the big button finishes.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { usePress, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale, useT } from '@zero1/i18n';
import { RoundButton } from '@zero1/ui';
import { InstrumentPicture, MIDDLE_C, Piano, PICTURED_INSTRUMENTS, Staff, useNoteNames, whiteKeys, type KeyState, type PicturedInstrument } from '../kit/music/index.ts';
import { Choir, useSingers } from './Choir.tsx';
import type { MusicConfig, RoundOf } from './logic.ts';
import { INSTRUMENT_NAMES, S } from './strings.ts';
import { useRecorder } from './useRecorder.ts';

const SECONDS = 0.9;
const TOP = MIDDLE_C + 12;
const HIGHEST = MIDDLE_C + 24;
/** Below this width one row of keys for two octaves would be too narrow for fingers. */
const NARROW = 720;
/** Keys of a real piano are long, but not longer than this, seen from the width of eight of them. */
const LONGEST = 0.95;
/** Height of the singers on two steps, seen from the width of all, and room for the button that finishes above them. */
const STEPS = 0.33;
const BUTTON = 76;

type FreeProps = StageProps<MusicConfig, RoundOf<'free'>>;
type PartProps = FreeProps & { button: ReactNode; onPlayed(): void };

export function Free(props: FreeProps) {
  const { env, api } = props;
  const t = useT();
  const [isDone, setDone] = useState(false);
  /** Nothing can be finished before something was played. */
  const [hasPlayed, setPlayed] = useState(false);
  const finish = () => {
    if (env.paused || isDone) return;
    setDone(true);
    // The fanfare of the player is the sound for it.
    api.attempt({ question: 'made', correct: true, quiet: true });
    api.complete();
  };
  const button = <RoundButton icon="check" color="leaf" size="lg" label={t(S.done)} sound={null} onClick={finish} disabled={!hasPlayed} className="mu-finish" />;
  // The first touch should sound at once, so the notes are prepared.
  useEffect(() => api.note(MIDDLE_C, { seconds: SECONDS, volume: 0 }), [api]);
  return props.round.piano === 'studio' ? <Studio {...props} button={button} onPlayed={() => setPlayed(true)} /> : <SingingPiano {...props} button={button} onPlayed={() => setPlayed(true)} />;
}

/** Eight keys, and a singer for each. */
function SingingPiano({ round, env, api, button, onPlayed }: PartProps) {
  const isNamed = round.piano === 'named';
  const t = useT();
  const stage = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(stage);
  const { singing, sing } = useSingers();
  const play = (pitch: number) => {
    api.note(pitch, { seconds: SECONDS });
    sing(pitch);
    onPlayed();
  };
  // On a screen that stands upright the singers stand on two steps, with the button above the last one.
  const steps = Math.min(height * 0.5, width * STEPS + BUTTON);
  const above = Math.max(height > width ? steps : 0, height - Math.min(height * 0.72, width * LONGEST));
  return (
    <div ref={stage} dir="ltr" className="mu-stage mu-free" data-low={width > height * 1.9 || undefined} style={{ '--above': `${above}px` } as CSSProperties}>
      <Choir pitches={whiteKeys(MIDDLE_C, TOP)} inTwoRows={above >= width * STEPS + BUTTON} singing={singing} onPlay={(pitch) => env.paused || play(pitch)} />
      {button}
      <div className="mu-instrument">
        <Piano from={MIDDLE_C} to={TOP} colors black={isNamed} names={isNamed} onPlay={play} disabled={env.paused} label={t(S.piano)} />
      </div>
    </div>
  );
}

/** Two octaves, six instruments, a recorder and paper that writes along. */
function Studio({ env, api, button, onPlayed }: PartProps) {
  const { t, listOf } = useLocale();
  const { nameOf } = useNoteNames();
  const stage = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(stage);
  const sheet = useStageSize(paper);
  const [instrument, setInstrument] = useState<PicturedInstrument>('keys');
  /** The last notes, newest at the end. `sounds` is the one that is played back just now. */
  const [written, setWritten] = useState<readonly { id: number; pitch: number }[]>([]);
  const { singing, sing } = useSingers();
  const count = useRef(0);
  const places = Math.min(16, Math.max(5, Math.floor((sheet.width / Math.max(1, sheet.height)) * 4) - 2));

  const show = (pitch: number, from: PicturedInstrument) => {
    api.note(pitch, { instrument: from, seconds: SECONDS });
    sing(pitch);
    count.current += 1;
    const id = count.current;
    // A full line is turned over like a page, so nothing moves while somebody reads.
    setWritten((before) => [...(before.length >= places ? [] : before), { id, pitch }]);
  };
  const recorder = useRecorder({ isPaused: env.paused, speed: env.speed, onNote: ({ pitch, instrument }) => show(pitch, instrument) });
  const play = (pitch: number, time: number) => {
    show(pitch, instrument);
    onPlayed();
    recorder.add(pitch, instrument, time);
  };
  const start = (what: 'record' | 'play') => {
    if (env.paused) return;
    setWritten([]);
    recorder[what]();
  };
  const choose = (name: PicturedInstrument) => {
    if (env.paused) return;
    setInstrument(name);
    api.note(MIDDLE_C + 7, { instrument: name, seconds: SECONDS });
  };

  const { state } = recorder;
  const stateOf = (pitch: number): KeyState | undefined => (state === 'playing' && singing[pitch] !== undefined ? 'lit' : undefined);
  const piano = { onPlay: play, black: true, disabled: env.paused, stateOf };
  return (
    <div ref={stage} className="mu-stage mu-studio" data-low={width > height * 1.9 || undefined}>
      <div className="mu-shelf" role="radiogroup" aria-label={t(S.instruments)}>
        {PICTURED_INSTRUMENTS.map((name) => (
          <InstrumentButton key={name} name={name} isChosen={name === instrument} onPress={() => choose(name)} />
        ))}
      </div>
      <div className="mu-desk">
        <div ref={paper} className="mu-sheet mu-paper" data-recording={state === 'recording' || undefined}>
          <Staff notes={written.slice(-places).map(({ pitch }, index, { length }) => ({ pitch, state: singing[pitch] !== undefined && index === length - 1 ? 'sounds' : undefined }))} places={places} room={[MIDDLE_C, HIGHEST - 3]} label={`${t(S.mySheet)}: ${listOf(written.map(({ pitch }) => nameOf(pitch)))}`} />
        </div>
        <div className="mu-recorder">
          <RoundButton
            icon={state === 'recording' ? 'stop' : 'record'}
            color="coral"
            className={state === 'recording' ? 'mu-recording' : undefined}
            label={t(state === 'recording' ? S.stop : S.record)}
            sound={null}
            onClick={() => (state === 'recording' ? recorder.stop() : start('record'))}
          />
          <RoundButton icon={state === 'playing' ? 'stop' : 'play'} color="turquoise" label={t(state === 'playing' ? S.stop : S.play)} sound={null} disabled={recorder.takes.length === 0} onClick={() => (state === 'playing' ? recorder.stop() : start('play'))} />
          <RoundButton
            icon="trash"
            color="purple"
            label={t(S.clear)}
            disabled={written.length === 0 && recorder.takes.length === 0}
            onClick={() => {
              recorder.clear();
              setWritten([]);
            }}
          />
          {button}
        </div>
      </div>
      {width > 0 && width < NARROW && height > width * 0.7 ? (
        <div className="mu-instrument mu-manuals">
          <Piano {...piano} from={TOP} to={HIGHEST} firstKey={null} label={t(S.piano)} />
          <Piano {...piano} from={MIDDLE_C} to={TOP - 1} label={t(S.piano)} />
        </div>
      ) : (
        <div className="mu-instrument">
          <Piano {...piano} from={MIDDLE_C} to={HIGHEST} label={t(S.piano)} />
        </div>
      )}
    </div>
  );
}

function InstrumentButton({ name, isChosen, onPress }: { name: PicturedInstrument; isChosen: boolean; onPress(): void }) {
  const t = useT();
  return (
    <button type="button" role="radio" aria-checked={isChosen} aria-label={t(INSTRUMENT_NAMES[name])} className="mu-pick" {...usePress(onPress)}>
      <InstrumentPicture name={name} />
    </button>
  );
}

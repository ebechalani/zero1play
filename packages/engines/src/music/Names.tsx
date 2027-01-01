// A few notes stand on the staff, and the child finds their names, one after the other.
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { FitPieces, Tile, useEnding, useMarks, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { letterOf, Staff, stepOf, useNoteNames, type StaffNote } from '../kit/music/index.ts';
import type { MusicConfig, RoundOf } from './logic.ts';
import { S } from './strings.ts';
import { SOLUTION, useLater, useShow, useWords } from './useShow.ts';

const SOUND = { instrument: 'keys', seconds: 0.7 } as const;
/** So long a wrong answer shows its own place on the staff. */
const SHOWN = 2200;
/** Notes that everybody learns first. A hint shows the nearest one. */
const LANDMARKS = { treble: [60, 67, 72], bass: [48, 53, 60] };
const BEAT = 420;
/** When the answer is shown, its names are spoken, and the notes light up about as fast. */
const SPOKEN = 620;

export function Names({ round: { clef, pitches, choices, help }, env, api }: StageProps<MusicConfig, RoundOf<'names'>>) {
  const { t, n, listOf, spoken } = useLocale();
  const { nameOf, spokenNameOf, sungNameOf } = useNoteNames();
  const stage = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(stage);
  const { say, silence } = useWords(api);
  const marks = useMarks(env.speed);
  const [at, setAt] = useState(0);
  /** Where the note stands that somebody took for the right one. */
  const [guess, setGuess] = useState<number | null>(null);
  const [tried, setTried] = useState<readonly number[]>([]);
  const [sounding, setSounding] = useState<number | null>(null);
  const [isHeard, setHeard] = useState(false);

  /** How often somebody asked for help, for this one note. */
  const [helped, setHelped] = useState({ at: -1, times: 0 });

  const isDone = at >= pitches.length;
  const isOver = isDone || env.reveal;
  const asked = pitches[at];

  // The note can be heard as well. That is no answer, but some children find it by its sound.
  const sound = useEffectEvent(() => asked !== undefined && !env.paused && api.note(asked, SOUND));
  const wait = useEffectEvent(() => (asked === undefined || env.paused ? Promise.resolve() : silence()));
  useEffect(() => {
    let isGone = false;
    // Saying nothing means waiting for the name before, which must not be drowned.
    const timer = setTimeout(() => void wait().then(() => !isGone && sound()), 650);
    return () => {
      isGone = true;
      clearTimeout(timer);
    };
  }, [at]);

  useShow({
    isOn: isOver && !env.held && (env.reveal || !env.paused) && !isHeard,
    turn: 0,
    speed: env.speed,
    most: env.reveal ? SOLUTION : undefined,
    silence,
    perform() {
      // The child has heard the names while playing. Of a shown answer they have to be told.
      const beat = env.reveal ? SPOKEN : BEAT;
      if (env.reveal) say(listOf(pitches.map(spokenNameOf)));
      return {
        cues: pitches.map((pitch, index) => ({ at: index * beat, run: () => (env.reveal || api.note(pitch, SOUND), setSounding(index)) })),
        end: pitches.length * beat + 250,
        onEnd: () => (setSounding(null), setHeard(true)),
      };
    },
    onLeave: () => setSounding(null),
  });
  useEnding(isDone, isHeard, env, api);
  useLater(guess !== null && !env.held, SHOWN / env.speed, () => setGuess(null), guess);

  /** The note of that name that is nearest to the one that is asked for. */
  const nearest = (pitch: number) => [pitch - 12, pitch, pitch + 12].reduce((best, next) => (Math.abs(next - asked!) < Math.abs(best - asked!) ? next : best));
  const choose = (pitch: number, tile: HTMLElement) => {
    if (isOver || env.paused) return;
    const isRight = letterOf(pitch) === letterOf(asked!);
    api.attempt({ question: `note-${at}`, correct: isRight, quiet: isRight });
    api.note(isRight ? asked! : nearest(pitch), SOUND);
    if (!isRight) {
      marks.flash(`${pitch}`, 'retry');
      setGuess(nearest(pitch));
      setTried([...tried, pitch]);
      return;
    }
    // The note and its name are the sound for it. A third one would drown them.
    api.mascot('happy', 1300);
    api.sparkle(tile);
    marks.flash(`${pitch}`, 'correct');
    api.announce(t(S.isCalled, { n: n(at + 1), name: nameOf(asked!) }));
    say(spokenNameOf(asked!));
    setGuess(null);
    setTried([]);
    setAt(at + 1);
  };

  const answer = asked === undefined ? undefined : choices.find((pitch) => letterOf(pitch) === letterOf(asked));
  const decoy = choices.find((pitch) => pitch !== answer && !tried.includes(pitch));
  const hints = helped.at === at ? helped.times : 0;
  const stateOf = (pitch: number) => {
    const mark = marks.of(`${pitch}`);
    if (mark !== 'idle' || isOver || hints === 0) return mark;
    return pitch === answer || (hints === 1 && pitch === decoy) ? 'hint' : 'idle';
  };
  const tellHint = useEffectEvent(() => {
    if (isOver || answer === undefined) return;
    setHelped({ at, times: hints + 1 });
    const offered = choices.filter((pitch) => pitch === answer || (hints === 0 && pitch === decoy)).map(spokenNameOf);
    say(offered.length > 1 ? spoken(S.oneOfTwo, { one: offered[0]!, other: offered[1]! }) : offered[0]!);
  });
  useEffect(() => {
    if (env.hint > 0) tellHint();
  }, [env.hint]);

  // The last place on the staff belongs to help: a wrong guess, or a note that everybody knows.
  const landmark = LANDMARKS[clef].filter((pitch) => letterOf(pitch) !== letterOf(asked ?? 0)).sort((a, b) => Math.abs(stepOf(a) - stepOf(asked ?? 60)) - Math.abs(stepOf(b) - stepOf(asked ?? 60)))[0]!;
  const helper = isOver ? null : (guess ?? (hints > 0 ? landmark : null));
  const notes: StaffNote[] = [
    ...pitches.map((pitch, index): StaffNote => ({
      pitch,
      state: sounding === index ? 'sounds' : index < at || env.reveal ? 'right' : index === at ? 'now' : undefined,
      label: index < at || env.reveal ? nameOf(pitch) : undefined,
    })),
    ...(helper === null ? [] : [{ pitch: helper, state: 'ghost' as const, label: nameOf(helper) }]),
  ];

  return (
    <div ref={stage} className="mu-stage mu-names" data-low={width > height * 1.9 || undefined}>
      <div className="mu-sheet">
        <Staff
          clef={clef}
          notes={notes}
          places={pitches.length + 1}
          room={clef === 'treble' ? [60, 72] : [48, 60]}
          labels
          label={t(S.staff)}
          onNote={(index) => env.paused || api.note(notes[index]!.pitch, SOUND)}
          noteLabel={(index) => (notes[index]!.label ? `${t(S.noteNumber, { n: n(index + 1) })}: ${notes[index]!.label}` : t(S.noteNumber, { n: n(index + 1) }))}
        />
      </div>
      <div className="mu-names-tray" role="group" aria-label={t(S.names)}>
        <FitPieces count={choices.length} gap={width < 480 ? 10 : 16} max={Math.max(130, height * 0.27)} aspect={1.05}>
          {choices.map((pitch) => (
            <Tile key={pitch} state={stateOf(pitch)} onPress={(tile) => choose(pitch, tile)} className="mu-name" label={nameOf(pitch)}>
              <b>{nameOf(pitch)}</b>
              {help && sungNameOf(pitch) !== nameOf(pitch) && <small>{sungNameOf(pitch)}</small>}
            </Tile>
          ))}
        </FitPieces>
      </div>
    </div>
  );
}

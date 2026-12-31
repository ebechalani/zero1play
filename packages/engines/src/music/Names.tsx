// A few notes stand on the staff, and the child finds their names, one after the other.
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { FitPieces, Tile, useEnding, useMarks, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { letterOf, Staff, stepOf, useNoteNames, type StaffNote } from '../kit/music/index.ts';
import type { MusicConfig, RoundOf } from './logic.ts';
import { S } from './strings.ts';
import { useLater, useShow } from './useShow.ts';

const SOUND = { instrument: 'keys', seconds: 0.7 } as const;
/** So long a wrong answer shows its own place on the staff. */
const SHOWN = 2200;
/** Notes that everybody learns first. A hint shows the nearest one. */
const LANDMARKS = { treble: [60, 67, 72], bass: [48, 53, 60] };
const BEAT = 420;

export function Names({ round: { clef, pitches, choices, help }, env, api }: StageProps<MusicConfig, RoundOf<'names'>>) {
  const { t, n } = useLocale();
  const { nameOf, sungNameOf } = useNoteNames();
  const stage = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(stage);
  const marks = useMarks(env.speed);
  const [at, setAt] = useState(0);
  /** Where the note stands that somebody took for the right one. */
  const [guess, setGuess] = useState<number | null>(null);
  const [tried, setTried] = useState<readonly number[]>([]);
  const [sounding, setSounding] = useState<number | null>(null);
  const [isHeard, setHeard] = useState(false);

  const isDone = at >= pitches.length;
  const isOver = isDone || env.reveal;
  const asked = pitches[at];

  // The note can be heard as well. That is no answer, but some children find it by its sound.
  const sound = useEffectEvent(() => asked !== undefined && !env.paused && api.note(asked, SOUND));
  useEffect(() => {
    const timer = setTimeout(sound, 650);
    return () => clearTimeout(timer);
  }, [at]);

  useShow({
    isOn: isOver && (env.reveal || !env.paused) && !isHeard,
    turn: 0,
    speed: env.speed,
    api,
    perform: () => ({
      cues: pitches.map((pitch, index) => ({ at: index * BEAT, run: () => (api.note(pitch, SOUND), setSounding(index)) })),
      end: pitches.length * BEAT + 250,
      onEnd: () => (setSounding(null), setHeard(true)),
    }),
    onLeave: () => setSounding(null),
  });
  useEnding(isDone, isHeard, env, api);
  useLater(guess !== null, SHOWN / env.speed, () => setGuess(null), guess);

  /** The note of that name that is nearest to the one that is asked for. */
  const nearest = (pitch: number) => [pitch - 12, pitch, pitch + 12].reduce((best, next) => (Math.abs(next - asked!) < Math.abs(best - asked!) ? next : best));
  const choose = (pitch: number, tile: HTMLElement) => {
    if (isOver || env.paused) return;
    const isRight = letterOf(pitch) === letterOf(asked!);
    api.attempt({ question: `note-${at}`, correct: isRight });
    api.note(isRight ? asked! : nearest(pitch), SOUND);
    if (!isRight) {
      marks.flash(`${pitch}`, 'retry');
      setGuess(nearest(pitch));
      setTried([...tried, pitch]);
      return;
    }
    api.sparkle(tile);
    marks.flash(`${pitch}`, 'correct');
    api.announce(t(S.isCalled, { n: n(at + 1), name: nameOf(asked!) }));
    void api.say(nameOf(asked!));
    setGuess(null);
    setTried([]);
    setAt(at + 1);
  };

  const answer = asked === undefined ? undefined : choices.find((pitch) => letterOf(pitch) === letterOf(asked));
  const decoy = choices.find((pitch) => pitch !== answer && !tried.includes(pitch));
  const stateOf = (pitch: number) => {
    const mark = marks.of(`${pitch}`);
    if (mark !== 'idle' || isOver || env.hint === 0) return mark;
    return pitch === answer || (env.hint === 1 && pitch === decoy) ? 'hint' : 'idle';
  };

  // The last place on the staff belongs to help: a wrong guess, or a note that everybody knows.
  const landmark = LANDMARKS[clef].filter((pitch) => letterOf(pitch) !== letterOf(asked ?? 0)).sort((a, b) => Math.abs(stepOf(a) - stepOf(asked ?? 60)) - Math.abs(stepOf(b) - stepOf(asked ?? 60)))[0]!;
  const helper = isOver ? null : (guess ?? (env.hint > 0 ? landmark : null));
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

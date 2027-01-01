import { AnswerBox, ExercisePages, useWorksheet, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Staff, useNoteNames, type Clef } from '../kit/music/index.ts';
import { NOTE_ROOM, placeX, staffBox } from '../kit/music/staff.ts';
import type { MusicConfig, MusicRound } from './logic.ts';
import { S, shortName, SONG_TITLES } from './strings.ts';
import { tuneOf } from './tunes.ts';
import './music.css';

const PER_ROW = 8;
/** All lines of a song fit on one page. */
const PER_PAGE = 4;
/** Millimetres between two lines, as in a first music book, and the most that a staff gets in all. */
const LINE = 5.4;
const HEIGHT = 42;
/** Millimetres for the box below a note. */
const BOX = 11.5;

interface Row {
  clef: Clef;
  pitches: number[];
  beats?: number[];
  /** The first note is there as an example. */
  given: number;
}

/** Notes without names to be written down, or names whose notes are to be drawn. */
export function Worksheet({ config, rounds }: WorksheetProps<MusicConfig, MusicRound>) {
  const { t } = useLocale();
  const isDrawing = config.mode === 'read';
  const rows = isDrawing ? rounds.flatMap((round) => (round.mode === 'read' ? tuneRow(round) : [])) : nameRows(rounds);
  const songs = new Set(rounds.flatMap((round) => (round.mode === 'read' ? [tuneOf(round.tuneId).song] : [])));
  // One song has its title on the page.
  const title = songs.size === 1 ? `${t(SONG_TITLES[[...songs][0]!])}. ` : '';
  const places = Math.max(PER_ROW, ...rows.map(({ pitches }) => pitches.length));
  return (
    <ExercisePages items={rows} perPage={PER_PAGE} instruction={isDrawing ? title + t(S.paperDraw) : t(S.paperNames)}>
      {(row) => <PaperStaff {...row} places={places} isDrawing={isDrawing} />}
    </ExercisePages>
  );
}

const tuneRow = (round: Extract<MusicRound, { mode: 'read' }>): Row[] => {
  const { notes } = tuneOf(round.tuneId);
  return [{ clef: 'treble', pitches: notes.map(({ pitch }) => pitch), beats: notes.map(({ beats }) => beats), given: round.help ? 1 : 0 }];
};

/** The notes of all rounds, at most eight to a staff, and about as many on each. */
function nameRows(rounds: readonly MusicRound[]): Row[] {
  const rows: Row[] = [];
  for (const clef of ['treble', 'bass'] as const) {
    const pitches = rounds.flatMap((round) => (round.mode === 'names' && round.clef === clef ? round.pitches : []));
    const long = Math.ceil(pitches.length / Math.ceil(pitches.length / PER_ROW));
    for (let i = 0; i < pitches.length; i += long) rows.push({ clef, pitches: pitches.slice(i, i + long), given: 0 });
  }
  return rows;
}

function PaperStaff({ clef, pitches, beats, given, places, isDrawing }: Row & { places: number; isDrawing: boolean }) {
  const { answers } = useWorksheet();
  const { nameOf } = useNoteNames();
  const box = staffBox(clef, pitches, places, false);
  const unit = Math.min(LINE / 10, HEIGHT / box.height);
  const notes = pitches.map((pitch, index) => ({ pitch, beats: beats?.[index] })).slice(0, !isDrawing || answers ? undefined : given);
  return (
    <div className="mu-print" dir="ltr" style={{ width: `${box.width * unit}mm` }}>
      <div style={{ height: `${box.height * unit}mm` }}>
        <Staff clef={clef} notes={notes} places={places} room={pitches} />
      </div>
      <div className="mu-print-names">
        {pitches.map((pitch, index) => (
          <span key={index} style={{ left: `${placeX(index) * unit}mm`, width: `${NOTE_ROOM * unit}mm`, marginLeft: `${(-NOTE_ROOM / 2) * unit}mm` }}>
            {isDrawing ? <b>{shortName(pitch, nameOf)}</b> : <AnswerBox size={BOX}>{nameOf(pitch)}</AnswerBox>}
          </span>
        ))}
      </div>
    </div>
  );
}

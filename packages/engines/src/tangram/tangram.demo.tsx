import { useMemo } from 'react';
import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { Face } from './Face.tsx';
import { formOf } from './forms.ts';
import { FIGURES, PICTURES, type FigureId, type PictureId } from './gallery.ts';
import { tangram, type TangramRound } from './logic.ts';
import { puzzleOf } from './puzzle.ts';
import { Toy } from './Toy.tsx';
import './tangram.css';
import { view } from './view.ts';

export const Game = () => <StageHarness view={view} logic={tangram} config={{}} />;
export const First = () => <StageHarness view={view} logic={tangram} config={{ mode: 'first' }} />;
export const Animals = () => <StageHarness view={view} logic={tangram} config={{ themes: ['animals'] }} />;
/** The most that teachers can ask of the youngest. */
export const Fullest = () => <StageHarness view={view} logic={tangram} config={{ mode: 'first', levels: { 1: { pieces: 6, strangers: 3 } } }} />;

const Wall = ({ rounds }: { rounds: TangramRound[] }) => (
  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, 226px)', gap: 10, padding: 10, background: '#e3e9ff', direction: 'ltr' }}>
    {rounds.map((round) => (
      <Finished key={round.figure} round={round} />
    ))}
  </div>
);
/** All finished pictures beside each other, to look at their colours and faces. */
export const Figures = () => <Wall rounds={(Object.keys(FIGURES) as FigureId[]).map((figure) => ({ mode: 'tangram', figure, lines: [], turns: [0, 0, 0, 0, 0, 0, 0], flipped: false }))} />;
export const Pictures = () => <Wall rounds={(Object.keys(PICTURES) as PictureId[]).map((figure) => ({ mode: 'first', figure, coloured: false, strangers: 0, seed: 1 }))} />;

function Finished({ round }: { round: TangramRound }) {
  const { places, box, face } = useMemo(() => puzzleOf(round), [round]);
  const [wide, high] = [226, 200];
  const unit = Math.min(wide / box.width, high / box.height);
  const at = ({ x, y }: { x: number; y: number }) => ({ x: (x - box.left) * unit + (wide - box.width * unit) / 2, y: (y - box.top) * unit + (high - box.height * unit) / 2 });
  return (
    <div style={{ position: 'relative', height: high }}>
      {places.map((place, i) => {
        const form = formOf(place.piece, place);
        const { x, y } = at(place);
        return (
          <span key={i} style={{ position: 'absolute', left: x + form.box.left * unit, top: y + form.box.top * unit }}>
            <Toy form={form} paint={place.paint} unit={unit} flat />
          </span>
        );
      })}
      <Face face={face} at={at(places[face.on])} unit={unit} />
    </div>
  );
}

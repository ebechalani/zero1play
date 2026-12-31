import { useEffect, useRef, useState } from 'react';
import type { StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { ALBUM, type PictureId } from './album.ts';
import { ColorField } from './ColorField.tsx';
import { ColorPicture, PatternLook } from './ColorPicture.tsx';
import { fieldsOf, PATTERNS, type Paint, type Pattern } from './fields.ts';
import { pictureOfDrawing } from './keep.ts';
import type { ColorInRound, PaintConfig } from './logic.ts';
import { noteOf } from './notes.ts';
import { COLOR_NAMES } from './names.ts';
import { type ColorId } from './palette.ts';
import { PictureChoice } from './PictureChoice.tsx';
import { PICTURES } from './pictures/index.ts';
import { S } from './strings.ts';
import { Table, type Command, type Thing } from './Table.tsx';
import { colorThings, trayKindFor } from './tray.ts';
import { useFinish } from './useFinish.ts';

type Paints = ReadonlyMap<number, Paint>;
const NOTHING: Paints = new Map();
/** More steps than this, nobody takes back. */
const STEPS = 60;

/** Pictures with closed fields. One tap fills a field. */
export function Coloring({ round: { colors, picture: first, pictures }, env, api }: StageProps<PaintConfig, ColorInRound>) {
  const { t, n } = useLocale();
  const [id, setId] = useState<PictureId>(first);
  /** For every picture, what it looked like after each step. Another picture can be tried without losing this one. */
  const [albums, setAlbums] = useState<Partial<Record<PictureId, Paints[]>>>({});
  const [color, setColor] = useState<ColorId>(colors[0]);
  const [pattern, setPattern] = useState<Pattern>('plain');
  const [isChoosing, setChoosing] = useState(false);
  const board = useRef<HTMLDivElement>(null);

  const picture = PICTURES[id];
  const steps = albums[id] ?? [NOTHING];
  const paints = steps[steps.length - 1];
  const finish = useFinish({ env, api }, paints.size > 0, pictureOfDrawing);
  const isOff = env.paused || finish.isFramed;
  const hasBegun = Object.keys(albums).length > 0;

  const go = (next: Paints[]) => setAlbums({ ...albums, [id]: next.slice(-STEPS) });
  const fill = (index: number) => {
    const before = paints.get(index);
    api.sfx('drop');
    api.note(noteOf(colors, color), { instrument: 'marimba', seconds: 0.5 });
    if (before?.color === color && before.pattern === pattern) return;
    const next = new Map(paints).set(index, { color, pattern });
    go([...steps, next]);
    const count = fieldsOf(picture).length;
    if (next.size === count && paints.size < count) {
      api.sfx('collect');
      api.sparkle(board.current);
      api.mascot('happy', 1600);
    }
  };
  const close = () => {
    setChoosing(false);
    api.sfx('close');
  };
  useEffect(() => {
    if (finish.isFramed) setChoosing(false);
  }, [finish.isFramed]);

  const commands: Command[] = [
    ...(pictures.length > 1
      ? [{
          id: 'album', label: t(S.album), look: 'grid' as const, isOff,
          onPress() {
            setChoosing(!isChoosing);
            api.sfx(isChoosing ? 'close' : 'open');
          },
        }]
      : []),
    {
      id: 'undo', label: t(S.undo), look: 'undo', isOff: steps.length < 2 || isOff || isChoosing,
      onPress() {
        go(steps.slice(0, -1));
        api.sfx('whoosh');
      },
    },
    {
      id: 'clean', label: t(S.clean), look: 'file', isOff: paints.size === 0 || isOff || isChoosing,
      onPress() {
        go([...steps, NOTHING]);
        api.sfx('flip');
      },
    },
  ];
  const patterns = env.difficulty === 3
    ? PATTERNS.map((one): Thing => ({
        id: one,
        label: t(S[one]),
        look: <PatternLook color={color} pattern={one} />,
        isTaken: one === pattern,
        onTake() {
          setPattern(one);
          api.sfx('pick');
        },
      }))
    : [];

  return (
    <Table
      env={env}
      tray={colorThings(colors, color, env.difficulty, t, (one) => {
        setColor(one);
        api.note(noteOf(colors, one), { instrument: 'marimba', seconds: 0.4 });
      })}
      trayKind={trayKindFor(env.difficulty)}
      trayLabel={t(S.colors)}
      tools={patterns}
      toolsLabel={t(S.toolbox)}
      commands={commands}
      isMade={paints.size > 0}
      finish={finish}
      aspect={(picture.width + 12) / (picture.height + 12)}
      paper="white"
    >
      <div ref={board} className="pt-board" inert={isChoosing}>
        <ColorField
          key={id}
          picture={picture}
          label={t(S.picture, { name: t(ALBUM[id].name) })}
          paints={paints}
          color={color}
          isOff={isOff}
          isCalm={env.reducedMotion}
          invites={!hasBegun && !isOff}
          labelOf={(index) => {
            const paint = paints.get(index);
            return t(S.field, { n: n(index + 1), count: n(fieldsOf(picture).length), color: paint ? t(COLOR_NAMES[paint.color]) : t(S.blank) });
          }}
          onFill={fill}
        />
      </div>
      {/* For the album: the picture without everything that can be touched. */}
      {finish.isFramed && (
        <div className="pt-kept" hidden>
          <ColorPicture picture={picture} paints={paints} />
        </div>
      )}
      {isChoosing && (
        <PictureChoice
          pictures={pictures}
          current={id}
          paintsOf={(one) => albums[one]?.at(-1) ?? NOTHING}
          onClose={close}
          onChoose={(one) => {
            setId(one);
            setChoosing(false);
            api.sfx('flip');
          }}
        />
      )}
    </Table>
  );
}

import { useMemo, useState } from 'react';
import { Icon } from '@zero1/art';
import { useAudio, useSpeaking } from '@zero1/audio';
import { EXPRESSIONS, withSnapshots, type Expression, type FileRef, type Resource } from '@zero1/core';
import { CharacterView, LibraryProvider, Picture, SceneBackdrop, useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Button, IconButton, Panel } from '@zero1/ui';
import { Slot } from './Slot.tsx';
import { FACES, S } from './strings.ts';
import type { Change } from './usePicture.ts';

/** A character can still move its mouth on a device without a voice. */
const SILENT_MS = 2500;

/** The faces of a character, tried out in a scene. */
export function Faces({ data, onChange }: { data: Resource; onChange: Change }) {
  const { t, spoken, lang } = useLocale();
  const audio = useAudio();
  const isSpeaking = useSpeaking();
  const library = useLibrary();
  const [shown, setShown] = useState<Expression>('idle');
  const [isMiming, setIsMiming] = useState(false);
  const { expressions = {}, rig } = data;
  // The character on the stage is the one that is being changed, and not the one that was saved.
  const preview = useMemo(() => withSnapshots(library, [data]), [library, data]);
  const scene = library.resources().find(({ kind, backdrop }) => kind === 'background' && !backdrop?.dark);
  const set = (face: Expression, file: FileRef | undefined) => {
    onChange((now) => {
      const next = { ...now.expressions };
      if (file) next[face] = file;
      else delete next[face];
      return { ...now, expressions: Object.keys(next).length > 0 ? next : undefined };
    });
    setShown(face);
  };
  const talk = async () => {
    if ((await audio.say(spoken(data.name) || spoken(FACES[shown]), lang)) !== 'none') return;
    setIsMiming(true);
    setTimeout(() => setIsMiming(false), SILENT_MS);
  };
  return (
    <Panel title={t(S.faces)} description={t(rig ? S.puppet : S.facesText)}>
      <div className="library-stage">
        <LibraryProvider library={preview}>
          <SceneBackdrop resource={scene}>
            <span className="library-standing">
              <CharacterView id={data.id} expression={shown} talking={isSpeaking || isMiming} title={`${t(data.name)}: ${t(FACES[shown])}`} />
            </span>
          </SceneBackdrop>
        </LibraryProvider>
        <Button size="sm" icon="voice" onClick={() => void talk()}>
          {t(S.talk)}
        </Button>
      </div>
      <ul className="library-faces">
        {EXPRESSIONS.map((face) => {
          const name = t(FACES[face]);
          const file = expressions[face];
          return (
            <li key={face} data-shown={face === shown || undefined}>
              {rig ? (
                <button type="button" className="library-slot" aria-pressed={face === shown} onClick={() => setShown(face)}>
                  <CharacterView id={rig} expression={face} still />
                  <span>{name}</span>
                </button>
              ) : (
                <>
                  <button type="button" className="library-slot" data-missing={!file || undefined} aria-pressed={face === shown} aria-label={t(S.showFace, { name })} onClick={() => setShown(face)}>
                    <Picture resource={data} expression={face} still alt="" />
                    <span>{name}</span>
                  </button>
                  <Slot family="image" label={t(file ? S.replaceFace : S.addFace, { name })} className="library-face-add" onFile={(next) => set(face, next)}>
                    <Icon name={file ? 'upload' : 'plus'} />
                  </Slot>
                  {file && <IconButton size="sm" icon="trash" label={t(S.removeFace, { name })} onClick={() => set(face, undefined)} />}
                </>
              )}
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

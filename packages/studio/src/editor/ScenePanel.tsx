import { useEffect, useState } from 'react';
import { Icon } from '@zero1/art';
import { MUSIC_TRACKS, useAudio } from '@zero1/audio';
import { applyTheme, themeSwapsPictures, type Scene, type Theme } from '@zero1/core';
import { CharacterView, Picture } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { NO_MUSIC, sceneFor } from '@zero1/player';
import { Field, IconButton, SelectField, useToast } from '@zero1/ui';
import { useStudio } from '../host.tsx';
import { useEditor } from './context.ts';
import { S } from './strings.ts';

const MASCOTS = ['zero', 'one'];

/** Where the game takes place, who is there, and what it sounds like. */
export function ScenePanel() {
  const { activity, change, library, pick } = useEditor();
  const { engines, companion = 'zero' } = useStudio();
  const { t } = useLocale();
  const audio = useAudio();
  const toast = useToast();
  const [playing, setPlaying] = useState(false);
  useEffect(() => () => audio.music(null), [audio]);
  const { scene } = activity;
  const { catalog } = library;
  const now = sceneFor(activity, library, companion);
  const set = (part: Partial<Scene>) => change((before) => ({ ...before, scene: { ...before.scene, ...part } }));

  const choose = (theme: Theme) => {
    const swaps = themeSwapsPictures(activity, theme, engines);
    const before = activity.config;
    change((current) => applyTheme(current, theme, engines));
    if (swaps) toast.info(t(S.themeSwaps), { action: { label: t(S.keepPictures), onAction: () => change((current) => ({ ...current, config: before })) } });
  };
  const chooseBackground = async () => {
    const chosen = await pick({ title: S.chooseBackground, kinds: ['background'], max: 1, selected: scene.backgroundId ? [scene.backgroundId] : [] });
    if (chosen) set({ backgroundId: chosen[0], themeId: null });
  };
  const chooseCharacter = async () => {
    const chosen = await pick({ title: S.chooseCharacter, kinds: ['character'], max: 1, selected: scene.characterId ? [scene.characterId] : [] });
    if (chosen) set({ characterId: chosen[0] });
  };
  const listen = (track: string | null) => {
    audio.music(track);
    setPlaying(track !== null);
  };
  const themes = catalog.themes.filter((theme) => theme.enabled && library.resource(theme.backgroundId));
  const own = scene.characterId && !MASCOTS.includes(scene.characterId) ? scene.characterId : null;
  return (
    <>
      <Field group label={t(S.theme)} help={t(S.themeText)}>
        <div className="ed-themes">
          {themes.map((theme) => (
            <button key={theme.id} type="button" aria-pressed={scene.themeId === theme.id} onClick={() => choose(theme)}>
              <Picture resource={library.resource(theme.backgroundId)} still alt="" />
              <span>{t(theme.name)}</span>
            </button>
          ))}
        </div>
      </Field>
      <Field group label={t(S.background)}>
        <button type="button" className="ed-scenery" onClick={() => void chooseBackground()}>
          <span>{now.background && <Picture resource={now.background} still alt="" />}</span>
          <strong>{t(now.background?.name)}</strong>
          <Icon name="edit" />
        </button>
        {(scene.backgroundId || scene.themeId) && (
          <button type="button" className="ed-link" onClick={() => set({ backgroundId: null, themeId: null })}>
            {t(S.ownScene)}
          </button>
        )}
      </Field>
      <Field group label={t(S.character)}>
        <div className="ed-cast">
          <button type="button" aria-pressed={scene.characterId === null} onClick={() => set({ characterId: null })}>
            <span className="ed-cast-both">
              <CharacterView id="zero" still />
              <CharacterView id="one" still />
            </span>
            {t(S.companion)}
          </button>
          {[...MASCOTS, ...(own ? [own] : [])].map((id) => (
            <button key={id} type="button" aria-pressed={scene.characterId === id} onClick={() => set({ characterId: id })}>
              <CharacterView id={id} still />
              {t(library.resource(id)?.name) || (id === 'zero' ? 'Zero' : 'One')}
            </button>
          ))}
          <button type="button" onClick={() => void chooseCharacter()}>
            <Icon name="character" />
            {t(S.otherCharacter)}
          </button>
        </div>
      </Field>
      <div className="ed-music">
        <SelectField
          label={t(S.music)}
          icon="music"
          value={scene.music ?? ''}
          onChange={(track) => {
            set({ music: track || null });
            if (playing) listen(track === NO_MUSIC ? null : track || now.music);
          }}
          options={[
            { value: '', label: t(S.usualMusic) },
            { value: NO_MUSIC, label: t(S.noMusic) },
            ...MUSIC_TRACKS.map((track) => ({ value: track, label: t(catalog.worlds.find(({ id }) => id === track)?.name) || (track === 'home' ? t(S.homeMusic) : track) })),
          ]}
        />
        <IconButton icon={playing ? 'stop' : 'play'} variant="secondary" label={t(playing ? S.stopMusic : S.hearMusic)} disabled={!playing && !now.music} onClick={() => listen(playing ? null : now.music)} />
      </div>
    </>
  );
}

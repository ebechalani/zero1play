import { useEffect, useMemo, useState } from 'react';
import { applyTheme, type Activity, type Library, type Theme } from '@zero1/core';
import { CharacterView, useLibrary, useReducedMotion } from '@zero1/engine-sdk';
import { LocaleProvider, useLocale } from '@zero1/i18n';
import { ENGINE_NAMES, Player } from '@zero1/player';
import { ActivityPicker, useStudio } from '@zero1/studio';
import { Button, IconButton, SelectField, ToyButton } from '@zero1/ui';
import { S } from './strings.ts';
import './stage.css';

/** The games in which a theme changes the most: the backs of the cards, then what is counted, put in a row or lies on the map. */
const SHOWN = ['memory', 'counting', 'pattern', 'robot-grid'];
const OTHER = 'other';

/** The library with the theme as it is on the page now, so that the player finds it before it is saved. */
const withTheme = (library: Library, theme: Theme): Library => ({ ...library, catalog: { ...library.catalog, themes: [...library.catalog.themes.filter(({ id }) => id !== theme.id), theme] } });

/** What was changed last, as soon as nobody has changed anything for a moment. */
function useSettled<T>(value: T, ms: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

interface TryThemeProps {
  theme: Theme;
  /** There is no place yet, and somebody wants to choose one. */
  onPlace(): void;
}

/** A real game of the library in this theme. It starts again whenever the look changes. */
export function TryTheme({ theme: newest, onPlace }: TryThemeProps) {
  const { t, lang } = useLocale();
  const library = useLibrary();
  const { engines, playerSettings, companion = 'zero' } = useStudio();
  const calm = useReducedMotion();
  const all = library.activities();
  const samples = useMemo(() => {
    // Games of the first worlds are about pictures, and pictures show a theme best.
    const place = ({ worldId }: Activity) => (library.catalog.worlds.findIndex(({ id }) => id === worldId) + 100) % 100;
    const games = all.filter(({ status }) => status === 'published').sort((a, b) => place(a) - place(b) || a.id.localeCompare(b.id));
    return SHOWN.flatMap((engine) => games.find((activity) => activity.engine.id === engine) ?? []);
  }, [all, library]);
  const [chosen, setChosen] = useState<string | null>(null);
  const [isPicking, setIsPicking] = useState(false);
  const [round, setRound] = useState(1);
  const [muted, setMuted] = useState(false);
  const activity = library.activity(chosen ?? '') ?? samples[0] ?? all[0];
  const theme = useSettled(newest, 300);
  // A new name is no reason to begin again.
  const look = JSON.stringify([theme.backgroundId, theme.characterId, theme.palette, theme.pattern, theme.objectIds]);
  const shown = useMemo(() => activity && themed(activity, theme, engines), [activity, look, engines]);
  const scene = useMemo(() => withTheme(library, theme), [library, library.revision, look]);

  if (!activity || !shown) return <p className="quiet">{t(S.noGames)}</p>;
  const options = [
    ...samples.map(({ id, engine, title }) => ({ value: id, label: `${t(ENGINE_NAMES[engine.id as keyof typeof ENGINE_NAMES])} · ${t(title)}` })),
    ...(samples.includes(activity) ? [] : [{ value: activity.id, label: t(activity.title) }]),
    { value: OTHER, label: `${t(S.otherGame)}…` },
  ];
  if (!library.resource(theme.backgroundId)) {
    return (
      <div className="stage-place">
        <div className="stage theme-stage">
          <div className="theme-over">
            <CharacterView id={companion} expression="thinking" />
            <Button variant="primary" icon="image" onClick={onPlace}>
              {t(S.choosePlace)}
            </Button>
            <p>{t(S.previewPlace)}</p>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="stage-place">
      <div className="stage-tools theme-tools">
        <SelectField label={t(S.shownWith)} hideLabel icon="activities" value={activity.id} onChange={(id) => (id === OTHER ? setIsPicking(true) : setChosen(id))} options={options} />
        <IconButton icon="refresh" variant="secondary" label={t(S.otherRounds)} onClick={() => setRound(round + 1)} />
      </div>
      <div className="stage theme-stage" data-stage>
        {/* Children read Arabic with all its vowel marks. */}
        <LocaleProvider lang={lang} tashkeel>
          <Player
            key={[activity.id, look, lang, library.revision, round].join()}
            quiet
            seed={round}
            activity={shown}
            library={scene}
            lang={lang}
            difficulty={activity.difficulty}
            companion={companion}
            settings={{ tapMode: false, showWords: true, speed: 1, ...playerSettings, reducedMotion: playerSettings?.reducedMotion ?? calm }}
            muted={muted}
            onMuted={setMuted}
            onFinish={() => {}}
            onExit={() => {}}
            outro={
              <div className="theme-over">
                <p>{t(S.gameOver)}</p>
                <ToyButton color="leaf" icon="restart" onClick={() => setRound(round + 1)}>
                  {t(S.playAgain)}
                </ToyButton>
              </div>
            }
          />
        </LocaleProvider>
      </div>
      <ActivityPicker
        open={isPicking}
        single
        onClose={() => setIsPicking(false)}
        onPick={([id]) => {
          setChosen(id);
          setIsPicking(false);
        }}
        groups={[{ id: 'all', label: t(S.games), activities: all }]}
      />
    </div>
  );
}

const themed = (activity: Activity, theme: Theme, engines: Parameters<typeof applyTheme>[2]): Activity => ({ ...applyTheme(activity, theme, engines), snapshots: [] });

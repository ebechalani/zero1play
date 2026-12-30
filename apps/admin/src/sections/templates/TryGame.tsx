import { useEffect, useMemo, useState } from 'react';
import { checkActivity, type Activity, type Difficulty, type EngineLogic, type Template } from '@zero1/core';
import { CharacterView, useLibrary, useReducedMotion } from '@zero1/engine-sdk';
import { LocaleProvider, useLocale } from '@zero1/i18n';
import { Player } from '@zero1/player';
import { useStudio } from '@zero1/studio';
import { IconButton, SelectField, ToyButton } from '@zero1/ui';
import { S as T } from '../themes/strings.ts';
import { withSettings, type Setting, type Settings } from './presets.ts';
import { coverOf, shelvesFor } from './showing.ts';
import { S } from './strings.ts';
import '../themes/stage.css';
import '../themes/themes.css';

interface TryGameProps {
  engine: EngineLogic;
  settings: Settings;
  level: Difficulty;
  /** Shows this one. Without it, the levels are shown with every variant of the game. */
  template?: Template;
  /** The game has to have this setting, because somebody has just changed it. */
  about?: Setting | null;
}

/** What was changed last, as soon as nobody has changed anything for a moment. */
function useSettled<T>(value: T, ms: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

/** A real game of the library with these settings. It starts again whenever one of them changes. */
export function TryGame(newest: TryGameProps) {
  const { t, lang } = useLocale();
  const library = useLibrary();
  const { engines, playerSettings, companion = 'zero' } = useStudio();
  const calm = useReducedMotion();
  const [chosen, setChosen] = useState<string | null>(null);
  const [round, setRound] = useState(1);
  const [muted, setMuted] = useState(false);

  // A new name is no reason to begin again.
  const key = JSON.stringify([newest.engine.id, newest.settings, newest.level, newest.about?.id]);
  const { engine, settings, level, template, about } = useSettled(useMemo(() => newest, [key]), 300);
  const shelves = useMemo(() => shelvesFor(library, engine, lang, template), [library, library.revision, engine, lang, template]);
  const shown = useMemo(() => {
    // It stays at this level, however well somebody plays.
    const show = (game: Activity): Activity => ({ ...withSettings(game, engine, settings, !template), difficulty: level, adaptive: false });
    const games = shelves.flatMap((shelf) => shelf.games).filter(({ config }) => about?.visible?.(engine.schema.parse(config)) ?? true);
    // One that has enough pictures for every level.
    const game = games.find(({ id }) => id === chosen) ?? games.find((one) => checkActivity({ ...show(one), adaptive: true }, library, engines).length === 0) ?? games[0] ?? (template && coverOf(template, { library, engines }));
    if (!game) return null;
    const activity = show(game);
    return { activity, issues: checkActivity(activity, library, engines) };
  }, [shelves, engine, settings, level, template, about, chosen, library, engines]);

  const option = ({ id, title }: Activity) => ({ value: id, label: t(title) });
  const problem = shown ? shown.issues.find((issue) => issue.level === 'error')?.message : S.noGame;
  return (
    <div className="stage-place">
      <div className="stage-tools theme-tools">
        {shown && shelves.length > 0 && (
          <SelectField
            label={t(S.shownWith)}
            hideLabel
            icon="activities"
            value={shown.activity.id}
            onChange={setChosen}
            options={shelves.length > 1 ? shelves.map(({ label, games }) => ({ label: t(label), options: games.map(option) })) : shelves[0].games.map(option)}
          />
        )}
        <IconButton icon="refresh" variant="secondary" label={t(T.otherRounds)} onClick={() => setRound(round + 1)} />
      </div>
      <div className="stage theme-stage" data-stage>
        {problem || !shown ? (
          <div className="theme-over">
            <CharacterView id={companion} expression="thinking" />
            <p>{t(problem)}</p>
          </div>
        ) : (
          // Children read Arabic with all its vowel marks.
          <LocaleProvider lang={lang} tashkeel>
            <Player
              key={[shown.activity.id, JSON.stringify([settings, level]), lang, library.revision, round].join()}
              quiet
              seed={round}
              activity={shown.activity}
              library={library}
              lang={lang}
              difficulty={level}
              companion={companion}
              settings={{ tapMode: false, showWords: true, speed: 1, ...playerSettings, reducedMotion: playerSettings?.reducedMotion ?? calm }}
              muted={muted}
              onMuted={setMuted}
              onFinish={() => {}}
              onExit={() => {}}
              outro={
                <div className="theme-over">
                  <p>{t(T.gameOver)}</p>
                  <ToyButton color="leaf" icon="restart" onClick={() => setRound(round + 1)}>
                    {t(T.playAgain)}
                  </ToyButton>
                </div>
              }
            />
          </LocaleProvider>
        )}
      </div>
      {!problem && shown?.issues.map(({ message }) => <p key={t(message)} className="quiet">{t(message)}</p>)}
    </div>
  );
}

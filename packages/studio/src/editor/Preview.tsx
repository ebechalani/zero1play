import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Icon } from '@zero1/art';
import { useAudio } from '@zero1/audio';
import { LANG_INFO, scoreSession, type Activity, type Lang, type PlayResult } from '@zero1/core';
import { CharacterView, useReducedMotion } from '@zero1/engine-sdk';
import { LEVEL_NAMES, LEVELS, useLocale } from '@zero1/i18n';
import { Completion, langFor, Player, type PlayerProps } from '@zero1/player';
import { firstStop, IconButton, openQuietly, Segmented, ToyButton } from '@zero1/ui';
import { useStudio } from '../host.tsx';
import { useEditor } from './context.ts';
import { Solution } from './Solution.tsx';
import { S } from './strings.ts';

/** What was changed last, as soon as nobody has changed anything for a moment. */
function useSettled<T>(value: T, ms: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

/** The game itself, playable at any time. It starts again whenever something about it changes. */
export function Preview({ target, small }: { target: 'scene' | 'game' | null; small: boolean }) {
  const { activity, engine: logic, config: content, library, lang, setLang, level, setLevel, issues } = useEditor();
  const { t } = useLocale();
  const { playerSettings, companion = 'zero' } = useStudio();
  const calm = useReducedMotion();
  const [round, setRound] = useState(1);
  const [muted, setMuted] = useState(false);
  const { engine, config, rules, scene, languages, worldId } = useSettled(activity, 300);
  // Texts are shown live. Everything else deals new rounds.
  const key = useMemo(
    () => JSON.stringify([engine, config, rules, scene, languages, worldId, lang, level, library.revision, round]),
    [engine, config, rules, scene, languages, worldId, lang, level, library.revision, round],
  );
  const current = useMemo(() => ({ ...activity, snapshots: [] }), [activity]);
  const settings = { tapMode: false, showWords: true, speed: 1, ...playerSettings, reducedMotion: playerSettings?.reducedMotion ?? calm };
  const problem = issues.find((issue) => issue.level === 'error');
  return (
    <section className="ed-preview" aria-label={t(S.preview)}>
      <h2 className="sr-only">{t(S.preview)}</h2>
      <div className="ed-preview-bar">
        {/* Nobody is offered a level where it changes nothing. */}
        {(logic.levelled?.(content) ?? true) && (
          <Segmented hideLabel size="sm" label={t(S.level)} value={String(level)} onChange={(value) => setLevel(Number(value) as typeof level)} options={LEVELS.map((one) => ({ value: String(one), label: t(LEVEL_NAMES[one]) }))} />
        )}
        <span className="ed-preview-tools">
          {activity.languages.length > 1 && (
            <Segmented hideLabel size="sm" label={t(S.language)} value={langFor(activity, lang)} onChange={(value: Lang) => setLang(value)} options={activity.languages.map((one) => ({ value: one, label: small ? LANG_INFO[one].shortName : LANG_INFO[one].nativeName }))} />
          )}
          <IconButton icon="refresh" size="sm" label={t(S.otherRounds)} onClick={() => setRound(round + 1)} />
        </span>
      </div>
      <div className="ed-screen" data-stage data-over={target !== null || undefined}>
        {problem ? (
          <div className="ed-almost">
            <CharacterView id={companion} expression="thinking" />
            <div>
              <h3>{t(S.almostReady)}</h3>
              <p>{t(problem.message)}</p>
              <Solution issue={problem} primary />
            </div>
          </div>
        ) : (
          <Player
            key={key}
            quiet
            seed={round}
            activity={current}
            library={library}
            lang={lang}
            difficulty={level}
            companion={companion}
            settings={settings}
            muted={muted}
            onMuted={setMuted}
            onFinish={() => {}}
            onExit={() => {}}
            outro={
              <div className="ed-over">
                <p>{t(S.playToTheEnd)}</p>
                <ToyButton color="leaf" icon="restart" onClick={() => setRound(round + 1)}>
                  {t(S.playAgain)}
                </ToyButton>
              </div>
            }
          />
        )}
        {target === 'scene' && (
          <p className="ed-screen-drop">
            <Icon name="background" />
            {t(S.dropScene)}
          </p>
        )}
      </div>
    </section>
  );
}

/** How a game is played here: with whom, how fast, and with sound or without. */
type Way = Pick<PlayerProps, 'companion' | 'settings' | 'muted' | 'onMuted'>;

/** The whole screen, exactly as children get it. Nothing that happens here is counted. */
export function TryFrame({ label, onClose, children }: { label: string; onClose(): void; children(way: Way): ReactNode }) {
  const audio = useAudio();
  const { playerSettings, companion = 'zero' } = useStudio();
  const calm = useReducedMotion();
  const dialog = useRef<HTMLDialogElement>(null);
  const [muted, setMuted] = useState(audio.settings.muted);
  const settings = { tapMode: false, showWords: true, speed: 1, ...playerSettings, reducedMotion: playerSettings?.reducedMotion ?? calm };
  // Before the window has left the page: after that, nobody gives the focus back.
  useLayoutEffect(() => {
    const element = dialog.current!;
    openQuietly(element);
    firstStop(element)?.focus({ preventScroll: true });
    return () => {
      element.close();
      audio.music(null);
      audio.stopVoice();
    };
  }, [audio]);
  const mute = (value: boolean) => {
    setMuted(value);
    audio.update({ muted: value });
  };
  return (
    <dialog
      ref={dialog}
      className="ed-try"
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      {children({ companion, settings, muted, onMuted: mute })}
    </dialog>
  );
}

/** The whole game, from the first round to the stars. */
export function TryOut({ activity, onClose }: { activity: Activity; onClose(): void }) {
  const { library, lang, level } = useEditor();
  const { t } = useLocale();
  const [run, setRun] = useState(0);
  const [result, setResult] = useState<PlayResult | null>(null);
  const current = useMemo(() => ({ ...activity, snapshots: [] }), [activity]);
  const again = () => {
    setResult(null);
    setRun(run + 1);
  };
  return (
    <TryFrame label={t(activity.title)} onClose={onClose}>
      {(way) => (
        <Player
          key={run}
          activity={current}
          library={library}
          lang={lang}
          difficulty={level}
          {...way}
          onFinish={setResult}
          onExit={onClose}
          outro={
            result && (
              <Completion
                stars={activity.rules.scoring === 'stars' ? scoreSession(result, activity.rules).stars : null}
                rewards={[]}
                onAgain={again}
                onBack={onClose}
                back={t(S.leaveTry)}
              />
            )
          }
        />
      )}
    </TryFrame>
  );
}

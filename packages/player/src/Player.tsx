import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  hasText,
  withSnapshots,
  type Activity,
  type Difficulty,
  type KeptPicture,
  type Lang,
  type Library,
  type LocalizedText,
  type PlayResult,
  type SessionSnapshot,
} from '@zero1/core';
import { useAudio, type AudioEngine } from '@zero1/audio';
import { ANSWER_TIME, CharacterView, LibraryProvider, SceneBackdrop } from '@zero1/engine-sdk';
import { LocaleProvider, useLocale } from '@zero1/i18n';
import { KidDialog, Plate, RingProgress, RoundButton, SpeechBubble, Spinner, ToyButton } from '@zero1/ui';
import { useStore } from 'zustand';
import { createCompanion } from './companion.ts';
import { HostContext, KeptContext } from './Completion.tsx';
import { EffectsContext, EffectsLayer, useEffects } from './effects/Effects.tsx';
import { instructionOf, openGame } from './game.ts';
import { GameStage, type PlayerSettings } from './GameStage.tsx';
import { langFor, sceneFor } from './scene.ts';
import { isGameOver, type Game } from './session.ts';
import { LevelButton, LevelDialog, type LevelChoices } from './Levels.tsx';
import { K, PRAISE, TRY_AGAIN } from './texts.ts';
import { TimeLeft } from './TimeLeft.tsx';
import { useGaze } from './useGaze.ts';
import { useIsTall } from './useIsTall.ts';
import './player.css';

/** Help is offered after this long without a touch. Whoever keeps trying is left alone for longer. */
const QUIET_MS = 22_000;
const BUSY_MS = 66_000;
/** So long a game has for giving a tip in its own words. After that the friend says the usual sentence. */
const HINT_MS = 250;

export interface PlayerProps {
  activity: Activity;
  library: Library;
  /** The wanted language. The activity's own is used when it does not have this one. */
  lang: Lang;
  difficulty: Difficulty;
  /** Shows the level of the game, and lets the child choose another one. Left out when a grown-up has decided it. */
  levels?: LevelChoices | null;
  /** Who plays along when the activity does not choose a character. */
  companion: string;
  settings: PlayerSettings;
  /** Continue here. */
  resume?: SessionSnapshot | null;
  muted: boolean;
  onMuted(muted: boolean): void;
  /** Called after every round, so that closing the app loses one round at most. Null when the child starts again and nothing of before is wanted any more. */
  onProgress?(snapshot: SessionSnapshot | null): void;
  /** The last round is over, and only the cheering is still to come. A child can leave in the middle of that, so what was played should be kept now. */
  onPlayed?(result: PlayResult): void;
  /** Everything is over, the cheering as well. */
  onFinish(result: PlayResult): void;
  /** The child leaves. The snapshot is null when there is nothing to continue. */
  onExit(snapshot: SessionSnapshot | null): void;
  /**
   * Keeps something that the child has made, and resolves to true once it is in the album. The end
   * of the game shows it then. Left out where there is no album.
   */
  onKeep?(picture: KeptPicture): Promise<boolean>;
  /** Takes the place of the game when it is over. */
  outro?: ReactNode;
  /**
   * A group plays together: there is no time limit, nothing goes on by itself, and nobody
   * is hurried. Whoever leads the game uses `controls`, which take the place of the bar.
   */
  relaxed?: boolean;
  controls?(game: Game): ReactNode;
  /**
   * For the live preview while somebody edits: no music, no voice and no clock until
   * the game is touched, and no way out of it.
   */
  quiet?: boolean;
  /** The same seed always brings the same rounds. Without it, every game is different. */
  seed?: number;
  /** Told about every answer that counted. */
  onAnswer?(outcome: 'first-try' | 'correct' | 'retry'): void;
}

/** One activity, from the instruction to the last round. Give it a `key`, so that another activity starts afresh. */
export function Player({ activity, library: shared, lang, ...rest }: PlayerProps) {
  const library = useMemo(() => withSnapshots(shared, activity.snapshots), [shared, activity]);
  return (
    <LocaleProvider lang={langFor(activity, lang)}>
      <LibraryProvider library={library}>
        <Opened activity={activity} library={library} {...rest} />
      </LibraryProvider>
    </LocaleProvider>
  );
}

type TableProps = Omit<PlayerProps, 'lang'>;

function Opened(props: TableProps) {
  const { lang, numerals, dir, t } = useLocale();
  const { activity, library, difficulty, resume, companion, onExit, relaxed, quiet = false, seed } = props;
  const [alarm] = useState(() => createAlarm(!quiet));
  const [opened] = useState(() => openGame({ activity, library, lang, numerals, difficulty, resume, relaxed, seed, clock: alarm.clock }));
  if (opened.game) return <Table {...props} game={opened.game} alarm={alarm} />;
  return (
    <div role={quiet ? 'group' : 'main'} className="zp zp-problem" lang={lang} dir={dir}>
      <CharacterView id={companion} expression="thinking" className="zp-problem-friend" />
      <Plate level={1} color="yellow">
        {t(K.cannotPlay)}
      </Plate>
      <p className="text-xl">{t(opened.issue)}</p>
      {!quiet && (
        <ToyButton size="lg" icon="back" onClick={() => onExit(null)}>
          {t(K.back)}
        </ToyButton>
      )}
    </div>
  );
}

/** Up to so many letters the instruction stands beside the button for listening. Longer ones need all the room around it. */
const FEW_WORDS = 36;
/** From here on also the friend has to leave some room. */
const MANY_WORDS = 70;

/** Knows whether somebody plays already. Until then the game is silent and its clock stands still. */
function createAlarm(isAwake: boolean) {
  let wokenAt = isAwake ? 0 : null;
  return {
    wake: () => void (wokenAt ??= performance.now()),
    isAwake: () => wokenAt !== null,
    clock: () => (wokenAt === null ? 0 : performance.now() - wokenAt),
  };
}

function Table(props: TableProps & { game: Game; alarm: ReturnType<typeof createAlarm> }) {
  const { activity, library, difficulty, companion: friend, settings, muted, onMuted, onProgress, onPlayed, onFinish, onExit, outro, game, levels, relaxed = false, controls, quiet = false, alarm, onAnswer, onKeep } = props;
  const { lang, dir, t, spoken } = useLocale();
  const shared = useAudio();
  const [audio] = useState(() => (quiet ? sleepy(shared, alarm.isAwake) : shared));
  const [awake, setAwake] = useState(!quiet);
  const touchedAt = useRef(0);
  const touch = () => {
    touchedAt.current = performance.now();
    alarm.wake();
    setAwake(true);
  };
  const state = useStore(game);
  const { phase, roundIndex, run, hint, paused, roundSolved } = state;
  const scene = useMemo(() => sceneFor(activity, library, friend), [activity, library, friend]);
  // A recorded instruction speaks for the whole game.
  const isOneForAll = Boolean(activity.voice[lang]);
  const instructions = useMemo(
    () => game.rounds().map((round) => instructionOf(activity, game.config, lang, difficulty, isOneForAll ? undefined : round)),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- every new run has new rounds
    [activity, game, lang, difficulty, isOneForAll, run],
  );
  const wanted = instructions[Math.min(roundIndex, instructions.length - 1)];
  const said = useRef(wanted);
  // The same words again are nothing new to say.
  if (t(said.current) !== t(wanted)) said.current = wanted;
  const instruction = said.current;
  // The layout belongs to the game. It does not change with every remark of the friend.
  const length = Math.max(...instructions.map((one) => t(one).replace(/\p{M}/gu, '').length));
  const words = length > MANY_WORDS ? 'many' : length > FEW_WORDS ? 'some' : 'few';
  const [companion] = useState(() => createCompanion({ audio, lang, spoken, urlOf: (file) => library.fileUrl(file) }));
  const { line, expression, talking } = useStore(companion);
  const { effects, layer } = useEffects(awake && !settings.reducedMotion, scene.colors);
  const [menu, setMenu] = useState(false);
  const [levelsOpen, setLevelsOpen] = useState(false);
  const [offersHelp, setOffersHelp] = useState(false);
  const [luck] = useState(() => Math.floor(Math.random() * 100));
  const [kept, setKept] = useState<KeptPicture[]>([]);
  const root = useRef<HTMLDivElement>(null);
  const tall = useIsTall(root);
  const look = useGaze(root, !settings.reducedMotion && phase === 'playing');
  const latest = useRef({ onProgress, onPlayed, onFinish });
  latest.current = { onProgress, onPlayed, onFinish };

  const instruct = useCallback(
    () => void companion.tell({ text: instruction, recording: activity.voice[lang], expression: 'explaining' }),
    [companion, instruction, activity, lang],
  );
  useEffect(() => {
    instruct();
    return () => companion.quiet();
  }, [instruct, companion, run]);
  useEffect(() => {
    if (!quiet) audio.music(scene.music);
  }, [audio, scene.music, quiet]);

  // The clock stands still while a menu is open or nobody is looking.
  const isAsked = menu || levelsOpen;
  useEffect(() => {
    if (!isAsked) return;
    game.pause('menu');
    return () => game.resume('menu');
  }, [isAsked, game]);
  useEffect(() => {
    const watch = () => {
      if (!document.hidden) return game.resume('hidden');
      game.pause('hidden');
      if (hasBegun(game) && !isGameOver(game.getState())) latest.current.onProgress?.(game.snapshot());
    };
    document.addEventListener('visibilitychange', watch);
    return () => document.removeEventListener('visibilitychange', watch);
  }, [game]);

  /** One of these, never the same twice in a row. The activity's own words come first. */
  const choose = (own: LocalizedText[], usual: LocalizedText[], count: number) => {
    const list = own.some((text) => hasText(text, lang)) ? own.filter((text) => hasText(text, lang)) : usual;
    return list[(luck + count) % list.length];
  };

  // Celebrates a solved round, then goes on.
  const [celebrated, setCelebrated] = useState(false);
  useEffect(() => {
    setCelebrated(false);
    if (phase !== 'solved') return;
    let isOver = false;
    const { hint: hints, roundMistakes } = game.getState();
    const usual = hints > 0 ? PRAISE.withHelp : roundMistakes > 0 ? PRAISE.keptTrying : game.asks ? PRAISE.firstTry : PRAISE.played;
    audio.sfx('round');
    effects.sparkle(root.current?.querySelector('.zp-stage') ?? null, 36);
    void companion
      .tell({ text: choose(activity.feedback.correct, usual, roundIndex), expression: 'celebrating', holdMs: 1500 })
      .then(() => !isOver && setCelebrated(true));
    return () => {
      isOver = true;
    };
  }, [phase, roundIndex, run]);
  useEffect(() => {
    if (celebrated && !paused && !relaxed && game.getState().phase === 'solved') game.next();
  }, [celebrated, paused, relaxed, game]);

  useEffect(() => {
    if (phase !== 'answer' || paused) return;
    void companion.tell({ text: K.shown, expression: 'explaining' });
    if (relaxed) return;
    const timer = setTimeout(() => game.next(), ANSWER_TIME);
    return () => clearTimeout(timer);
  }, [phase, paused, roundIndex, relaxed, game, companion]);

  const isRoundOver = phase === 'answer' || (roundSolved && phase !== 'finished');
  useEffect(() => {
    if (!isRoundOver) return;
    if (isGameOver(game.getState())) latest.current.onPlayed?.(game.result());
    else latest.current.onProgress?.(game.snapshot());
  }, [isRoundOver, roundIndex, run]);
  useEffect(() => {
    if (phase === 'playing' && hasBegun(game)) latest.current.onProgress?.(game.snapshot());
    if (phase !== 'finished') return;
    if (state.timeUp) void companion.tell({ text: K.timeUp, expression: 'waving' });
    latest.current.onFinish(game.result());
  }, [phase, roundIndex, run]);

  // Nobody has to be stuck: after a while without an answer, help is offered, once per round.
  const canHelp = game.helps !== 'none' && phase === 'playing' && !roundSolved;
  useEffect(() => setOffersHelp(false), [roundIndex, run, hint]);
  useEffect(() => {
    if (!canHelp || paused || relaxed || quiet || hint > 0) return;
    const startedAt = performance.now();
    const look = () => {
      const now = performance.now();
      const rest = Math.min(startedAt + BUSY_MS / settings.speed, Math.max(startedAt, touchedAt.current) + QUIET_MS / settings.speed) - now;
      if (rest > 0) return void (timer = setTimeout(look, rest));
      setOffersHelp(true);
      void companion.tell({ text: K.needHelp, expression: 'hint' });
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    look();
    return () => clearTimeout(timer);
  }, [canHelp, paused, relaxed, quiet, hint, roundIndex, run, state.questions, state.mistakes, companion, settings.speed]);
  const help = () => {
    const before = companion.wishes();
    const got = game.help();
    if (got !== 'hint') return;
    audio.sfx('hint');
    companion.react('hint', 2600);
    // A game that gives its tip in words must not wait until the friend has finished.
    setTimeout(() => {
      const { hint: hints, phase: now, roundIndex: round } = game.getState();
      if (companion.wishes() === before && now === 'playing' && round === roundIndex && hints > 0) void companion.tell({ text: game.asks ? K.hint : K.tip, expression: 'hint', holdMs: 2600 });
    }, HINT_MS);
  };

  // Before the first answer there is nothing that could wait.
  const willWait = hasBegun(game);
  useEffect(() => {
    if (!menu) return;
    void audio.say(willWait ? `${spoken(K.leaveTitle)} ${spoken(K.leaveText)}` : spoken(K.leaveTitle), lang);
    return () => audio.stopVoice();
  }, [menu]);

  const finished = phase === 'finished';
  const isOver = finished && outro != null;
  /** Whoever only had a look leaves without a question. Even the first card or the first command would be a pity. */
  const [hasTouched, setTouched] = useState(false);
  useEffect(() => setTouched(false), [run]);
  const isBegun = !finished && (hasTouched || willWait);
  /** Whoever is quicker than the cheering for the last round gets the end of the game, and not a question. It can also be over by the time the question is answered. */
  const unlessOver = (action: () => void) => () => (isGameOver(game.getState()) ? game.next() : action());
  const style = { '--zp-rounds': state.roundCount } as CSSProperties;
  return (
    // The preview is a part of a page that has a main part of its own.
    <div role={quiet ? 'group' : 'main'} ref={root} className="zp" lang={lang} dir={dir} onPointerDownCapture={touch} onKeyDownCapture={touch} data-tall={tall || undefined} data-dark={scene.dark || undefined} data-over={isOver || undefined} data-relaxed={relaxed || undefined} data-words={words} style={style}>
      <SceneBackdrop resource={scene.background} className="zp-scene">
        {controls ? (
          controls(game)
        ) : (
          <div className="zp-bar" data-levels={(levels && !finished) || undefined}>
            <div className="zp-tools">
              {!quiet && <RoundButton icon="back" label={t(finished ? K.back : K.leave)} color="white" sound={isBegun ? 'open' : 'tap'} onClick={unlessOver(() => (isBegun ? setMenu(true) : onExit(null)))} />}
              {levels && !finished && <LevelButton level={game.difficulty} onOpen={unlessOver(() => setLevelsOpen(true))} />}
            </div>
            {!finished && (
              <>
                <RingProgress className="zp-rounds" count={state.roundCount} value={roundIndex + (phase === 'playing' ? 0 : 1)} />
                <div className="zp-tools">
                  <TimeLeft game={game} />
                  {game.helps !== 'none' && (
                    <RoundButton
                      icon="hint"
                      label={t(K.help)}
                      color="yellow"
                      sound={null}
                      className="zp-help"
                      data-offer={offersHelp || undefined}
                      disabled={!canHelp || paused}
                      onClick={help}
                    />
                  )}
                </div>
              </>
            )}
          </div>
        )}

        <EffectsContext value={effects}>
          {isOver ? (
            <section className="zp-outro">
              <HostContext value={scene.characterId}>
                <KeptContext value={kept}>{outro}</KeptContext>
              </HostContext>
            </section>
          ) : (
            <>
              <aside className="zp-guide">
                <SpeechBubble className="zp-bubble" tail={tall ? 'start' : 'bottom'} live wordy={words !== 'few'} speaking={talking} onListen={instruct}>
                  {t(line ?? instruction)}
                </SpeechBubble>
                {/* Touching the friend is what children try first. Everybody else has the button in the bubble. */}
                <div className="zp-friend" onClick={instruct}>
                  <CharacterView id={scene.characterId} expression={expression} talking={talking} look={look} />
                </div>
                {phase === 'answer' && !relaxed && (
                  <ToyButton className="zp-next" color="leaf" size="lg" iconEnd="forward" autoFocus onClick={() => game.next()}>
                    {t(K.next)}
                  </ToyButton>
                )}
              </aside>
              <section
                className="zp-stage"
                aria-label={t(activity.title)}
                onPointerDownCapture={() => setTouched(true)}
                onClickCapture={() => setTouched(true)}
                onKeyDownCapture={({ key }) => key !== 'Tab' && setTouched(true)}
              >
                <Suspense fallback={<Spinner className="zp-wait" />}>
                  <GameStage
                    game={game}
                    activity={activity}
                    library={library}
                    audio={audio}
                    companion={companion}
                    effects={effects}
                    settings={settings}
                    theme={scene.theme}
                    friend={scene.friendId}
                    onKeep={(picture) => void onKeep?.(picture).then((isKept) => isKept && setKept((before) => (before.some((one) => isSame(one, picture)) ? before : [...before, picture])))}
                    onAnswer={(outcome) => {
                      onAnswer?.(outcome);
                      const { roundMistakes, mistakes } = game.getState();
                      // Not after every single mistake: a voice that comments on everything is discouraging.
                      if (outcome === 'retry' && roundMistakes % 2 === 0) {
                        void companion.tell({ text: choose(activity.feedback.retry, TRY_AGAIN, mistakes >> 1), expression: 'encouraging' });
                      }
                    }}
                  />
                </Suspense>
              </section>
            </>
          )}
        </EffectsContext>
        <EffectsLayer ref={layer} />
      </SceneBackdrop>

      {levels && (
        <LevelDialog
          open={levelsOpen}
          onClose={() => setLevelsOpen(false)}
          level={game.difficulty}
          character={<CharacterView id={scene.characterId} expression="thinking" />}
          {...levels}
        />
      )}
      <KidDialog
        open={menu}
        onClose={() => setMenu(false)}
        title={t(K.leaveTitle)}
        character={<CharacterView id={scene.characterId} expression="waving" />}
        actions={
          <>
            <ToyButton
              color="white"
              icon="back"
              onClick={() => {
                setMenu(false);
                unlessOver(() => onExit(willWait ? game.snapshot() : null))();
              }}
            >
              {t(K.stop)}
            </ToyButton>
            <ToyButton color="leaf" icon="play" data-autofocus onClick={() => setMenu(false)}>
              {t(K.keepPlaying)}
            </ToyButton>
          </>
        }
      >
        {willWait && <p>{t(K.leaveText)}</p>}
        <div className="zp-menu">
          <RoundButton
            icon="restart"
            label={t(K.restart)}
            color="turquoise"
            onClick={() => {
              setMenu(false);
              onProgress?.(null);
              game.restart();
            }}
          />
          {/* Not yellow: a yellow one reads something aloud everywhere else. */}
          <RoundButton icon={muted ? 'sound-off' : 'sound'} label={t(muted ? K.soundOn : K.soundOff)} color="white" onClick={() => onMuted(!muted)} />
        </div>
      </KidDialog>
    </div>
  );
}

/** The same engine, but nothing can be heard of it as long as nobody plays. */
const sleepy = (audio: AudioEngine, isAwake: () => boolean): AudioEngine =>
  new Proxy(audio, {
    get(target, key) {
      if (key === 'say') return (...line: Parameters<AudioEngine['say']>) => (isAwake() ? target.say(...line) : Promise.resolve('none'));
      if (key === 'playUrl') return (...sound: Parameters<AudioEngine['playUrl']>) => (isAwake() ? target.playUrl(...sound) : Promise.resolve(false));
      if (key === 'sfx') return (...sound: Parameters<AudioEngine['sfx']>) => void (isAwake() && target.sfx(...sound));
      if (key === 'note') return (...sound: Parameters<AudioEngine['note']>) => void (isAwake() && target.note(...sound));
      const value = Reflect.get(target, key, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });

/** The very same picture is in the album only once, so the end of the game shows it once as well. */
const isSame = (a: KeptPicture, b: KeptPicture) => a.bytes.length === b.bytes.length && a.bytes.every((byte, index) => byte === b.bytes[index]);

/** Is there anything worth keeping? */
function hasBegun(game: Game): boolean {
  const { phase, roundIndex, questions } = game.getState();
  return phase !== 'finished' && (roundIndex > 0 || questions > 0);
}

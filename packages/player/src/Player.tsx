import { Suspense, useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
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
import { useAudio } from '@zero1/audio';
import { ANSWER_TIME, CharacterView, LibraryProvider, SceneBackdrop } from '@zero1/engine-sdk';
import { LocaleProvider, useLocale } from '@zero1/i18n';
import { Plate, RingProgress, RoundButton, SpeechBubble, Spinner, ToyButton } from '@zero1/ui';
import { useStore } from 'zustand';
import { createCompanion, type Line } from './companion.ts';
import { HostContext, KeptContext } from './Completion.tsx';
import { EffectsContext, EffectsLayer, useEffects } from './effects/Effects.tsx';
import { openGame } from './game.ts';
import { GameStage, type PlayerSettings } from './GameStage.tsx';
import { langFor, sceneFor } from './scene.ts';
import { isGameOver, type Game } from './session.ts';
import { LevelButton, LevelDialog, type LevelChoices } from './Levels.tsx';
import { PauseMenu } from './PauseMenu.tsx';
import { createAlarm, sleepy } from './quiet.ts';
import { K, praiseFor, TRY_AGAIN } from './texts.ts';
import { TimeLeft } from './TimeLeft.tsx';
import { useGaze } from './useGaze.ts';
import { useInstruction } from './useInstruction.ts';
import { useIsTall } from './useIsTall.ts';
import { useKept } from './useKept.ts';
import './player.css';

/** Help is offered after this long without a touch. Whoever keeps trying is left alone for longer. */
const QUIET_MS = 22_000;
const BUSY_MS = 66_000;
/** Then the offer comes as soon as nobody has said anything for so long. */
const PAUSE_MS = 3000;
const OFFER: Line = { text: K.needHelp, expression: 'hint' };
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
   * of the game shows it then. Making a file of it takes a moment, and can fail. Left out where there
   * is no album.
   */
  onKeep?(picture: Promise<KeptPicture>): Promise<boolean>;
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

function Table(props: TableProps & { game: Game; alarm: ReturnType<typeof createAlarm> }) {
  const { activity, library, companion: friend, settings, muted, onMuted, onProgress, onPlayed, onFinish, onExit, outro, game, levels, relaxed = false, controls, quiet = false, alarm, onAnswer, onKeep } = props;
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
  /** Also wiping leaves away is doing something. Under a mouse that lies still, browsers tell of movements when a picture moves. */
  const wipe = ({ pointerType, movementX, movementY }: PointerEvent) => {
    if (pointerType !== 'mouse' || movementX !== 0 || movementY !== 0) touchedAt.current = performance.now();
  };
  const state = useStore(game);
  const { phase, roundIndex, run, hint, paused, roundSolved } = state;
  const scene = useMemo(() => sceneFor(activity, library, friend), [activity, library, friend]);
  const { instruction, own, now, whole, words, ask } = useInstruction(activity, game);
  const [companion] = useState(() => createCompanion({ audio, lang, spoken, urlOf: (file) => library.fileUrl(file) }));
  const { line, expression, talking } = useStore(companion);
  const { effects, layer } = useEffects(awake && !settings.reducedMotion, scene.colors);
  const [menu, setMenu] = useState(false);
  const [levelsOpen, setLevelsOpen] = useState(false);
  const [offersHelp, setOffersHelp] = useState(false);
  const [luck] = useState(() => Math.floor(Math.random() * 100));
  const { kept, keep } = useKept(onKeep);
  const root = useRef<HTMLDivElement>(null);
  const tall = useIsTall(root);
  const look = useGaze(root, !settings.reducedMotion && phase === 'playing');
  const latest = useRef({ onProgress, onPlayed, onFinish });
  latest.current = { onProgress, onPlayed, onFinish };

  // Whoever has left the game hears nothing more of it, whatever it was still about to say.
  const comeBack = useRef<() => void>(undefined);
  useEffect(() => {
    comeBack.current?.();
    return () => void (comeBack.current = companion.hold());
  }, [companion]);
  /** A menu or another window came in the middle of the task. */
  const isCut = useRef(false);
  /** Since when the child knows the whole task, and whether it has asked for it again. */
  const knownAt = useRef<number | null>(null);
  const isRepeated = useRef(false);
  /** Offers help in place of what the friend would say now. Null while it is too early for that. */
  const offer = useRef<(() => void) | null>(null);
  const instruct = async (lines: readonly Line[]) => {
    isCut.current = false;
    if (!(await companion.tell(...lines))) return;
    knownAt.current ??= performance.now();
    // Nobody hears the end of it while the page is hidden.
    isCut.current ||= document.hidden;
  };
  const begin = useEffectEvent(() => {
    isRepeated.current = false;
    knownAt.current = null;
    if (now.length > 0) void instruct(now);
  });
  /** Somebody wants to hear the task once more. Whoever does that all the time needs something else as well. */
  const repeat = () => {
    isRepeated.current = true;
    void instruct(offer.current ? [...whole, { ...OFFER, isLate: () => !offer.current }] : whole);
  };
  /** The friend is still saying what the task is. */
  const isTelling = useEffectEvent(() => {
    const { line } = companion.getState();
    return line !== null && whole.some(({ text }) => t(text) === t(line));
  });
  useEffect(() => {
    begin();
    return () => companion.quiet();
  }, [now, companion]);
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
  // And nobody talks but the menu. A task that was cut off is given again: whoever cannot read would never hear it.
  const isHeld = isAsked || paused;
  useEffect(() => {
    // Whoever has solved the round meanwhile knows what to do.
    if (!isHeld) return void (isCut.current && !game.getState().roundSolved && begin());
    // A hidden page is silent already.
    isCut.current ||= isTelling() && (companion.getState().talking || document.hidden);
    return companion.hold();
  }, [isHeld, companion]);
  useEffect(() => {
    const watch = () => {
      if (!document.hidden) return game.resume('hidden');
      game.pause('hidden');
      if (hasBegun(game) && !isGameOver(game.getState())) latest.current.onProgress?.(game.snapshot());
    };
    // Somebody may have locked the tablet while the game was still loading.
    if (document.hidden) watch();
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
    audio.sfx('round');
    effects.sparkle(root.current?.querySelector('.zp-stage') ?? null, 36);
    void companion
      .tell({ text: choose(activity.feedback.correct, praiseFor(game.asks, hints, roundMistakes), roundIndex), expression: 'celebrating', holdMs: 1500 })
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
    // A shot at the goal has no solution. Its round is over when a teacher allows only so many tries.
    void companion.tell(game.asks ? { text: K.shown, expression: 'explaining' } : { text: K.goOn, expression: 'encouraging' });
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

  // Nobody has to be stuck: after a while without a right answer, help is offered, and then not again until there is one.
  const canHelp = game.helps !== 'none' && phase === 'playing' && !roundSolved;
  useEffect(() => setOffersHelp(false), [roundIndex, run, hint, state.roundRight]);
  useEffect(() => {
    if (!canHelp || paused || relaxed || quiet || hint > 0) return;
    let startedAt = performance.now();
    let heardAt = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stop = () => {
      clearTimeout(timer);
      offer.current = null;
    };
    const offerNow = () => {
      stop();
      setOffersHelp(true);
      void companion.tell(OFFER);
    };
    const look = () => {
      const now = performance.now();
      const { line } = companion.getState();
      // Whoever still listens or reads is not stuck: a teacher can record a whole minute, and a quiz reads out all its answers.
      if (audio.speaking || companion.isPlaying() || line) heardAt = now;
      // The time begins when the task is known. But whoever wants to hear it again and again does need help.
      if (isTelling() && !isRepeated.current) startedAt = now;
      const from = Math.max(startedAt, knownAt.current ?? 0);
      const lateAt = from + BUSY_MS / settings.speed;
      const isLate = now >= lateAt;
      // It came after the task, because somebody wanted to hear that once more.
      if (isLate && line === OFFER.text) return stop();
      // Nobody is cut off in the middle of a sentence. Until there is a pause, only the light bulb says it.
      offer.current = isLate ? offerNow : null;
      if (isLate) setOffersHelp(true);
      const rest = (isLate ? heardAt + PAUSE_MS : Math.min(lateAt, Math.max(from, heardAt, touchedAt.current) + QUIET_MS / settings.speed)) - now;
      if (rest <= 0) return offerNow();
      timer = setTimeout(look, Math.min(rest, isLate ? 250 : 1000));
    };
    look();
    return stop;
    // A wrong answer is no reason to wait longer.
  }, [canHelp, paused, relaxed, quiet, hint, roundIndex, run, state.roundRight, audio, companion, settings.speed]);
  const help = () => {
    const before = companion.wishes();
    const got = game.help();
    if (got !== 'hint') return;
    audio.sfx('hint');
    companion.react('hint', 2600);
    // A game that gives its tip in words must not wait until the friend has finished.
    setTimeout(() => {
      const { hint: hints, phase: now, roundIndex: round } = game.getState();
      if (companion.wishes() === before && now === 'playing' && round === roundIndex && hints > 0) void companion.tell({ text: K.hint, expression: 'hint', holdMs: 2600 });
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
                <SpeechBubble className="zp-bubble" tail={tall ? 'start' : 'bottom'} live wordy={words !== 'few'} speaking={talking} onListen={repeat}>
                  {/* Who is writing the sentence in the editor wants to see it, until the preview is played. */}
                  {t(line ?? (awake && now.length > 0 ? instruction : (own ?? instruction)))}
                </SpeechBubble>
                {/* Touching the friend is what children try first. Everybody else has the button in the bubble. */}
                <div className="zp-friend" onClick={() => (offer.current ?? repeat)()}>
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
                onPointerMoveCapture={wipe}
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
                    onAsk={ask}
                    onKeep={keep}
                    onAnswer={(outcome, isQuiet) => {
                      onAnswer?.(outcome);
                      const { phase: now, roundMistakes, mistakes } = game.getState();
                      // After the last try that a teacher allows, the solution is shown.
                      if (outcome !== 'retry' || isQuiet || now !== 'playing') return;
                      if (offer.current) return offer.current();
                      // Not after every single mistake: a voice that comments on everything is discouraging. And an offer of help is heard to its end.
                      if (roundMistakes % 2 === 0 && companion.getState().line !== OFFER.text) void companion.tell({ text: choose(activity.feedback.retry, TRY_AGAIN, mistakes >> 1), expression: 'encouraging' });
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
      <PauseMenu
        open={menu}
        character={<CharacterView id={scene.characterId} expression="waving" />}
        willWait={willWait}
        muted={muted}
        onMuted={onMuted}
        onClose={() => setMenu(false)}
        onLeave={unlessOver(() => {
          // The game can still be seen for a moment, but it has nothing more to say.
          isCut.current = false;
          onExit(willWait ? game.snapshot() : null);
        })}
        onRestart={() => {
          onProgress?.(null);
          game.restart();
        }}
      />
    </div>
  );
}

/** Is there anything worth keeping? */
function hasBegun(game: Game): boolean {
  const { phase, roundIndex, questions } = game.getState();
  return phase !== 'finished' && (roundIndex > 0 || questions > 0);
}

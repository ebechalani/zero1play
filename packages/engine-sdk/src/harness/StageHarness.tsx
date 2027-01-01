import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  createRng, LANG_INFO, LANGS, pickText, zActivity,
  type Difficulty, type EngineLogic, type Expression, type Lang, type Library, type Numerals, type PlanContext, type Resource,
} from '@zero1/core';
import { AudioProvider, useAudio } from '@zero1/audio';
import { Icon, type IconName } from '@zero1/art';
import { LocaleProvider, useLocale } from '@zero1/i18n';
import { RingProgress, RoundButton, SoundFeedbackProvider, SpeechBubble, ToyButton } from '@zero1/ui';
import { CharacterView } from '../library/CharacterView.tsx';
import { LibraryProvider, useLibrary } from '../library/context.tsx';
import { SceneBackdrop } from '../library/SceneBackdrop.tsx';
import { holdClock } from '../shared/clock.ts';
import { useReducedMotion } from '../shared/motion.ts';
import { useStageSize } from '../shared/useStageSize.ts';
import type { EngineView, StageApi, StageEnv } from '../types.ts';
import { WorksheetProvider } from '../worksheet/context.tsx';
import { resourceFor } from './demoContent.ts';
import { createDemoLibrary } from './demoLibrary.ts';
import { sparkle } from './sparkle.ts';
import { H } from './strings.ts';
import './harness.css';

const DIFFICULTIES: Difficulty[] = [1, 2, 3];
const RULES = zActivity.shape.rules.parse(undefined);
/** The next round starts this long after one was solved. */
const CELEBRATION = 1700;
/** As in the player: whoever asks for help again after this many hints sees the answer. */
const HINTS_BEFORE_ANSWER = 2;

export interface StageHarnessProps<Config = any, Round = any> {
  view: Pick<EngineView<Config, Round>, 'Stage'> & Partial<EngineView<Config, Round>>;
  logic: Pick<EngineLogic<Config, Round>, 'schema' | 'plan'> & Partial<EngineLogic<Config, Round>>;
  /** The schema completes it, so a demo only names what matters. */
  config: unknown;
  /** Ids of demo pictures, complete resources, or a whole library. */
  resources?: readonly (string | Resource)[] | Library;
  lang?: Lang;
  difficulty?: Difficulty;
  /** The same number always gives the same rounds. */
  seed?: number;
  /** Id of the scene behind the game. */
  background?: string;
  children?: never;
}

/** What the bar below the game can change. */
interface Bench {
  difficulty: Difficulty;
  numerals: Numerals;
  tapMode: boolean;
  showWords: boolean;
  paused: boolean;
  page: 'stage' | 'worksheet' | 'answers';
}

const query = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);

/**
 * Plays an engine before the real player exists, as it will look inside of it. The
 * address can start it in any situation, which is handy for screenshots and tests:
 * `level=1..3 round=0.. hint=1 reveal=1 paused=1 tap=1 words=1 numerals=arabic scale=1.4
 * speed=0.5 seed=7 scene=bg-space page=worksheet|answers`, `marks=0` shows Arabic without
 * vowel marks, and `bare=1` leaves out the bar.
 */
export function StageHarness({ lang: first = (document.documentElement.lang || 'en') as Lang, resources, ...props }: StageHarnessProps) {
  const [lang, setLang] = useState(first);
  const [library] = useState<Library>(() => (resources && 'catalog' in resources ? resources : createDemoLibrary(resources)));
  const [bench, setBench] = useState<Bench>(() => ({
    difficulty: (Number(query.get('level')) || props.difficulty || 1) as Difficulty,
    numerals: query.get('numerals') === 'arabic' ? 'arabic' : 'western',
    tapMode: query.has('tap'),
    showWords: query.has('words'),
    paused: query.has('paused'),
    page: (query.get('page') ?? 'stage') as Bench['page'],
  }));
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = LANG_INFO[lang].dir;
  }, [lang]);
  return (
    <LocaleProvider lang={lang} numerals={bench.numerals} tashkeel={query.get('marks') !== '0'}>
      <LibraryProvider library={library}>
        <AudioProvider>
          <Sounds>
            {/* A round is planned for one language and one level. Another one starts afresh. */}
            <Game key={`${lang}${bench.difficulty}`} {...props} bench={bench} change={(patch) => setBench({ ...bench, ...patch })} onLang={setLang} />
          </Sounds>
        </AudioProvider>
      </LibraryProvider>
    </LocaleProvider>
  );
}

function Sounds({ children }: { children: ReactNode }) {
  const audio = useAudio();
  return <SoundFeedbackProvider play={audio.sfx}>{children}</SoundFeedbackProvider>;
}

type GameProps = Omit<StageHarnessProps, 'lang' | 'resources' | 'difficulty'> & { bench: Bench; change(patch: Partial<Bench>): void; onLang(lang: Lang): void };

function Game({ view, logic, config: raw, seed = Number(query.get('seed')) || 1, background = 'bg-beach', bench, change, onLang }: GameProps) {
  const { lang, dir, numerals, spoken, t } = useLocale();
  const library = useLibrary();
  const audio = useAudio();
  const reducedMotion = useReducedMotion();
  const frame = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(frame);
  const isTall = height > width * 1.05;

  const { difficulty } = bench;
  const { config, rounds, issues } = useMemo(() => {
    const config = logic.schema.parse(raw);
    const context: PlanContext = { lang, numerals, difficulty, rules: RULES, rng: createRng(seed), catalog: library.catalog, resource: (id) => library.resource(id) };
    return { config, rounds: logic.plan(config, context), issues: logic.validate?.(config, context) ?? [] };
  }, [logic, raw, lang, numerals, difficulty, seed, library]);

  const [index, setIndex] = useState(() => Math.min(Number(query.get('round')) || 0, Math.max(0, rounds.length - 1)));
  const [run, setRun] = useState(0);
  const [hint, setHint] = useState(Number(query.get('hint')) || 0);
  const [reveal, setReveal] = useState(query.has('reveal'));
  const [solved, setSolved] = useState(false);
  const [expression, setExpression] = useState<Expression>('idle');
  const [talking, setTalking] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  /** A second question of this round. */
  const [question, setQuestion] = useState('');
  const [log, setLog] = useState<string[]>(() => issues.map(({ level, message }) => `${level}: ${pickText(message, 'en')}`));

  const goTo = (next: number) => {
    setIndex(next % Math.max(1, rounds.length));
    setRun(run + 1);
    setHint(0);
    setReveal(false);
    setSolved(false);
    setQuestion('');
  };
  const next = useEffectEvent(() => goTo(index + 1));
  useEffect(() => {
    if (!solved) return;
    const timer = setTimeout(next, CELEBRATION);
    return () => clearTimeout(timer);
  }, [solved]);
  const feeling = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(feeling.current), []);
  useEffect(() => (bench.paused ? holdClock() : undefined), [bench.paused]);
  const isPlaying = !bench.paused && !solved && !reveal;
  /** Read by the api, which stays the same object for as long as the game runs. */
  const counts = useRef(isPlaying);
  useLayoutEffect(() => {
    counts.current = isPlaying;
  });

  const api = useMemo<StageApi>(() => {
    const log = (line: string) => setLog((before) => [...before.slice(-199), line]);
    const react = (to: Expression, ms = 1500) => {
      clearTimeout(feeling.current);
      setExpression(to);
      feeling.current = setTimeout(() => setExpression('idle'), ms);
    };
    const speak = async (words: string) => {
      setTalking(true);
      const by = await audio.say(words, lang);
      setTalking(false);
      return by;
    };
    return {
      attempt({ question, correct, resourceId, quiet }) {
        const report = `attempt ${question}: ${correct ? 'correct' : 'retry'}${resourceId ? ` (${resourceId})` : ''}`;
        // Like the player, which does not believe answers while it is paused or shows the solution.
        if (!counts.current) return log(`ignored: ${report}`);
        log(report);
        if (quiet) return;
        audio.sfx(correct ? 'correct' : 'retry');
        react(correct ? 'happy' : 'encouraging');
      },
      markSolved: () => log('solved'),
      complete() {
        if (!counts.current) return log('ignored: complete');
        log('complete');
        audio.sfx('round');
        react('celebrating', CELEBRATION);
        setSolved(true);
      },
      say(text) {
        log(`say "${typeof text === 'string' ? text : pickText(text, lang)}"`);
        return speak(typeof text === 'string' ? text : spoken(text));
      },
      ask(text) {
        log(`ask "${pickText(text, lang)}"`);
        setQuestion(pickText(text, lang));
        void speak(spoken(text));
      },
      sayResource(resource) {
        log(`sayResource ${resource.id}`);
        return speak(spoken(resource.name));
      },
      async playSound({ id, sounds }) {
        log(`playSound ${id}: ${sounds.length > 0}`);
        if (sounds.length === 0) return false;
        return audio.playUrl(await library.fileUrl(sounds[0]), { interrupt: false });
      },
      sfx(name) {
        log(`sfx ${name}`);
        audio.sfx(name);
      },
      note(pitch, options) {
        log(`note ${pitch} ${options?.instrument ?? 'keys'}`);
        audio.note(pitch, options);
      },
      sparkle: (target) => target && frame.current && !reducedMotion && sparkle(frame.current, target),
      mascot: react,
      announce(text) {
        log(`announce "${text}"`);
        setAnnouncement((before) => (before === text ? `${text}\u00a0` : text));
      },
      keep: async (made) => {
        const { mime, width, height, bytes } = await made;
        log(`keep ${mime}, ${width} x ${height}, ${Math.ceil(bytes.length / 1000)} KB`);
      },
    };
  }, [audio, lang, spoken, library, reducedMotion]);

  const env = useMemo<StageEnv>(
    () => ({
      lang, dir, numerals, difficulty, reducedMotion, hint, reveal,
      catalog: library.catalog,
      resource: (id) => library.resource(id),
      theme: null,
      friend: 'one',
      scale: Number(query.get('scale')) || 1,
      speed: Number(query.get('speed')) || 1,
      tapMode: bench.tapMode,
      showWords: bench.showWords,
      paused: !isPlaying,
      held: bench.paused,
    }),
    [lang, dir, numerals, difficulty, reducedMotion, hint, reveal, library, bench, isPlaying],
  );
  const helps = logic.help?.(config) ?? 'answer';
  const help = () => {
    if (helps === 'answer' && hint >= HINTS_BEFORE_ANSWER) return setReveal(true);
    setHint(hint + 1);
    api.sfx('hint');
    api.mascot('hint', 2600);
  };

  const { Stage, Worksheet } = view;
  const scene = query.get('scene') ?? background;
  const instruction = logic.instructions ? t(logic.instructions(config, difficulty, bench.page === 'stage' ? rounds[index] : undefined)) : '';
  const isPaper = bench.page !== 'stage' && Worksheet !== undefined;
  return (
    <div className="z1-harness">
      {isPaper ? (
        <main className="z1-harness-paper">
          <WorksheetProvider title={logic.name ? t(logic.name) : ''} instruction={instruction} answers={bench.page === 'answers'}>
            <Worksheet config={config} rounds={rounds} env={env} answers={bench.page === 'answers'} />
          </WorksheetProvider>
        </main>
      ) : (
        <main className="z1-harness-window">
          {/* A demo that names its pictures does not have to name the scene as well. */}
          <SceneBackdrop resource={library.resource(scene) ?? resourceFor(scene)} className="z1-harness-frame">
            <div className="z1-harness-screen" ref={frame} data-tall={isTall || undefined} style={{ '--rounds': rounds.length } as CSSProperties}>
              <div className="z1-harness-top">
                <span />
                <RingProgress count={Math.max(1, rounds.length)} value={index + (solved || reveal ? 1 : 0)} className="z1-harness-rounds" />
                {helps === 'none' ? <span /> : <RoundButton icon="hint" label={t(H.hint)} color="yellow" sound={null} disabled={!isPlaying} onClick={help} />}
              </div>
              <div className="z1-harness-guide">
                <SpeechBubble tail={isTall ? 'start' : 'bottom'} wordy={instruction.replace(/\p{M}/gu, '').length > 36} speaking={talking} onListen={() => void api.say(question || instruction)}>
                  {question || instruction}
                </SpeechBubble>
                <CharacterView id="zero" expression={expression} talking={talking} className="z1-harness-friend" />
                {reveal && (
                  <ToyButton className="z1-harness-next" color="leaf" size="lg" iconEnd="forward" onClick={() => goTo(index + 1)}>
                    {t(H.next)}
                  </ToyButton>
                )}
              </div>
              <div className="z1-harness-stage">
                <div key={run} className="z1-harness-round">
                  {rounds.length === 0 ? t(H.empty) : <Stage config={config} round={rounds[index]} roundIndex={index} roundCount={rounds.length} env={env} api={api} />}
                </div>
              </div>
            </div>
          </SceneBackdrop>
          <p className="sr-only" aria-live="assertive">{announcement}</p>
        </main>
      )}
      {!query.has('bare') && (
        <footer className="z1-harness-bar" aria-label={t(H.controls)}>
          {helps !== 'none' && <Tool icon="hint" label={t(H.hint)} badge={hint} onPress={help} />}
          {/* Also where the light bulb shows no solution: a round ends like this when a teacher allows only so many tries. */}
          {helps !== 'none' && <Tool icon="eye" label={t(H.reveal)} on={reveal} onPress={() => setReveal(!reveal)} />}
          <Tool icon="next" label={t(H.next)} onPress={() => goTo(index + 1)} />
          <Tool icon="restart" label={t(H.restart)} onPress={() => goTo(0)} />
          <i />
          {DIFFICULTIES.map((n) => (
            <Tool key={n} text={String(n)} label={t(H.level, { n })} on={n === difficulty} onPress={() => change({ difficulty: n })} />
          ))}
          <i />
          {LANGS.map((id) => (
            <Tool key={id} text={id.toUpperCase()} label={LANG_INFO[id].nativeName} on={id === lang} onPress={() => onLang(id)} />
          ))}
          <i />
          <Tool icon="tap" label={t(H.tapMode)} on={bench.tapMode} onPress={() => change({ tapMode: !bench.tapMode })} />
          <Tool icon="text-size" label={t(H.words)} on={bench.showWords} onPress={() => change({ showWords: !bench.showWords })} />
          <Tool text="٣" label={t(H.numerals)} on={bench.numerals === 'arabic'} onPress={() => change({ numerals: bench.numerals === 'arabic' ? 'western' : 'arabic' })} />
          <Tool icon="pause" label={t(H.pause)} on={bench.paused} onPress={() => change({ paused: !bench.paused })} />
          {Worksheet && (
            <>
              <i />
              <Tool icon="worksheet" label={t(H.worksheet)} on={bench.page === 'worksheet'} onPress={() => change({ page: bench.page === 'worksheet' ? 'stage' : 'worksheet' })} />
              <Tool icon="check" label={t(H.answers)} on={bench.page === 'answers'} onPress={() => change({ page: bench.page === 'answers' ? 'stage' : 'answers' })} />
            </>
          )}
          <Log lines={log} label={t(H.log)} />
        </footer>
      )}
    </div>
  );
}

interface ToolProps {
  label: string;
  icon?: IconName;
  text?: string;
  /** Makes it a switch. */
  on?: boolean;
  badge?: number;
  onPress(): void;
}

const Tool = ({ label, icon, text, on, badge, onPress }: ToolProps) => (
  <button type="button" className="z1-harness-tool" aria-label={label} title={label} aria-pressed={on} onClick={onPress}>
    {icon ? <Icon name={icon} /> : text}
    {badge ? <b>{badge}</b> : null}
  </button>
);

/** What the game reported, the newest entry last. */
function Log({ lines, label }: { lines: string[]; label: string }) {
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    list.current?.lastElementChild?.scrollIntoView({ block: 'nearest' });
  }, [lines]);
  return (
    <details className="z1-harness-log" dir="ltr">
      <summary aria-label={label}>{lines.at(-1) ?? '…'}</summary>
      <ol ref={list}>
        {lines.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ol>
    </details>
  );
}

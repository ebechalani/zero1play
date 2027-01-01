import { useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Caption, heard, Keyboard, PadStage, Picture, useEnding, useKeys, useLater, usePress, useShownSteps, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { TypingConfig, WordRound } from './logic.ts';
import { nameOfSign } from './names.ts';
import { wordPlan } from './room.ts';
import { formsOf, isWritten, placeAfter, startOf, type } from './spell.ts';
import { S } from './strings.ts';
import { LANDING } from './toys.tsx';
import { useIsNarrow } from './useIsNarrow.ts';
import { useTwice } from './useTwice.ts';
import { fewKeys, lettersIn } from './words.ts';

/** Every word may have one slip. */
const SLIPS = 1;
/** After so many wrong keys for one letter its key glows. */
const PATIENCE = 2;
/** Milliseconds for one letter of the solution, if the word is short. */
const SHOW = 700;
/** Milliseconds that a word can be seen before it hides. */
const lookTime = (letters: number) => 1500 + letters * 350;

/** A picture and its name, which is typed letter by letter. */
export function Words({ config, round, env, api }: StageProps<TypingConfig, WordRound>) {
  const { t, n, lang, dir } = useLocale();
  const { word, sight } = round;
  const resource = env.resource(round.resourceId);
  const signs = useMemo(() => [...word], [word]);
  const forms = useMemo(() => formsOf(signs), [signs]);
  const [progress, setProgress] = useState(() => startOf(signs));
  const [misses, setMisses] = useState(0);
  /** Goes up with every key that does not fit, to shake the place of the letter. */
  const [shake, setShake] = useState(0);
  const slips = useRef(0);
  const { remember, isTwice } = useTwice(progress.at);
  const [isHeard, setHeard] = useState(false);
  const isDone = isWritten(signs, progress);
  const isPaused = env.paused || env.reveal || isDone;
  useEnding(isDone, isHeard, env, api);

  const speak = () => (resource ? api.sayResource(resource) : Promise.resolve('none' as const));
  const greet = useEffectEvent(() => void speak());
  useEffect(() => greet(), []);
  const { wait } = useLater(env.held);

  /* A hint is about one letter: its name and its shape, and the second time its key. The rest stays a game. */
  const [helped, setHelped] = useState({ at: -1, hasKey: false });
  const now = useRef(progress);
  now.current = progress;
  const help = useEffectEvent(async () => {
    const { at } = progress;
    setHelped({ at, hasKey: env.hint > 1 });
    await speak();
    // A menu in between may have cut the word off. The letter is what helps, so it waits until the menu is closed.
    await wait(0);
    if (now.current.at === at && !wasPaused.current) void api.say(nameOfSign(signs[at], lang));
  });
  const wasPaused = useRef(env.paused);
  wasPaused.current = env.paused;
  useEffect(() => {
    if (env.hint > 0) void help();
  }, [env.hint]);

  /* The solution goes on where the child has stopped, letter by letter. The last quarter of the time is for the whole word. */
  const missing = lettersIn(signs.slice(progress.at).join(''));
  const shownSteps = useShownSteps(missing + Math.ceil(missing / 3), SHOW, env);
  const shownAt = env.reveal ? placeAfter(signs, progress.at, Math.min(shownSteps, missing)) : progress.at;
  const onShown = useEffectEvent((steps: number) => {
    if (steps <= missing) api.sfx('pick');
  });
  useEffect(() => {
    if (shownSteps > 0) onShown(shownSteps);
  }, [shownSteps]);
  // A slow computer leaves out steps, so it must not depend on a certain one.
  const isAllShown = env.reveal && shownSteps > missing;
  const sayShown = useEffectEvent(() => void speak());
  useEffect(() => {
    if (isAllShown) sayShown();
  }, [isAllShown]);

  /* The word shows itself for a moment, and again with every hint. */
  const [hiddenAt, setHiddenAt] = useState(-1);
  const isHiding = sight === 'moment' && hiddenAt >= env.hint;
  useEffect(() => {
    if (sight !== 'moment' || isHiding || env.paused) return;
    const timer = setTimeout(() => setHiddenAt(env.hint), lookTime(lettersIn(word)) / env.speed);
    return () => clearTimeout(timer);
  }, [sight, isHiding, env.paused, env.hint, env.speed, word]);
  const isWordShown = isAllShown || isDone || sight === 'word' || !isHiding;

  const press = (key: string): void | false => {
    if (isPaused) return;
    const next = type(signs, progress, key, { loose: !config.accents });
    if (!next) {
      if (isTwice(key)) return;
      setMisses(misses + 1);
      setShake(shake + 1);
      if (slips.current++ === SLIPS) api.attempt({ question: 'word', correct: false, resourceId: round.resourceId });
      else api.sfx('retry');
      return false;
    }
    if (next === progress) return;
    remember(key);
    setProgress(next);
    setMisses(0);
    if (!isWritten(signs, next)) return api.sfx('pick');
    api.attempt({ question: 'word', correct: true, resourceId: round.resourceId });
    api.sparkle(stage.current?.querySelector('.ty-word') ?? null);
    // First the sound, then the voice.
    void heard(wait(LANDING / env.speed).then(speak), env.speed).then(() => setHeard(true));
  };
  useKeys({ lang, paused: isPaused, onSign: (sign) => (/\d/.test(sign) ? undefined : press(sign)) });

  const wanted = signs[shownAt] as string | undefined;
  const isGlowing = wanted !== undefined && (env.reveal || (!isPaused && (round.glow || (helped.hasKey && helped.at === progress.at) || misses >= PATIENCE)));
  // Without a key for œ, its first letter glows.
  const glow = (env.reveal ? undefined : progress.extra) ?? wanted;
  const isNarrow = useIsNarrow();
  const shown = isNarrow && env.difficulty === 1 ? fewKeys(signs, lang) : undefined;

  const stage = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(stage);
  // Where the letters stand in their boxes already, the word beside them would say the same twice.
  const hasModel = sight !== 'letters';
  const { layout, picture, slot } = wordPlan({ width, height }, signs.length, hasModel, env.scale);
  const touch = usePress(() => void speak());

  return (
    <PadStage
      kind="keyboard"
      pad={<Keyboard layout={config.layout} accents={lang === 'ar' || config.accents || /[^a-z ’'-]/.test(word)} shown={shown} paused={isPaused} glow={isGlowing ? glow : undefined} onKey={press} />}
    >
      <div ref={stage} className="ty-words" data-layout={layout} data-done={isDone || undefined} style={{ '--slot': `${slot}px`, '--picture': `${picture}px` } as CSSProperties}>
        <button type="button" className="ty-picture" onMouseDown={(event) => event.preventDefault()} {...touch}>
          <Picture resource={resource} />
        </button>
        {hasModel && (
          <span className="ty-model" data-shown={isWordShown || undefined} aria-hidden={!isWordShown}>
            <Caption size="lg">{word}</Caption>
          </span>
        )}
        <span className="ty-word" dir={dir} role="img" aria-label={t(S.progress, { done: n(lettersIn(signs.slice(0, progress.at).join(''))), count: n(lettersIn(word)) })}>
          {signs.map((sign, i) => {
            const isThere = i < shownAt;
            const isNext = i === shownAt && !isDone;
            if (/[ ’'-]/.test(sign)) return <b key={i} className="ty-given" data-space={sign === ' ' || undefined}>{sign}</b>;
            return (
              <span key={i} className="ty-slot" data-there={isThere || undefined} data-next={isNext || undefined}>
                <b key={isNext ? shake : 'still'} data-shake={(isNext && shake > 0) || undefined}>
                  {isThere || sight === 'letters' || (isNext && i === helped.at) ? forms[i] : null}
                </b>
              </span>
            );
          })}
        </span>
      </div>
    </PadStage>
  );
}

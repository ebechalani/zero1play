import { useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Caption, heard, Keyboard, PadStage, Picture, useEnding, useKeys, usePress, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { clamp } from '../kit/pictures.ts';
import type { TypingConfig, WordRound } from './logic.ts';
import { formsOf, isWritten, startOf, type } from './spell.ts';
import { S } from './strings.ts';
import { lettersIn } from './words.ts';

/** Every word may have one slip. */
const SLIPS = 1;
/** After so many wrong keys for one letter its key glows. */
const PATIENCE = 2;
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
  const [isHeard, setHeard] = useState(false);
  const isDone = isWritten(signs, progress);
  const isPaused = env.paused || env.reveal || isDone;
  useEnding(isDone, isHeard, env, api);

  const speak = () => (resource ? api.sayResource(resource) : Promise.resolve('none' as const));
  const greet = useEffectEvent(() => void speak());
  useEffect(() => greet(), []);
  useEffect(() => {
    if (env.reveal || env.hint > 0) greet();
  }, [env.reveal, env.hint]);

  /* The word shows itself for a moment, and again with every hint. */
  const [hiddenAt, setHiddenAt] = useState(-1);
  const isHiding = sight === 'moment' && hiddenAt >= env.hint;
  useEffect(() => {
    if (sight !== 'moment' || isHiding || env.paused) return;
    const timer = setTimeout(() => setHiddenAt(env.hint), lookTime(lettersIn(word)) / env.speed);
    return () => clearTimeout(timer);
  }, [sight, isHiding, env.paused, env.hint, env.speed, word]);
  const isWordShown = env.reveal || isDone || (sight === 'letters' ? env.hint > 0 : sight === 'word' || !isHiding);

  const press = (key: string): void | false => {
    if (isPaused) return;
    const next = type(signs, progress, key, { loose: !config.accents });
    if (!next) {
      setMisses(misses + 1);
      setShake(shake + 1);
      if (slips.current++ === SLIPS) api.attempt({ question: 'word', correct: false, resourceId: round.resourceId });
      else api.sfx('retry');
      return false;
    }
    if (next === progress) return;
    setProgress(next);
    setMisses(0);
    if (!isWritten(signs, next)) return api.sfx('pick');
    api.attempt({ question: 'word', correct: true, resourceId: round.resourceId });
    api.sparkle(stage.current?.querySelector('.ty-word') ?? null);
    void heard(speak(), env.speed).then(() => setHeard(true));
  };
  useKeys({ lang, paused: isPaused, onSign: (sign) => (/\d/.test(sign) ? undefined : press(sign)) });

  const wanted = signs[progress.at] as string | undefined;
  const isGlowing = !isPaused && wanted !== undefined && (round.glow || env.hint > 1 || misses >= PATIENCE);
  // Without a key for œ, its first letter glows.
  const glow = progress.extra ?? wanted;

  const stage = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(stage);
  const isWide = width > height * 1.7;
  const half = isWide ? width * 0.58 : width;
  const slot = clamp(Math.min((half - 16) / (signs.length * 1.12), isWide ? height * 0.42 : height * 0.26), 20, 84 * Math.max(1, env.scale));
  const touch = usePress(() => void speak());

  return (
    <PadStage
      kind="keyboard"
      pad={<Keyboard layout={config.layout} accents={lang === 'ar' || config.accents || /[^a-z ’'-]/.test(word)} paused={isPaused} glow={isGlowing ? glow : undefined} onKey={press} />}
    >
      <div ref={stage} className="ty-words" data-wide={isWide || undefined} data-done={isDone || undefined} style={{ '--slot': `${slot}px` } as CSSProperties}>
        <button type="button" className="ty-picture" onMouseDown={(event) => event.preventDefault()} {...touch}>
          <Picture resource={resource} />
        </button>
        <div className="ty-writing">
          <span className="ty-model" data-shown={isWordShown || undefined} aria-hidden={!isWordShown}>
            {sight !== 'letters' || env.hint > 0 ? <Caption size="lg">{word}</Caption> : null}
          </span>
          <span className="ty-word" dir={dir} role="img" aria-label={t(S.progress, { done: n(lettersIn(signs.slice(0, progress.at).join(''))), count: n(lettersIn(word)) })}>
            {signs.map((sign, i) => {
              const isThere = i < progress.at || env.reveal;
              const isNext = i === progress.at && !env.reveal;
              if (/[ ’'-]/.test(sign)) return <b key={i} className="ty-given" data-space={sign === ' ' || undefined}>{sign}</b>;
              return (
                <span key={i} className="ty-slot" data-there={isThere || undefined} data-next={isNext || undefined}>
                  <b key={isNext ? shake : 'still'} data-shake={(isNext && shake > 0) || undefined}>
                    {isThere || sight === 'letters' ? forms[i] : null}
                  </b>
                </span>
              );
            })}
          </span>
        </div>
      </div>
    </PadStage>
  );
}

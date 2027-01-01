import { useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties } from 'react';
import { ALPHABET, FitText, heard, Keyboard, PadStage, Picture, useEnding, useKeys, usePress, useStageSize, type StageProps } from '@zero1/engine-sdk';
import type { Lang } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { nameOfSign } from '../typing/names.ts';
import { tallOf, WellFace } from './Board.tsx';
import { CLOUDS, guess, isFound, isRaining, NOTHING, placesOf, type Guesses } from './guess.ts';
import { keyFor } from './Keys.tsx';
import type { GuessRound, LettersConfig } from './logic.ts';
import { Cloud, Flower } from './plants.tsx';
import { planGarden } from './room.ts';
import { partsOf, written } from './shape.ts';
import { S } from './strings.ts';
import { lettersOf } from './words.ts';

/** Fewer clouds than this, and somebody guessed well. */
const FEW = 4;
/** Milliseconds of rain before the flowers open. */
const RAIN = 1500;
/** Keys to guess with. Hamza sits on its letter by itself, but ء, ة and ى are asked for. */
const KEYS: Record<Lang, readonly string[]> = { en: ALPHABET.en, fr: ALPHABET.fr, ar: [...ALPHABET.ar, 'ء', 'ة', 'ى'] };
const TUNE = [60, 64, 67, 72, 76, 79, 84, 88, 91, 96, 96, 96];

/** A hidden word in a long trough. Every letter that is found lets its flower grow, every other one brings a small cloud. */
export function Garden({ round, env, api }: StageProps<LettersConfig, GuessRound>) {
  const { t, n, lang, dir } = useLocale();
  const letters = useMemo(() => lettersOf(t(round.word)), [round.word, t]);
  const resource = env.resource(round.resourceId);
  const [guesses, setGuesses] = useState<Guesses>(NOTHING);
  // Fast typing comes before the next picture on the screen.
  const now = useRef(guesses);
  const [isHeard, setHeard] = useState(false);
  const [isWet, setWet] = useState(false);
  const [isClosed, setClosed] = useState(false);

  const isRain = isRaining(guesses);
  const isDone = isFound(letters, guesses) || isRain;
  const isPaused = env.paused || env.reveal || isDone;
  const isOpen = (at: number) => env.reveal || isWet || guesses.found.has(at);
  const isWhole = env.reveal || isClosed;
  useEnding(isDone, isHeard, env, api);

  const speak = () => (resource ? api.sayResource(resource) : Promise.resolve('none' as const));
  const category = env.catalog.categories.find(({ id }) => id === resource?.category)?.name;
  const isPictureShown = round.help === 'picture' || env.hint > 0 || env.reveal || isWhole;
  const tellClue = () => (isPictureShown ? void speak() : round.help === 'kind' && category ? void api.say(category) : undefined);

  const finish = (after: Guesses) => {
    const isLucky = !isRaining(after);
    // The word is found, whatever a teacher allows: with how many clouds is another question.
    if (isLucky) api.markSolved();
    // Both are told at once: the word was found, and with how many clouds. The rain itself is no reproach, so nothing sounds.
    api.attempt({ question: 'word', correct: isLucky, resourceId: round.resourceId, quiet: !isLucky });
    api.attempt({ question: 'clouds', correct: isLucky && after.misses < FEW, resourceId: round.resourceId, quiet: true });
    if (!isLucky) {
      api.sfx('whoosh');
      api.announce(t(S.rain, { word: round.word }));
    }
  };
  /* The end: rain when it has to be, then all flowers, the word, and its name. */
  const close = useEffectEvent(() => {
    setClosed(true);
    if (isRain) api.sfx('star');
    void heard(speak(), env.speed).then(() => setHeard(true));
  });
  useEffect(() => {
    // Nothing sounds behind an open menu. The end goes on when it is closed.
    if (!isDone || isClosed || env.paused) return;
    const pause = (isRain ? RAIN : env.reducedMotion ? 200 : 700) / env.speed;
    const open = setTimeout(() => setWet(true), isRain ? pause - 300 : 0);
    const end = setTimeout(() => close(), pause);
    return () => {
      clearTimeout(open);
      clearTimeout(end);
    };
  }, [isDone, isRain, isClosed, env.paused, env.speed, env.reducedMotion]);

  const change = (key: string): boolean => {
    const before = now.current;
    const after = guess(letters, before, key);
    now.current = after;
    setGuesses(after);
    if (after.misses > before.misses) {
      if (!isRaining(after)) api.sfx('bump');
      api.announce(t(S.cloud, { letter: nameOfSign(key, lang), n: n(after.misses), most: n(CLOUDS) }));
    } else if (after !== before) {
      const notes = TUNE.slice(before.found.size, after.found.size);
      notes.forEach((pitch) => api.note(pitch, { instrument: 'marimba' }));
      for (const at of placesOf(letters, key)) api.sparkle(garden.current?.querySelector(`[data-at="${at}"]`) ?? null);
      api.announce(t(S.grows, { letter: nameOfSign(key, lang) }));
    }
    if (isFound(letters, after) || isRaining(after)) finish(after);
    return after.misses === before.misses;
  };
  const press = (sign: string): void | false => {
    if (isPaused || isFound(letters, now.current) || isRaining(now.current)) return;
    const results = [...sign].map((letter) => {
      const key = keyFor(letter, lang);
      return change(KEYS[lang].find((known) => placesOf([{ sign: key, marks: '' }], known).length > 0) ?? key);
    });
    return results.includes(true) ? undefined : false;
  };
  useKeys({ lang, paused: isPaused, signs: 'letters', onSign: press });

  /* The first hint shows the picture and takes keys away, the second one gives a letter. */
  const greet = useEffectEvent(() => tellClue());
  useEffect(() => greet(), []);
  const missing = letters.findIndex((_, i) => !guesses.found.has(i));
  const give = useEffectEvent(() => {
    if (missing >= 0 && !isPaused) press(keyFor(letters[missing].sign, lang));
  });
  useEffect(() => {
    if (env.hint > 1) give();
    else if (env.hint > 0) greet();
  }, [env.hint]);
  useEffect(() => {
    if (env.reveal) greet();
  }, [env.reveal]);
  const isUseful = (key: string, i: number) => env.hint === 0 || i % 4 === letters.length % 4 || placesOf(letters, key).length > 0;
  const open = KEYS[lang].filter((key, i) => !guesses.tried.includes(key) && isUseful(key, i));

  const garden = useRef<HTMLDivElement>(null);
  const size = useStageSize(garden);
  const plan = planGarden(size, letters.length, CLOUDS, tallOf(lang), env.scale);
  const touch = usePress<HTMLButtonElement>(tellClue);
  const parts = partsOf(letters, letters.map((_, i) => i));

  return (
    <PadStage kind="keyboard" pad={<Keyboard paint="leaf" shown={KEYS[lang]} enabled={isPaused ? KEYS[lang] : open} paused={isPaused} silent onKey={press} />}>
      <div
        ref={garden}
        className="le-garden"
        data-beside={plan.isBeside || undefined}
        style={{ '--cell': `${plan.cell}px`, '--letter': `${plan.letter}px`, '--trough': `${plan.trough}px`, '--flower': `${plan.flower}px`, '--clue': `${plan.clue}px`, '--cloud': `${plan.cloud}px`, '--fast': 1 / env.speed } as CSSProperties}
      >
        {size.width > 0 && (
          <>
            <button type="button" className="le-clue" data-kind={isPictureShown ? 'picture' : round.help} data-happy={isWhole || undefined} aria-label={isPictureShown ? `${t(resource?.name)}. ${t(S.listen)}` : t(S.clue)} onMouseDown={(event) => event.preventDefault()} {...touch}>
              <span>
                {isPictureShown ? <Picture resource={resource} alt="" /> : round.help === 'kind' && category ? <FitText className="le-kind">{t(category)}</FitText> : <Question />}
              </span>
            </button>
            <div className="le-sky" data-rain={isRain || undefined} aria-hidden>
              {Array.from({ length: guesses.misses }, (_, i) => (
                <span key={i} style={{ '--i': i } as CSSProperties}>
                  <Cloud />
                  {isRain && !isWhole && <Drops />}
                </span>
              ))}
            </div>
            <div className="le-bed">
              <div className="le-row" aria-hidden dir={dir}>
                {letters.map((_, at) => (
                  <span key={at} style={{ '--i': at } as CSSProperties}>
                    <Flower kind={at + letters.length} isOpen={isOpen(at)} />
                  </span>
                ))}
              </div>
              <div className="le-trough" role="group" aria-label={isWhole ? round.word : t(S.hidden, { done: n(guesses.found.size), count: n(letters.length) })} lang={lang} dir={dir}>
                {isWhole ? (
                  <span className="le-run le-whole">{written(letters, 0, letters.length - 1)}</span>
                ) : (
                  parts.map((part) =>
                    part.kind === 'well' ? (
                      <span key={part.at} className="le-well" data-at={part.at} data-filled={isOpen(part.at) || undefined}>
                        <span className="le-face">
                          <WellFace part={part} isFilled={isOpen(part.at)} isFaint={false} isThere={isOpen} />
                        </span>
                      </span>
                    ) : null,
                  )
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </PadStage>
  );
}

const Drops = () => (
  <svg className="le-drops" viewBox="0 0 100 100" aria-hidden="true">
    {[[18, 12], [44, 30], [72, 8], [30, 58], [60, 66], [84, 44]].map(([x, y]) => (
      <path key={x} d={`M${x} ${y}c5 7 6 14 0 15s-5-8 0-15Z`} fill="#4C9BF7" />
    ))}
  </svg>
);

/** Nothing is known yet. */
const Question = () => (
  <svg viewBox="0 0 100 100" aria-hidden="true">
    <path d="M32 37c0-13 9-20 19-20s19 7 19 18c0 14-18 14-18 29" fill="none" stroke="#6938D9" strokeWidth="13" strokeLinecap="round" />
    <path d="M32 35c0-13 9-20 19-20s19 7 19 18c0 14-18 14-18 29" fill="none" stroke="#8B5CF6" strokeWidth="12" strokeLinecap="round" />
    <circle cx="52" cy="84" r="8.5" fill="#6938D9" />
    <circle cx="51.5" cy="82.5" r="8" fill="#8B5CF6" />
  </svg>
);

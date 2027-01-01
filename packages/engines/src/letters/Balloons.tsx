import { useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Icon } from '@zero1/art';
import type { Lang } from '@zero1/core';
import { heard, Picture, PieceGrid, useEnding, useMarks, usePress, useStageSize, type StageEnv, type StageProps } from '@zero1/engine-sdk';
import { fitGrid } from '@zero1/engine-sdk/layout/fitGrid.ts';
import { useLocale } from '@zero1/i18n';
import { nameOfSign } from '../typing/names.ts';
import { scriptOf, tallOf } from './Board.tsx';
import type { Balloon, BalloonsRound, LettersConfig } from './logic.ts';
import { planSky } from './room.ts';
import { partsOf } from './shape.ts';
import { S } from './strings.ts';
import { useMeasure } from './useMeasure.ts';
import { lettersOf } from './words.ts';

/** How a voice says letters that make one sound. In English it spells them. */
const SPOKEN: Partial<Record<Lang, Record<string, string>>> = {
  fr: { ch: 'che', gn: 'gne', in: 'hein' },
  ar: { 'ـُو': 'أُو', 'ـِي': 'إِي', 'ـَا': 'آ' },
};
const spoken = (sign: string, lang: Lang) =>
  SPOKEN[lang]?.[sign] ?? ([...sign].length > 1 && lang !== 'fr' ? [...sign].map((letter) => nameOfSign(letter, lang)).join(lang === 'ar' ? '، ' : ', ') : [...sign].length > 1 ? sign : nameOfSign(sign, lang));

/** Balloons carry pictures and their words. Some of the words have the letter that stands on the sign. */
export function Balloons({ round, env, api }: StageProps<LettersConfig, BalloonsRound>) {
  const { t, n, lang } = useLocale();
  const { sign, balloons } = round;
  const right = balloons.filter(({ at }) => at.length > 0);
  const [found, setFound] = useState<readonly string[]>([]);
  const [refused, setRefused] = useState<readonly string[]>([]);
  const [isHeard, setHeard] = useState(false);
  const marks = useMarks(env.speed);
  const isDone = right.every(({ id }) => found.includes(id));
  useEnding(isDone, isHeard, env, api);

  const name = spoken(sign, lang);
  const saySign = () => void api.say(name);
  const greet = useEffectEvent(saySign);
  useEffect(() => greet(), []);
  useEffect(() => {
    if (env.hint > 0) greet();
  }, [env.hint]);
  const sayWord = (id: string) => {
    const resource = env.resource(id);
    return resource ? api.sayResource(resource) : Promise.resolve('none' as const);
  };

  const touch = ({ id, word, at }: Balloon, element: HTMLElement) => {
    if (env.paused || env.reveal) return;
    const saying = sayWord(id);
    if (isDone || found.includes(id)) return;
    const correct = at.length > 0;
    api.attempt({ question: id, correct, resourceId: id });
    api.announce(t(correct ? S.has : S.hasNot, { letter: name, word }));
    if (!correct) {
      marks.flash(id, 'retry');
      setRefused((before) => [...before, id]);
      return;
    }
    const all = [...found, id];
    setFound(all);
    api.sparkle(element);
    if (all.length === right.length) void heard(saying, env.speed).then(() => setHeard(true));
  };

  /* The first hint leaves one balloon too many, the second one points. */
  const left = right.filter(({ id }) => !found.includes(id));
  const tempting = balloons.find(({ id, at }) => at.length === 0 && !refused.includes(id))?.id;
  const stateOf = ({ id, at }: Balloon) => {
    if (found.includes(id) || (env.reveal && at.length > 0)) return 'correct';
    if (marks.of(id) === 'retry') return 'retry';
    if (env.reveal || isDone) return at.length > 0 ? 'idle' : 'disabled';
    if (env.hint > 1 && id === left[0]?.id) return 'hint';
    return env.hint > 0 && at.length === 0 && id !== tempting ? 'disabled' : 'idle';
  };

  const sky = useRef<HTMLDivElement>(null);
  const size = useStageSize(sky);
  const plan = planSky(size, balloons.length, env.scale);
  const grid = fitGrid({ count: balloons.length, ...plan.room, gap: plan.gap, aspect: plan.aspect, max: plan.most });
  const measure = useMeasure();
  // All words have the same size, or a long one would look less important.
  const longest = Math.max(1, ...balloons.map(({ word }) => measure(word)));
  const letter = Math.min(grid.height * (plan.aspect > 1 ? 0.36 : 0.15) * (lang === 'ar' ? 0.86 : 1), (grid.width * (plan.aspect > 1 ? 0.5 : 0.98)) / (longest + 1.1));
  const press = usePress<HTMLButtonElement>(saySign);

  return (
    <div ref={sky} className="le-heaven" data-beside={plan.isBeside || undefined} style={{ gap: plan.gap }}>
      {size.width > 0 && (
        <>
          <div className="le-post" style={{ '--sign': `${plan.sign}px`, '--letters': Math.max(1, measure(sign)) } as CSSProperties}>
            <button type="button" className="le-sign" aria-label={t(S.lookFor, { letter: name })} lang={lang} data-script={scriptOf(lang)} {...press}>
              <b>{t(sign)}</b>
            </button>
            {right.length > 1 && (
              <span className="le-rings" role="img" aria-label={t(S.found, { done: n(found.length), count: n(right.length) })}>
                {right.map(({ id }, i) => <i key={id} data-full={i < found.length || env.reveal || undefined}>{(i < found.length || env.reveal) && <Icon name="check" />}</i>)}
              </span>
            )}
          </div>
          <PieceGrid grid={grid} className="le-flock">
            {balloons.map((balloon, i) => (
              <BalloonPiece key={balloon.id} balloon={balloon} index={i} state={stateOf(balloon)} letter={letter} lang={lang} resource={env.resource(balloon.id)} isLying={plan.aspect > 1} onPress={(element) => touch(balloon, element)} />
            ))}
          </PieceGrid>
        </>
      )}
    </div>
  );
}

const HUES = ['coral', 'yellow', 'turquoise', 'purple', 'pink', 'blue', 'orange', 'leaf'];
/** The states that a screen reader hears. */
const WORDS = { correct: S.right, hint: S.lookHere } as const;

interface PieceProps {
  balloon: Balloon;
  index: number;
  state: 'idle' | 'correct' | 'retry' | 'hint' | 'disabled';
  letter: number;
  lang: Lang;
  resource: ReturnType<StageEnv['resource']>;
  /** The word hangs beside the balloon, where the stage is low. */
  isLying: boolean;
  onPress(element: HTMLElement): void;
}

function BalloonPiece({ balloon: { word, at }, index, state, letter, lang, resource, isLying, onPress }: PieceProps) {
  const { t, listOf } = useLocale();
  const press = usePress<HTMLButtonElement>((element) => state !== 'disabled' && onPress(element));
  const parts = useMemo(() => partsOf(lettersOf(t(word)), [], state === 'correct' ? at : []), [word, at, state, t]);
  return (
    <button
      type="button" className="z1-paint le-balloon" data-paint={HUES[index % HUES.length]} data-state={state} data-lying={isLying || undefined}
      style={{ '--i': index, '--letter': `${letter}px`, '--tall': tallOf(lang) } as CSSProperties}
      aria-label={listOf([word, ...(state in WORDS ? [t(WORDS[state as keyof typeof WORDS])] : [])])} aria-disabled={state === 'disabled' || undefined}
      {...press}
    >
      <span className="le-float">
        <span className="le-ball">
          <svg viewBox="0 0 100 116" aria-hidden="true">
            <path d="M43 106h14l5 9H38Z" fill="var(--shade)" />
            <path d="M50 1C78 1 97 22 97 50S72 108 50 108 3 78 3 50 22 1 50 1Z" fill="var(--deep)" />
            <path d="M48 1C74 1 92 21 92 47S70 102 48 102 3 76 3 49 22 1 48 1Z" fill="var(--base)" />
            <path d="M44 5C60 4 74 12 81 25 66 14 46 14 32 24S12 50 13 64C2 38 16 8 44 5Z" fill="var(--light)" opacity=".75" />
            <ellipse cx="24" cy="22" rx="9" ry="5" transform="rotate(-42 24 22)" fill="#fff" opacity=".85" />
          </svg>
          <span className="le-window">
            <Picture resource={resource} alt="" />
          </span>
          {state === 'correct' && <Icon name="check" className="le-mark" />}
        </span>
        <span className="le-string" aria-hidden />
        <span className="le-card" lang={lang}>
          {parts.map((part) => part.kind === 'run' && <span key={part.from} className="le-run" data-marked={part.marked || undefined}>{part.text}</span>)}
        </span>
      </span>
    </button>
  );
}

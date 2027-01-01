import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { DIGITS, Keyboard, matches, PadStage, Picture, useKeys, usePress, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { firstLetter, type Resource } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { ToyButton } from '@zero1/ui';
import type { FreeRound, TypingConfig } from './logic.ts';
import { nameOfSign } from './names.ts';
import { S } from './strings.ts';
import { paintOf } from './toys.tsx';
import { alphabetOf, fewKeys } from './words.ts';

interface Shown {
  /** Counts up, so that the same key twice is something new. */
  id: number;
  /** A letter or a digit. Every other key brings a star. */
  sign: string;
  resource?: Resource;
}
const STAR = '★';
/** So many of the last signs stay on the shelf. */
const SHELF = 7;

/** The key that beckons before anything was pressed. */
const FIRST = { en: 'b', fr: 'b', ar: 'ب' };

/** Whatever is pressed becomes huge. Nothing can go wrong here. */
export function Free({ config, round, env, api }: StageProps<TypingConfig, FreeRound>) {
  const { t, n, lang } = useLocale();
  const [signs, setSigns] = useState<Shown[]>([]);
  const isFinished = useRef(false);
  const game = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(game);
  const pictures = useMemo(() => round.itemIds.map((id) => env.resource(id)).filter((item) => item !== undefined), [round, env]);
  const last = signs.at(-1);
  // The keys get more with the level: a few large ones, all letters, and the digits as well. A real keyboard always has all of them.
  const shown = useMemo(() => {
    if (env.difficulty > 1) return undefined;
    const alphabet = alphabetOf(lang);
    const first = pictures.map(({ name }) => alphabet.find((letter) => matches(firstLetter(name[lang] ?? '', lang), letter, { loose: true }))).filter((letter) => letter !== undefined);
    return fewKeys([...new Set([FIRST[lang], ...first])].slice(0, 10), lang);
  }, [pictures, lang, env.difficulty]);

  /** The next picture for this sign, so that pressing a key again brings another one. */
  const pictureFor = (sign: string): Resource | undefined => {
    const fitting = DIGITS.includes(sign) ? pictures : pictures.filter(({ name }) => matches(firstLetter(name[lang] ?? '', lang), sign, { loose: true }));
    const turn = DIGITS.includes(sign) ? signs.length : signs.filter((before) => before.sign === sign).length;
    return fitting[turn % Math.max(1, fitting.length)];
  };
  const wordsFor = ({ sign, resource }: Shown) => {
    if (DIGITS.includes(sign)) return sign;
    return resource ? `${nameOfSign(sign, lang)}. ${t(resource.name)}` : nameOfSign(sign, lang);
  };
  const press = (pressed: string) => {
    if (env.paused || isFinished.current) return;
    const sign = /[\p{L}\d]/u.test(pressed) ? pressed.toLowerCase() : STAR;
    const next: Shown = { id: (last?.id ?? 0) + 1, sign, resource: sign === STAR ? undefined : pictureFor(sign) };
    setSigns([...signs, next].slice(-60));
    if (sign === STAR) return api.sfx('star');
    api.sfx('pick');
    void api.say(wordsFor(next));
  };
  useKeys({ lang, paused: env.paused, onSign: press, onDelete: () => press(STAR), onEnter: () => press(STAR) });

  const finish = () => {
    if (env.paused || isFinished.current) return;
    isFinished.current = true;
    // The sound of the finished round follows at once. One is enough.
    api.attempt({ question: 'made', correct: true, quiet: true });
    api.sparkle(game.current?.querySelector('.ty-huge') ?? null);
    api.complete();
  };
  const room = Math.min(height - 72, width * 0.64);
  const show = (shown: Shown, onTouch: () => void) => <Show key={shown.id} shown={shown} {...thingsIn(countOf(shown), room, width)} isInviting={!last} onTouch={onTouch} />;
  return (
    <PadStage
      kind="keyboard"
      pad={<Keyboard layout={config.layout} digits={env.difficulty > 2} shown={shown} accents={false} letterCase="upper" paused={env.paused} silent glow={last ? undefined : FIRST[lang]} onKey={press} />}
    >
      <div ref={game} className="ty-free" style={{ '--room': `${room}px` } as CSSProperties}>
        <div className="ty-show">
          {last ? show(last, () => (last.sign === STAR ? api.sfx('star') : void api.say(wordsFor(last)))) : show({ id: 0, sign: FIRST[lang] }, () => press(FIRST[lang]))}
        </div>
        <div className="ty-below">
          <span className="ty-shelf" data-empty={!last || undefined} role="img" aria-label={`${t(S.last)}: ${signs.slice(-SHELF).map(({ sign }) => sign).join(' ')}`}>
            {signs.slice(-SHELF).map(({ id, sign }) => (
              <b key={id} className="z1-paint" data-paint={paintOf(id)}>
                {DIGITS.includes(sign) ? n(Number(sign)) : sign.toLocaleUpperCase(lang)}
              </b>
            ))}
          </span>
          {last && (
            <ToyButton icon="check" color="leaf" sound={null} className="ty-done" aria-label={t(S.done)} onClick={finish}>
              {width > 520 ? t(S.done) : null}
            </ToyButton>
          )}
        </div>
      </div>
    </PadStage>
  );
}

const countOf = ({ sign, resource }: Shown) => (DIGITS.includes(sign) ? Number(sign) : resource ? 1 : 0);

/** As large as they can be beside the sign. Where there is room they stand in rows of five, like fingers. */
function thingsIn(count: number, room: number, width: number) {
  let best = { cols: 1, cell: 0 };
  for (let cols = Math.min(count, 5); cols > 0; cols--) {
    // The sign takes 0.7 of the room, the gap beside it 0.06.
    const cell = Math.min((width - 24 - room * 0.76) / cols, (room * 0.86) / Math.ceil(count / cols), room * 0.72);
    if (cell > best.cell * 1.1) best = { cols, cell };
  }
  return best;
}

/** The sign, and beside it a picture or as many things as the digit says. */
function Show({ shown, cols, cell, isInviting, onTouch }: { shown: Shown; cols: number; cell: number; isInviting: boolean; onTouch(): void }) {
  const { id, sign, resource } = shown;
  const { n, lang } = useLocale();
  const touch = usePress(onTouch);
  const isDigit = DIGITS.includes(sign);
  const count = countOf(shown);
  return (
    <button type="button" className="z1-paint ty-huge" data-paint={isInviting ? 'yellow' : paintOf(id)} data-inviting={isInviting || undefined} onMouseDown={(event) => event.preventDefault()} {...touch}>
      <b className="ty-sign">{isDigit ? n(Number(sign)) : sign.toLocaleUpperCase(lang)}</b>
      {count > 0 && (
        <span className="ty-things" style={{ '--cols': cols, '--cell': `${cell}px` } as CSSProperties}>
          {Array.from({ length: count }, (_, i) => (
            <span key={i} style={{ '--i': i } as CSSProperties}>{resource ? <Picture resource={resource} alt={isDigit ? '' : undefined} /> : <i />}</span>
          ))}
        </span>
      )}
    </button>
  );
}

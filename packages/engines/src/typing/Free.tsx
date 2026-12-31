import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { DIGITS, Keyboard, matches, PadStage, Picture, useKeys, usePress, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { firstLetter, type Resource } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { ToyButton } from '@zero1/ui';
import type { FreeRound, TypingConfig } from './logic.ts';
import { nameOfSign } from './names.ts';
import { S } from './strings.ts';
import { paintOf } from './toys.tsx';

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

/** Whatever is pressed becomes huge. Nothing can go wrong here. */
export function Free({ config, round, env, api }: StageProps<TypingConfig, FreeRound>) {
  const { t, n, lang } = useLocale();
  const [signs, setSigns] = useState<Shown[]>([]);
  const isFinished = useRef(false);
  const game = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(game);
  const pictures = useMemo(() => round.itemIds.map((id) => env.resource(id)).filter((item) => item !== undefined), [round, env]);
  const last = signs.at(-1);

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
    api.attempt({ question: 'made', correct: true });
    api.sparkle(game.current?.querySelector('.ty-huge') ?? null);
    api.complete();
  };
  const isWide = width > height * 1.2;
  return (
    <PadStage
      kind="keyboard"
      pad={<Keyboard layout={config.layout} digits accents={false} letterCase="upper" paused={env.paused} silent glow={last ? undefined : lang === 'ar' ? 'ب' : 'b'} onKey={press} />}
    >
      <div ref={game} className="ty-free" data-wide={isWide || undefined} style={{ '--room': `${Math.min(height - 72, width * 0.64)}px` } as CSSProperties}>
        <div className="ty-show">{last && <Show key={last.id} shown={last} onTouch={() => (last.sign === STAR ? api.sfx('star') : void api.say(wordsFor(last)))} />}</div>
        <div className="ty-below">
          <span className="ty-shelf" role="img" aria-label={`${t(S.last)}: ${signs.slice(-SHELF).map(({ sign }) => sign).join(' ')}`}>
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

/** The sign, and beside it a picture or as many things as the digit says. */
function Show({ shown: { id, sign, resource }, onTouch }: { shown: Shown; onTouch(): void }) {
  const { n, lang } = useLocale();
  const touch = usePress(onTouch);
  const isDigit = DIGITS.includes(sign);
  const count = isDigit ? Number(sign) : resource ? 1 : 0;
  return (
    <button type="button" className="z1-paint ty-huge" data-paint={paintOf(id)} data-alone={count === 0 || undefined} onMouseDown={(event) => event.preventDefault()} {...touch}>
      <b className="ty-sign">{isDigit ? n(Number(sign)) : sign.toLocaleUpperCase(lang)}</b>
      {count > 0 && (
        <span className="ty-things" style={{ '--cols': Math.ceil(Math.sqrt(count)) } as CSSProperties}>
          {Array.from({ length: count }, (_, i) => (
            <span key={i} style={{ '--i': i } as CSSProperties}>{resource ? <Picture resource={resource} alt={isDigit ? '' : undefined} /> : <i />}</span>
          ))}
        </span>
      )}
    </button>
  );
}

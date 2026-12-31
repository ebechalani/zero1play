import type { LocalizedText } from '@zero1/core';
import { FitText } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { toCss, type Rgb } from './color.ts';
import { placed, type Box } from './layout.ts';
import { nameOf } from './names.ts';
import { COLORS } from './strings.ts';

interface BubbleProps {
  box: Box;
  /** The colour that it has now. */
  color: Rgb | null;
  text: LocalizedText | null;
  /** What it dreams of as long as it has no colour: this one, made of so many things that nobody knows yet. */
  dream?: { color: Rgb; parts: number };
}

/** What the chameleon has to say: the name of its colour, and how close it is. */
export function Bubble({ box, color, text, dream }: BubbleProps) {
  const { t } = useLocale();
  const style = { ...placed(box), fontSize: Math.min(box.height * 0.34, 30) };
  if (color || text) {
    return (
      <span className="mix-bubble" style={style} aria-hidden>
        <FitText key={`${color} ${text?.en}`}>
          {color && <b><i style={{ background: toCss(color) }} />{t(COLORS[nameOf(color)])}</b>}
          {text && <em>{t(text)}</em>}
        </FitText>
      </span>
    );
  }
  if (!dream) return null;
  return (
    <span className="mix-bubble" data-dream dir="ltr" style={style} aria-hidden>
      <FitText>
        <b><i style={{ background: toCss(dream.color) }} /></b>
        <em>=</em>
        {Array.from({ length: dream.parts }, (_, i) => <b key={i}>{i > 0 && <em>+</em>}<i /></b>)}
      </FitText>
    </span>
  );
}

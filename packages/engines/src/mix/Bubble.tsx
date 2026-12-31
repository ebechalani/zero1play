import type { LocalizedText } from '@zero1/core';
import { FitText } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { toCss, type Rgb } from './color.ts';
import { placed, type Box } from './layout.ts';
import { nameOf } from './names.ts';
import { COLORS } from './strings.ts';

/** What the chameleon has to say: the name of its colour, and how close it is. */
export function Bubble({ box, color, text }: { box: Box; color: Rgb | null; text: LocalizedText | null }) {
  const { t } = useLocale();
  if (!color && !text) return null;
  return (
    <span className="mix-bubble" style={{ ...placed(box), fontSize: Math.min(box.height * 0.34, 30) }} aria-hidden>
      <FitText key={`${color} ${text?.en}`}>
        {color && <b><i style={{ background: toCss(color) }} />{t(COLORS[nameOf(color)])}</b>}
        {text && <em>{t(text)}</em>}
      </FitText>
    </span>
  );
}

import { useId, type CSSProperties } from 'react';
import { Icon } from '@zero1/art';
import { useT } from '@zero1/i18n';
import { ColorSwatches, type FieldTexts } from '@zero1/ui';
import { closestTone, easierTone, FAMILIES, familyOf, isTone, readingOn, sameColor } from './colors.ts';
import { S } from './strings.ts';
import './colors.css';

const TONES = [S.light, S.full, S.deep, S.dark] as const;
const look = (color: string) => ({ '--swatch': color, '--on-swatch': readingOn(color).text === 'ink' ? 'var(--color-ink)' : 'var(--color-white)' }) as CSSProperties;

interface ColorFieldProps extends FieldTexts {
  value: string;
  onChange(color: string): void;
  /** Words to judge by eye, such as the name of the thing that gets the colour. */
  sample: string;
}

/** A family of colours, then how light it is. Any other colour is possible, and the way back to the colours of Zero1 is one touch. */
export function ColorField({ value, onChange, sample, ...texts }: ColorFieldProps) {
  const t = useT();
  const name = useId();
  const family = isTone(value) ? familyOf(value) : null;
  const { isEasy } = readingOn(value);
  return (
    <div className="color-field">
      <ColorSwatches {...texts} custom swatches={FAMILIES} value={family?.color ?? value} onChange={onChange} />
      {family && (
        <div className="color-tones" role="radiogroup" aria-label={t(S.tones)}>
          {family.tones.map((tone, i) => {
            const label = t(S.tone, { color: t(family.name), tone: t(TONES[i]) });
            return (
              <label key={tone} style={look(tone)} title={label}>
                <input type="radio" name={name} aria-label={label} checked={sameColor(tone, value)} onChange={() => onChange(tone)} />
                <Icon name="check" />
              </label>
            );
          })}
        </div>
      )}
      <div className="color-reading" role="status">
        <span className="color-sample" style={look(value)}>
          {sample}
        </span>
        {isEasy ? (
          family && (
            <span className="color-easy">
              <Icon name="check" />
              {t(S.easyToRead)}
            </span>
          )
        ) : (
          <Advice text={t(S.hardToRead)} action={t(S.takeEasier)} color={easierTone(value)} onTake={onChange} isWarning />
        )}
        {isEasy && !family && <Advice text={t(S.ownColor)} action={t(S.takeClosest)} color={closestTone(value)} onTake={onChange} />}
      </div>
    </div>
  );
}

function Advice({ text, action, color, onTake, isWarning = false }: { text: string; action: string; color: string; onTake(color: string): void; isWarning?: boolean }) {
  return (
    <span className="color-advice" data-warning={isWarning || undefined}>
      <span>
        <Icon name={isWarning ? 'warning' : 'info'} />
        {text}
      </span>
      <button type="button" onClick={() => onTake(color)}>
        <i style={look(color)} />
        {action}
      </button>
    </span>
  );
}

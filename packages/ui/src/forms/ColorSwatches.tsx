import { useId, type CSSProperties } from 'react';
import { Icon } from '@zero1/art';
import { useT, type Translatable } from '@zero1/i18n';
import { S } from '../strings.ts';
import { Field, type FieldTexts } from './Field.tsx';

export interface Swatch {
  /** Six digits, as the catalogue stores them: `#2563EB`. */
  color: string;
  name: Translatable;
}

/** The Zero1 families. */
export const SWATCHES: readonly Swatch[] = [
  { color: '#2563EB', name: S.blue },
  { color: '#14B8A6', name: S.turquoise },
  { color: '#5CC45A', name: S.leaf },
  { color: '#FBBF24', name: S.yellow },
  { color: '#FF9640', name: S.orange },
  { color: '#FF6B6B', name: S.coral },
  { color: '#FF8FBC', name: S.pink },
  { color: '#8B5CF6', name: S.purple },
  { color: '#F2C078', name: S.wood },
  { color: '#8593C4', name: S.slate },
];

export interface ColorSwatchesProps extends FieldTexts {
  value: string | null;
  onChange(color: string): void;
  swatches?: readonly Swatch[];
  /** Adds a swatch for any other colour. */
  custom?: boolean;
  disabled?: boolean;
  className?: string;
}

const same = (a: string | null, b: string) => a?.toLowerCase() === b.toLowerCase();

/** Choose a colour. Every colour has a name, so nobody has to tell them apart by eye. */
export function ColorSwatches({ value, onChange, swatches = SWATCHES, custom = false, disabled, ...texts }: ColorSwatchesProps) {
  const t = useT();
  const name = useId();
  const other = value !== null && !swatches.some((swatch) => same(value, swatch.color));
  return (
    <Field group {...texts}>
      <div className="z1-swatches">
        {swatches.map((swatch) => (
          <label key={swatch.color} className="z1-swatch" style={{ '--swatch': swatch.color } as CSSProperties} title={t(swatch.name)}>
            <input
              type="radio"
              name={name}
              aria-label={t(swatch.name)}
              checked={same(value, swatch.color)}
              disabled={disabled}
              onChange={() => onChange(swatch.color)}
            />
            <Icon name="check" />
          </label>
        ))}
        {custom && (
          <label className="z1-swatch z1-swatch-custom" data-chosen={other || undefined} style={{ '--swatch': value } as CSSProperties} title={t(S.customColor)}>
            <input
              type="color"
              aria-label={t(S.customColor)}
              value={value ?? '#2563EB'}
              disabled={disabled}
              onChange={(event) => onChange(event.target.value.toUpperCase())}
            />
            <Icon name="palette" />
          </label>
        )}
      </div>
    </Field>
  );
}

import { useId, useState, type CSSProperties } from 'react';
import type { LocalizedText, Theme } from '@zero1/core';
import { useT } from '@zero1/i18n';
import { Field, type FieldTexts } from '@zero1/ui';
import { ColorField } from './ColorField.tsx';
import { S } from './strings.ts';

type Palette = Theme['palette'];
const PARTS = ['primary', 'secondary', 'accent'] as const satisfies (keyof Palette)[];

const paints = ({ primary, secondary, accent }: Palette) => ({ '--primary': primary, '--secondary': secondary, '--accent': accent }) as CSSProperties;
const keyOf = (palette: Palette) => PARTS.map((part) => palette[part].toLowerCase()).join();

interface PaletteFieldProps extends FieldTexts {
  value: Palette;
  onChange(palette: Palette): void;
  sample: string;
  /** Whose colours can be taken over with one touch. */
  offers: readonly { name: LocalizedText; palette: Palette }[];
}

/** Three colours that belong together. Touch one to change it, or take three that somebody has already matched. */
export function PaletteField({ value, onChange, sample, offers, ...texts }: PaletteFieldProps) {
  const t = useT();
  const name = useId();
  const [part, setPart] = useState<(typeof PARTS)[number]>('primary');
  const different = [...new Map(offers.map((offer) => [keyOf(offer.palette), offer])).values()];
  return (
    <div className="palette-field">
      <Field group {...texts}>
        <div className="palette-parts">
          {PARTS.map((one) => (
            <label key={one} style={{ '--swatch': value[one] } as CSSProperties}>
              <input type="radio" name={name} checked={part === one} onChange={() => setPart(one)} />
              <i />
              <span>{t(S[one])}</span>
            </label>
          ))}
        </div>
      </Field>
      <ColorField key={part} label={t(S[part])} hideLabel value={value[part]} onChange={(color) => onChange({ ...value, [part]: color })} sample={sample} />
      {different.length > 0 && (
        <Field group label={t(S.goodTogether)}>
          <div className="palette-offers">
            {different.map((offer) => {
              const label = t(S.colorsOf, { name: t(offer.name) });
              return (
                <button key={keyOf(offer.palette)} type="button" className="palette-trio" style={paints(offer.palette)} title={label} aria-label={label} aria-pressed={keyOf(offer.palette) === keyOf(value)} onClick={() => onChange(offer.palette)}>
                  <i />
                  <i />
                  <i />
                </button>
              );
            })}
          </div>
        </Field>
      )}
    </div>
  );
}

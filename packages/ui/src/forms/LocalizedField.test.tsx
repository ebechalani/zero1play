// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import type { LocalizedText } from '@zero1/core';
import { LocaleProvider } from '@zero1/i18n';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocalizedField, type LocalizedFieldProps } from './LocalizedField.tsx';

afterEach(cleanup);

function Page({ start = { en: 'Cow' }, onChange, ...rest }: Partial<LocalizedFieldProps> & { start?: LocalizedText }) {
  const [value, setValue] = useState(start);
  return (
    <LocalizedField
      label="Name"
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange?.(next);
      }}
      {...rest}
    />
  );
}
const input = () => screen.getByRole<HTMLInputElement>('textbox');
const tab = (name: RegExp) => screen.getByRole('tab', { name });

describe('LocalizedField', () => {
  it('starts with the interface language and shows which languages are missing', () => {
    render(<LocaleProvider lang="fr"><Page /></LocaleProvider>);
    expect(tab(/Français/).getAttribute('aria-selected')).toBe('true');
    expect(input().value).toBe('');
    expect(screen.getAllByRole('tab').map((each) => each.querySelector('.sr-only')!.textContent)).toEqual([
      'English, rempli',
      'Français, manquant',
      'العربية, manquant',
    ]);
  });

  it('writes each language in its own direction', () => {
    const onChange = vi.fn();
    render(<Page onChange={onChange} />);
    expect([input().value, input().dir, input().lang]).toEqual(['Cow', 'ltr', 'en']);
    fireEvent.click(tab(/العربية/));
    expect([input().value, input().dir, input().lang]).toEqual(['', 'rtl', 'ar']);
    fireEvent.change(input(), { target: { value: 'بَقَرَة' } });
    expect(onChange).toHaveBeenLastCalledWith({ en: 'Cow', ar: 'بَقَرَة' });
    expect(tab(/العربية, filled in/)).toBeTruthy();
  });

  it('drops a language when its text is deleted', () => {
    const onChange = vi.fn();
    render(<Page start={{ en: 'Cow', fr: 'Vache' }} onChange={onChange} />);
    fireEvent.change(input(), { target: { value: '' } });
    expect(onChange).toHaveBeenLastCalledWith({ fr: 'Vache' });
  });

  it('changes language with the arrow keys', () => {
    render(<Page />);
    tab(/English/).focus();
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    expect(input().lang).toBe('fr');
  });

  it('can show all three at once, each with its own name', () => {
    render(<Page layout="stack" start={{ en: 'Cow', ar: 'بَقَرَة' }} />);
    const fields = screen.getAllByRole<HTMLInputElement>('textbox');
    expect(fields.map((field) => [field.lang, field.dir, field.value])).toEqual([
      ['en', 'ltr', 'Cow'],
      ['fr', 'ltr', ''],
      ['ar', 'rtl', 'بَقَرَة'],
    ]);
    expect(screen.getByRole('textbox', { name: /Français, missing/ })).toBe(fields[1]);
    expect(screen.getByRole('group', { name: 'Name' })).toBeTruthy();
  });
});

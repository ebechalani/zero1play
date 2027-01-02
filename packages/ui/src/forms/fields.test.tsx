// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { LocaleProvider } from '@zero1/i18n';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FileDrop, LinesField, NumberField, SearchField, TextField, type NumberFieldProps } from '../index.ts';
import { fileProblem } from './FileDrop.tsx';
import { parseNumber } from './NumberField.tsx';

afterEach(cleanup);

describe('LinesField', () => {
  function Questions({ start = ['One'] }: { start?: string[] }) {
    const [value, setValue] = useState(start);
    return (
      <>
        <LinesField label="Questions" placeholder="What?" value={value} onChange={setValue} lines={3} letters={8} />
        <button onClick={() => setValue(['Before'])}>Undo</button>
        <output>{JSON.stringify(value)}</output>
      </>
    );
  }
  const field = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Questions' });
  const type = (value: string) => fireEvent.change(field(), { target: { value } });
  const lines = () => JSON.parse(screen.getByRole('status').textContent!);

  it('hands on the lines that count, and leaves what is being typed as it is', () => {
    render(<Questions />);
    expect(field().value).toBe('One');
    type('One\n\n  Two ');
    expect(field().value).toBe('One\n\n  Two ');
    expect(lines()).toEqual(['One', 'Two']);
    type('One\nTwo\nThree is long\nFour');
    expect(lines()).toEqual(['One', 'Two', 'Three is']);
  });

  it('shows what something else has changed', () => {
    render(<Questions />);
    type('One\nTwo');
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(field().value).toBe('Before');
  });

  it('keeps room for its text, and for its hint while it is empty', () => {
    render(<Questions start={[]} />);
    const room = () => field().closest<HTMLElement>('[data-words]')?.dataset.words;
    expect(room()).toBe('What?');
    type('One\nTwo');
    expect(room()).toBe('One\nTwo');
  });
});

describe('NumberField', () => {
  function Rounds({ onChange, ...rest }: Partial<NumberFieldProps>) {
    const [value, setValue] = useState(5);
    return (
      <NumberField
        label="Rounds"
        min={1}
        max={20}
        value={value}
        onChange={(next) => {
          setValue(next);
          onChange?.(next);
        }}
        {...rest}
      />
    );
  }
  const input = () => screen.getByRole<HTMLInputElement>('spinbutton', { name: 'Rounds' });

  it('understands every way to write a number', () => {
    expect(['12', '٢٫٥', '1,5', ' -3 ', '', '1.2.3', 'ten'].map(parseNumber)).toEqual([12, 2.5, 1.5, -3, null, null, null]);
  });

  it('steps with buttons and arrow keys, within its limits', () => {
    render(<Rounds max={7} />);
    fireEvent.click(screen.getByRole('button', { name: 'Increase' }));
    fireEvent.keyDown(input(), { key: 'ArrowUp' });
    fireEvent.keyDown(input(), { key: 'ArrowUp' });
    expect(input().value).toBe('7');
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Increase' }).disabled).toBe(true);
  });

  it('counts a press once, and repeats while it is held', () => {
    vi.useFakeTimers();
    render(<Rounds />);
    const more = screen.getByRole('button', { name: 'Increase' });
    fireEvent.pointerDown(more);
    fireEvent.pointerUp(more);
    fireEvent.click(more, { detail: 1 });
    expect(input().value).toBe('6');
    fireEvent.pointerDown(more);
    for (let ms = 0; ms < 800; ms += 40) act(() => void vi.advanceTimersByTime(40));
    fireEvent.pointerUp(more);
    fireEvent.click(more, { detail: 1 });
    expect(Number(input().value)).toBeGreaterThan(9);
    vi.useRealTimers();
  });

  it('waits until typing is finished before it corrects a number', () => {
    const onChange = vi.fn();
    render(<Rounds onChange={onChange} />);
    fireEvent.change(input(), { target: { value: '' } });
    fireEvent.change(input(), { target: { value: '99' } });
    expect(input().value).toBe('99');
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.blur(input());
    expect(input().value).toBe('20');
    expect(onChange).toHaveBeenLastCalledWith(20);
  });

  it('shows Arabic digits when they are chosen', () => {
    render(<LocaleProvider lang="ar" numerals="arabic"><Rounds /></LocaleProvider>);
    expect(input().value).toBe('٥');
    fireEvent.change(input(), { target: { value: '١٢' } });
    fireEvent.blur(input());
    expect(input().getAttribute('aria-valuenow')).toBe('12');
  });
});

describe('TextField', () => {
  it('connects label, error and input', () => {
    render(<TextField label="Password" type="password" value="zero" error="Not right" onChange={() => {}} />);
    const input = screen.getByLabelText<HTMLInputElement>('Password');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(document.getElementById(input.getAttribute('aria-describedby')!)!.textContent).toBe('Not right');
    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(input.type).toBe('text');
  });

  it('takes the focus when its icon, unit or edge is pressed', () => {
    render(<TextField label="Length" unit="cm" value="" onChange={() => {}} />);
    fireEvent.mouseDown(screen.getByText('cm'));
    expect(document.activeElement).toBe(screen.getByLabelText('Length'));
  });
});

describe('SearchField', () => {
  it('clears with Escape without closing what is around it', () => {
    const [onChange, onKeyDown] = [vi.fn(), vi.fn()];
    render(<div onKeyDown={onKeyDown}><SearchField value="cow" onChange={onChange} /></div>);
    fireEvent.keyDown(screen.getByRole('searchbox', { name: 'Search' }), { key: 'Escape' });
    expect(onChange).toHaveBeenCalledWith('');
    expect(onKeyDown).not.toHaveBeenCalled();
  });
});

describe('FileDrop', () => {
  const file = (name: string, type: string, bytes = 10) => new File([new Uint8Array(bytes)], name, { type });

  it('knows why a file does not fit', () => {
    const accept = ['image/*', 'audio/mpeg', '.zero1'];
    expect(fileProblem(file('cow.PNG', 'image/png'), accept)).toBeNull();
    expect(fileProblem(file('Farm.ZERO1', ''), accept)).toBeNull();
    expect(fileProblem(file('cow.wav', 'audio/wav'), accept)).toBe('wrongType');
    expect(fileProblem(file('cow.mp3', 'audio/mpeg', 0), accept)).toBe('emptyFile');
    expect(fileProblem(file('cow.mp3', 'audio/mpeg', 50), accept, 20)).toBe('tooBig');
  });

  it('hands over the good files and explains the others', () => {
    const onFiles = vi.fn();
    render(<FileDrop label="Pictures" accept={['image/png']} maxBytes={1024 * 1024} multiple onFiles={onFiles} />);
    const [good, bad] = [file('cow.png', 'image/png'), file('cow.exe', 'application/x-msdownload')];
    fireEvent.drop(screen.getByLabelText('Pictures').closest('label')!, { dataTransfer: { files: [good, bad] } });
    expect(onFiles).toHaveBeenCalledWith([good]);
    expect(screen.getByRole('alert').textContent).toBe('cow.exe: this type of file is not supported.');
    expect(screen.getByLabelText('Pictures').closest('label')!.querySelector('small')!.textContent).toBe('PNG, up to 1 MB');
  });
});

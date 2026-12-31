import { useState } from 'react';
import { TextArea, type TextAreaProps } from './TextField.tsx';

export interface LinesFieldProps extends Omit<TextAreaProps, 'value' | 'onChange'> {
  value: readonly string[];
  onChange(value: string[]): void;
  /** The most lines, and the most letters in each of them. */
  lines: number;
  letters: number;
}

/** Short texts, one in each line. What is being typed stays as it is; only what counts is handed on. */
export function LinesField({ value, onChange, lines, letters, ...rest }: LinesFieldProps) {
  const read = (text: string) =>
    text
      .split('\n')
      .map((line) => line.trim().slice(0, letters))
      .filter(Boolean)
      .slice(0, lines);
  const known = value.join('\n');
  const [draft, setDraft] = useState(known);
  return (
    <TextArea
      rows={6}
      {...rest}
      // Something else than typing can change the lines, for example "undo".
      value={read(draft).join('\n') === known ? draft : known}
      onChange={(text) => {
        setDraft(text);
        onChange(read(text));
      }}
    />
  );
}

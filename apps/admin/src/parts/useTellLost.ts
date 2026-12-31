import { useCallback } from 'react';
import { useLocale } from '@zero1/i18n';
import { useToast } from '@zero1/ui';
import { S as L } from '../sections/library/strings.ts';
import { S } from './strings.ts';

/** A message has room for so many letters of a text, and for so many texts. */
const LETTERS = 60;
const TEXTS = 3;
export const shorten = (text: string): string => (text.length > LETTERS ? `${text.slice(0, LETTERS).trimEnd()}…` : text);

/** Tells somebody that their words have replaced what was written there a moment before, and offers to bring it back. */
export function useTellLost(): (texts: readonly string[], onUndo: () => void) => void {
  const { t } = useLocale();
  const toast = useToast();
  return useCallback(
    (texts, onUndo) => {
      // Each text keeps its own direction, whatever the language of the sentence.
      const shown = texts.slice(0, TEXTS).map((text) => `\u2068${shorten(text)}\u2069`);
      const list = [...shown, ...(texts.length > TEXTS ? ['…'] : [])].join(' · ');
      // It stays until somebody has read it: this is about the work of another person.
      toast.warning(t(S.wroteToo), { message: t(S.wroteTooText, { texts: list }), action: { label: t(L.undo), onAction: onUndo }, duration: null });
    },
    [t, toast],
  );
}

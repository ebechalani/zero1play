import { useEffect, type MouseEvent } from 'react';
import { useStore } from 'zustand';
import { Icon } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { Button, useToast } from '@zero1/ui';
import { useWorkspace } from '../../app/context.tsx';
import { explain } from '../../app/errors.ts';
import { S as L } from '../library/strings.ts';
import { cellOf, editsOf, isIncomplete, type Edits } from './edits.ts';
import { P, S } from './strings.ts';

/** The texts that are being typed. When they cannot be saved, a message says so until they are, also on the next page. */
export function useEdits(): Edits {
  const { t } = useLocale();
  const toast = useToast();
  const edits = editsOf(useWorkspace());
  useEffect(() => {
    edits.warn = (problem) => {
      const message = toast.error(t(S.failed), { message: t(explain(problem)), action: { label: t(L.tryAgain), onAction: () => void edits.save() }, duration: null });
      return () => toast.dismiss(message);
    };
  }, [edits, toast, t]);
  return edits;
}

/** Tells whether the typed texts are safe. */
export function SaveNote({ edits, onShow }: { edits: Edits; onShow(): void }) {
  const { t, tn } = useLocale();
  const { typed, problem } = useStore(edits);
  const incomplete = [...typed.values()].filter(isIncomplete).length;
  if (problem || incomplete > 0) {
    return (
      <p className="library-save-note" data-problem role="status">
        <Icon name="warning" />
        {problem ? t(S.failed) : tn(P.incomplete, incomplete)}
        <Button size="sm" onClick={() => (problem ? void edits.save() : onShow())}>
          {t(problem ? L.tryAgain : S.show)}
        </Button>
      </p>
    );
  }
  const [now, next] = typed.size > 0 ? [L.saving, L.allSaved] : [L.allSaved, L.saving];
  return (
    <p className="library-save-note" role="status">
      <Icon name={now === L.saving ? 'cloud' : 'check'} />
      <span data-next={t(next)}>{t(now)}</span>
    </p>
  );
}

/** A message has room for so many letters of a text. */
const SHOWN = 60;

/** Takes the last change back, and the one before. */
export function UndoButton({ edits }: { edits: Edits }) {
  const { t } = useLocale();
  const toast = useToast();
  const canUndo = useStore(edits, ({ steps }) => steps.length > 0);
  if (!canUndo) return null;
  const undo = (event: MouseEvent) => {
    const { phrase, lang, text } = edits.undo()!;
    const now = text || phrase[lang];
    toast.info(t(S.isBack, { text: now.length > SHOWN ? `${now.slice(0, SHOWN).trimEnd()}…` : now }));
    const field = document.querySelector<HTMLElement>(`[data-cell="${cellOf(phrase.id, lang)}"]`);
    field?.scrollIntoView({ block: 'nearest' });
    // With nothing left to take back the button is gone. Somebody at the keyboard goes on from the text, or looks for another.
    if (event.detail === 0 && edits.getState().steps.length === 0) (field ?? document.querySelector<HTMLElement>('.library-filter-row input'))?.focus();
  };
  return (
    <Button size="sm" variant="quiet" icon="undo" onClick={undo}>
      {t(L.undo)}
    </Button>
  );
}

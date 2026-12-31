import { useEffect } from 'react';
import { useStore } from 'zustand';
import { Icon } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { Button, useToast } from '@zero1/ui';
import { useWorkspace } from '../../app/context.tsx';
import { explain } from '../../app/errors.ts';
import { useTellLost } from '../../parts/useTellLost.ts';
import { editsOf, type Edits } from './edits.ts';
import { S } from './strings.ts';

/**
 * The names that are being typed. When they cannot be saved, a message says so until they are: also to somebody far
 * down in the list, and to somebody who has gone on to another page.
 */
export function useEdits(): Edits {
  const { t } = useLocale();
  const toast = useToast();
  const tellLost = useTellLost();
  const edits = editsOf(useWorkspace());
  useEffect(() => {
    edits.tellLost = (names) =>
      tellLost(
        names.map(({ text }) => text),
        () => edits.write(names),
      );
    edits.warn = (problem) => {
      const message = toast.error(t(S.namesFailed), { message: t(explain(problem)), action: { label: t(S.tryAgain), onAction: () => void edits.save() }, duration: null });
      return () => toast.dismiss(message);
    };
  }, [edits, toast, tellLost, t]);
  return edits;
}

/** Tells whether the typed names are safe. */
export function SaveNote({ edits }: { edits: Edits }) {
  const { t } = useLocale();
  const { typed, problem } = useStore(edits);
  if (problem) {
    return (
      <p className="library-save-note" data-problem>
        <Icon name="warning" />
        {t(S.namesFailed)}
        <Button size="sm" onClick={() => void edits.save()}>
          {t(S.tryAgain)}
        </Button>
      </p>
    );
  }
  const [now, next] = typed.size > 0 ? [S.saving, S.allSaved] : [S.allSaved, S.saving];
  return (
    <p className="library-save-note" role="status">
      <Icon name={now === S.saving ? 'cloud' : 'check'} />
      <span data-next={t(next)}>{t(now)}</span>
    </p>
  );
}

import { useState } from 'react';
import { Icon } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { Button, formatBytes, useToast } from '@zero1/ui';
import { useWorkspace } from '../../../app/context.tsx';
import { useAttempt } from '../../../app/errors.ts';
import type { Thing } from '../find.ts';
import { canShrink, makeSmaller, sizeProblem } from '../media.ts';
import { changeThings } from '../save.ts';
import { P, S } from '../strings.ts';
import { withSmaller } from './FileNote.tsx';

const isLarge = ({ data: { image, kind } }: Thing) => Boolean(image) && canShrink(image!) && ['big', 'heavy'].includes(sizeProblem(image!, kind) ?? '');

/** Photos from a phone are all far too large. One press is enough for thirty of them. */
export function LargeOnes({ things }: { things: readonly Thing[] }) {
  const { t, tn, lang, numerals } = useLocale();
  const workspace = useWorkspace();
  const attempt = useAttempt();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const large = things.filter(isLarge);
  if (large.length < 2 && !busy) return null;
  const weigh = (bytes: number) => formatBytes(bytes, lang, numerals);
  const makeAllSmaller = async () => {
    setBusy(true);
    let before = 0;
    let after = 0;
    const isDone = await attempt(async () => {
      for (const { id, data } of large) {
        const small = await makeSmaller(workspace, data.image!, data.kind);
        if (!small) continue;
        await changeThings(workspace, [id], withSmaller(data.image!, small));
        before += data.image!.bytes;
        after += small.bytes;
      }
      return true;
    });
    setBusy(false);
    if (before > 0) toast.success(t(S.madeSmaller, { weight: weigh(after), before: weigh(before) }));
    else if (isDone) toast.info(t(S.isSmallest));
  };
  return (
    <p className="library-hint" data-warning>
      <Icon name="warning" />
      <span>{tn(P.large, large.length)}</span>
      <Button size="sm" loading={busy} onClick={() => void makeAllSmaller()}>
        {t(S.makeAllSmaller)}
      </Button>
    </p>
  );
}

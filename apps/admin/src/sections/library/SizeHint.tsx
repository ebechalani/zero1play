import { useState } from 'react';
import { Icon } from '@zero1/art';
import type { FileRef, ResourceKind } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Button, formatBytes, useToast } from '@zero1/ui';
import { useWorkspace } from '../../app/context.tsx';
import { useAttempt } from '../../app/errors.ts';
import { canShrink, makeSmaller, type SizeProblem } from './media.ts';
import { S } from './strings.ts';

interface SizeHintProps {
  file: FileRef;
  kind: ResourceKind;
  problem: SizeProblem;
  /** Takes the smaller file in place of the large one. */
  onSmaller(file: FileRef): unknown;
}

const TEXTS = { small: S.tooSmall, big: S.tooBig, heavy: S.tooHeavy };

/** An honest word about a picture that is far too small or too large. A large one can be made smaller right here. */
export function SizeHint({ file, kind, problem, onSmaller }: SizeHintProps) {
  const { t, n, lang, numerals } = useLocale();
  const workspace = useWorkspace();
  const attempt = useAttempt();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const weigh = (bytes: number) => formatBytes(bytes, lang, numerals);
  const onPress = async () => {
    setBusy(true);
    await attempt(async () => {
      const next = await makeSmaller(workspace, file, kind);
      if (!next) return toast.info(t(S.isSmallest));
      await onSmaller(next);
      toast.success(t(S.madeSmaller, { weight: weigh(next.bytes), before: weigh(file.bytes) }));
    });
    setBusy(false);
  };
  return (
    <p className="library-hint" data-warning>
      <Icon name="warning" />
      <span>{t(TEXTS[problem], { size: `${n(file.width ?? 0)} × ${n(file.height ?? 0)}`, weight: weigh(file.bytes) })}</span>
      {problem !== 'small' && canShrink(file) && (
        <Button size="sm" loading={busy} onClick={() => void onPress()}>
          {t(S.makeSmaller)}
        </Button>
      )}
    </p>
  );
}

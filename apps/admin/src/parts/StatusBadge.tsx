import type { Status } from '@zero1/core';
import { useT } from '@zero1/i18n';
import { Badge } from '@zero1/ui';
import { S } from './strings.ts';

const TONES = { draft: 'yellow', published: 'leaf', hidden: 'neutral' } as const;

export function StatusBadge({ status }: { status: Status }) {
  const t = useT();
  return (
    <Badge tone={TONES[status]} dot>
      {t(S[status])}
    </Badge>
  );
}

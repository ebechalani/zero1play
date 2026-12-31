import { useLocale } from '@zero1/i18n';
import { useCurrentRelease } from '../../../app/context.tsx';
import type { Thing } from '../find.ts';
import { P } from '../strings.ts';
import { stagesOf } from './stage.ts';

/** How many of the new things are drafts, wait for the next release, or are out already. */
export function HowFar({ things }: { things: readonly Thing[] }) {
  const { tn } = useLocale();
  const { drafts, ready, out } = stagesOf(things, useCurrentRelease()?.publishedAt);
  return [drafts > 0 && tn(P.arrived, drafts), ready > 0 && tn(P.ready, ready), out > 0 && tn(P.out, out)].filter(Boolean).join('. ');
}

import type { FileRef, Resource } from '@zero1/core';
import { useT } from '@zero1/i18n';
import { useToast } from '@zero1/ui';
import type { Draft } from '../../../parts/useDraft.ts';
import { S as L } from '../strings.ts';
import { S } from './strings.ts';

export type Change = Draft<'resource'>['change'];

/** Changes the main picture of a thing. */
export function usePicture({ image }: Resource, change: Change) {
  const t = useT();
  const toast = useToast();
  return {
    replace(file: FileRef) {
      change({ image: file });
      if (image) toast.info(t(S.wasReplaced), { action: { label: t(L.undo), onAction: () => change({ image }) } });
    },
    /** Puts a smaller copy in its place, unless there is another picture by then. */
    putSmaller: (small: FileRef) => change((now) => (now.image?.hash === image?.hash ? { ...now, image: small } : now)),
  };
}

import { useEffect, useState } from 'react';
import type { ItemKind } from '@zero1/core';
import type { Draft } from '../../parts/useDraft.ts';

/**
 * Some things are of no use without a name or a picture. They are not saved before it is there: the first field that
 * lacks something gets the focus instead. `isAsked` tells when the fields should say so.
 */
export function useNeeds<K extends ItemKind>(draft: Draft<K>, isComplete: boolean): { draft: Draft<K>; isAsked: boolean } {
  const [asked, setAsked] = useState(0);
  useEffect(() => {
    if (asked === 0) return;
    const field = document.querySelector<HTMLElement>('.item-page :is([aria-invalid="true"], [data-needed] button)');
    field?.scrollIntoView({ block: 'center' });
    field?.focus({ preventScroll: true });
  }, [asked]);
  const save = async () => {
    if (isComplete) return draft.save();
    setAsked((before) => before + 1);
    return false;
  };
  return { draft: { ...draft, save }, isAsked: asked > 0 || draft.saved !== undefined };
}

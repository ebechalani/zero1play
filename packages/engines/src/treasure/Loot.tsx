import { Drawing } from '@zero1/art';
import type { Resource } from '@zero1/core';
import { Picture } from '@zero1/engine-sdk';
import { COIN } from './drawings.ts';

/** What is hidden: a picture of the library, or a golden coin. */
export function Loot({ resource, isShadow = false }: { resource: Resource | undefined; isShadow?: boolean }) {
  if (resource) return <Picture resource={resource} silhouette={isShadow} still alt="" className="trs-loot" />;
  return <Drawing svg={COIN} className="trs-loot" data-shadow={isShadow || undefined} />;
}

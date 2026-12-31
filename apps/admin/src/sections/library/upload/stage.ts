import type { Thing } from '../find.ts';

export interface Stages {
  /** Nobody sees them outside of the portal. */
  drafts: number;
  /** Ready, but younger than the newest release. */
  ready: number;
  /** Children have them already. */
  out: number;
}

/** How far new things have come. Hidden ones go nowhere, so nobody counts them. */
export function stagesOf(things: readonly Pick<Thing, 'status' | 'updatedAt'>[], publishedAt = ''): Stages {
  const finished = things.filter(({ status }) => status === 'published');
  const ready = finished.filter(({ updatedAt }) => updatedAt > publishedAt).length;
  return { drafts: things.filter(({ status }) => status === 'draft').length, ready, out: finished.length - ready };
}

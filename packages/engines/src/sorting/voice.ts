import type { LocalizedText, Resource } from '@zero1/core';
import type { StageApi } from '@zero1/engine-sdk';

/** Says the name of a thing or of a basket. Whatever comes later makes it fall silent. */
export function sayName(api: Pick<StageApi, 'say' | 'sayResource'>, what: Resource | LocalizedText | undefined): Promise<unknown> {
  if (!what) return Promise.resolve();
  if ('kind' in what) return api.sayResource(what as Resource);
  return Object.values(what).some(Boolean) ? api.say(what as LocalizedText) : Promise.resolve();
}

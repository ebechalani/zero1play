// Changing many things at once, without ever writing over the work of somebody else.
import { AdminError, type SaveInput } from '@zero1/core';
import type { Workspace } from '../../app/workspace.ts';
import type { Thing } from './find.ts';

export type Content = Pick<Thing, 'data' | 'status' | 'inCore'>;
/** What becomes of a thing. It may be asked again for a newer version, so it changes only what was meant. */
export type Change = (thing: Thing) => Content;

const contentOf = ({ data, status, inCore }: Content): Content => ({ data, status, inCore });
const same = (a: Content, b: Content) => a === b || JSON.stringify(contentOf(a)) === JSON.stringify(contentOf(b));

/** The things with these ids, as they are now. Those that are gone are left out. */
export const thingsOf = (workspace: Workspace, ids: Iterable<string>): Thing[] =>
  [...ids].flatMap((id) => {
    const thing = workspace.item('resource', id);
    return thing ? [thing] : [];
  });

/** The server takes this many at once, all or nothing. */
const AT_ONCE = 1000;

/** Saves the change of every thing that still exists. Returns the new versions of those that really became different. */
export async function changeThings(workspace: Workspace, ids: readonly string[], change: Change): Promise<Thing[]> {
  const inputs = (part: readonly string[]) =>
    thingsOf(workspace, part).flatMap((thing): SaveInput[] => {
      const next = change(thing);
      return same(next, thing) ? [] : [{ kind: 'resource', id: thing.id, ...contentOf(next), baseVersion: thing.version }];
    });
  const saved: Thing[] = [];
  for (let from = 0; from < ids.length; from += AT_ONCE) {
    const part = ids.slice(from, from + AT_ONCE);
    try {
      saved.push(...((await workspace.saveMany(inputs(part))) as Thing[]));
    } catch (error) {
      if (!(error instanceof AdminError) || error.code !== 'conflict') throw error;
      // Somebody was faster. The same change goes on top of their version.
      await workspace.load();
      saved.push(...((await workspace.saveMany(inputs(part))) as Thing[]));
    }
  }
  return saved;
}

/** Brings back what things were before, unless they were changed again since then. */
export function undoChange(workspace: Workspace, before: readonly Thing[], after: readonly Thing[]): Promise<Thing[]> {
  const old = new Map(before.map((thing) => [thing.id, thing]));
  const made = new Map(after.map((thing) => [thing.id, thing.version]));
  return changeThings(workspace, [...made.keys()], (thing) => (thing.version === made.get(thing.id) ? old.get(thing.id)! : thing));
}

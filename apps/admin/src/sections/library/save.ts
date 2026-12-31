// Changing many things at once, without ever writing over the work of somebody else.
import type { Workspace } from '../../app/workspace.ts';
import { changeItems, undoItems, type Changed as ChangedItems, type Edit } from '../../parts/change-items.ts';
import type { Thing } from './find.ts';

/** What becomes of a thing. It may be asked again for a newer version, so it changes only what was meant. */
export type Change = Edit<'resource'>;
export type Changed = ChangedItems<'resource'>;

/** The things with these ids, as they are now. Those that are gone are left out. */
export const thingsOf = (workspace: Workspace, ids: Iterable<string>): Thing[] =>
  [...ids].flatMap((id) => {
    const thing = workspace.item('resource', id);
    return thing ? [thing] : [];
  });

/** Saves the change of every thing that still exists. */
export const changeThings = (workspace: Workspace, ids: readonly string[], change: Change): Promise<Changed> => changeItems(workspace, 'resource', ids, change);

/** Brings back what things were before, unless they were changed again since then. */
export const undoChange = (workspace: Workspace, changed: Changed): Promise<Changed> => undoItems(workspace, 'resource', changed);

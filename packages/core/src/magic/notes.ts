import { LANGS } from '../lang.ts';
import type { Resource, ResourceNote } from '../schema/index.ts';
import { overlay } from './texts.ts';

/**
 * A resource as this teacher sees it. Names from the note win, because the
 * teacher chose them. Facts only fill gaps, so a fact that Zero1 publishes later
 * replaces the teacher's. Returns the resource itself when nothing changes.
 */
export function applyNotes(resource: Resource, note: ResourceNote | null | undefined): Resource {
  if (!note) return resource;
  const name = overlay(resource.name, note.name);
  const added = Object.entries(note.attributes).filter(([id, value]) => value.trim() && !resource.attributes[id]?.trim());

  const renamed = LANGS.some((lang) => name[lang] !== resource.name[lang]);
  if (!renamed && added.length === 0) return resource;
  return { ...resource, name, attributes: { ...resource.attributes, ...Object.fromEntries(added) } };
}

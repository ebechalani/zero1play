import { zFileRef, type FileRef } from '../schema/index.ts';

const isObject = (value: unknown): value is object => typeof value === 'object' && value !== null;
const isFileRef = (value: object): value is FileRef => 'hash' in value && zFileRef.safeParse(value).success;

/** Every file that is mentioned anywhere in a document, once. */
export function filesIn(document: unknown): FileRef[] {
  const found = new Map<string, FileRef>();
  const visit = (value: unknown): void => {
    if (!isObject(value)) return;
    if (isFileRef(value)) found.set(value.hash, value);
    else Object.values(value).forEach(visit);
  };
  visit(document);
  return [...found.values()];
}

/**
 * A copy of a document in which every mention of a file went through `change`.
 * Null takes the mention out. Parse the result again, because a field without a
 * file may have a default.
 */
export function changeFiles(document: unknown, change: (file: FileRef) => FileRef | null): unknown {
  if (!isObject(document)) return document;
  if (isFileRef(document)) return change(document) ?? undefined;
  const isKept = (value: unknown) => value !== undefined;
  if (Array.isArray(document)) return document.map((item) => changeFiles(item, change)).filter(isKept);
  return Object.fromEntries(
    Object.entries(document)
      .map(([key, value]) => [key, changeFiles(value, change)] as const)
      .filter(([, value]) => isKept(value)),
  );
}

// A server in memory and the providers around a screen. Used by tests only.
import type { ReactNode } from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { AdminError, sha256, zActivity, zResource, type AdminBackend, type AdminItem, type ItemKind, type PublishedRelease, type SaveInput } from '@zero1/core';
import { ENGINES } from '@zero1/engines/logic.ts';
import { LocaleProvider } from '@zero1/i18n';
import { UiProvider } from '@zero1/ui';
import { PortalProvider } from './app/context.tsx';
import { createWorkspace, type Workspace } from './app/workspace.ts';

const TIME = '2026-01-01T00:00:00.000Z';
export const words = (word: string) => ({ en: word, fr: word, ar: word });
const input = (kind: ItemKind, data: { id: string }): SaveInput => ({ kind, id: data.id, data, status: 'draft', inCore: true, baseVersion: null }) as SaveInput;
export const picture = (id: string, more: object = {}): SaveInput<'resource'> =>
  input('resource', zResource.parse({ id, version: 1, kind: 'object', name: words(id), category: 'toys', createdAt: TIME, updatedAt: TIME, ...more })) as SaveInput<'resource'>;
export const game = (id: string, items: string[], more: object = {}): SaveInput<'activity'> =>
  input('activity', zActivity.parse({ schema: 1, id, version: 1, engine: { id: 'memory', version: '1.0.0' }, title: words(id), config: { items, levels: { 1: { pairs: 2 } } }, createdAt: TIME, updatedAt: TIME, ...more })) as SaveInput<'activity'>;

/** Behaves like the real servers: versions, conflicts, all or nothing. */
export function createMemoryBackend(): AdminBackend & { files: Map<string, Uint8Array> } {
  const history = new Map<string, AdminItem[]>();
  const gone = new Set<string>();
  const files = new Map<string, Uint8Array>();
  const releases: PublishedRelease[] = [];
  const key = (kind: string, id: string) => `${kind}/${id}`;
  const newest = (kind: string, id: string) => (gone.has(key(kind, id)) ? undefined : history.get(key(kind, id))?.at(-1));
  const live = () => [...history.keys()].filter((name) => !gone.has(name)).map((name) => history.get(name)!.at(-1)!);
  const unused = (): never => {
    throw new Error('Not part of the memory backend');
  };
  const put = ({ kind, id, data, status, inCore }: Omit<SaveInput, 'baseVersion'>): AdminItem => {
    const before = history.get(key(kind, id)) ?? [];
    const item = { kind, id, data, status, inCore, version: before.length + 1, updatedAt: new Date(Date.parse(TIME) + before.length * 1000).toISOString(), updatedBy: 'One' } as AdminItem;
    history.set(key(kind, id), [...before, item]);
    gone.delete(key(kind, id));
    return item;
  };
  const saveMany = async (inputs: SaveInput[]) => {
    for (const { kind, id, baseVersion } of inputs) if ((newest(kind, id)?.version ?? null) !== baseVersion) throw new AdminError('conflict', `${kind} ${id}`);
    return inputs.map(put);
  };
  return {
    kind: 'demo',
    files,
    currentUser: async () => ({ id: 'a1', email: 'one@example.test', name: 'One' }),
    signIn: unused,
    submitCode: unused,
    signOut: async () => {},
    list: async (kind) => live().filter((item) => item.kind === kind) as never,
    listAll: async () => live(),
    save: async (one) => (await saveMany([one as SaveInput]))[0] as never,
    saveMany,
    async remove(kind, id) {
      if (!newest(kind, id)) throw new AdminError('not-found', id);
      gone.add(key(kind, id));
    },
    removed: async () => [],
    history: async (kind, id) => (history.get(key(kind, id)) ?? []).map((item) => ({ version: item.version, status: item.status, savedAt: item.updatedAt, savedBy: item.updatedBy, data: item.data })).toReversed(),
    async restore(kind, id, version) {
      const item = history.get(key(kind, id))?.[version - 1];
      if (!item) throw new AdminError('not-found', id);
      return put(item);
    },
    async uploadFile(bytes, mime, name) {
      const hash = await sha256(bytes);
      files.set(hash, bytes);
      return { hash, mime, bytes: bytes.length, name };
    },
    fileUrl: (file) => `http://content.test/files/${file.hash}`,
    previewRelease: unused,
    publish: unused,
    releases: async () => releases,
    restoreRelease: unused,
    createPreview: unused,
    audit: async () => [],
    storage: async () => ({ files: files.size, bytes: 0, byType: {} }),
  };
}

export async function openWorkspace(inputs: SaveInput[] = []): Promise<Workspace> {
  const backend = createMemoryBackend();
  await backend.saveMany(inputs);
  const workspace = createWorkspace(backend, ENGINES);
  await workspace.load();
  return workspace;
}

/** Shows a part of the portal the way the app does. */
export const show = (part: ReactNode, workspace: Workspace, { path = '/' } = {}) =>
  render(
    <LocaleProvider lang="en">
      <UiProvider>
        <PortalProvider workspace={workspace} user={{ id: 'a1', email: 'one@example.test', name: 'One' }} signOut={async () => {}}>
          <MemoryRouter initialEntries={[path]}>{part}</MemoryRouter>
        </PortalProvider>
      </UiProvider>
    </LocaleProvider>,
  );

// The side of the inspector that pages talk to.
import { useEffect, useState } from 'react';
import type { AdminItem, ItemKind, PackItem } from '@zero1/core';
import { useStore } from 'zustand';
import { createStore, type StoreApi } from 'zustand/vanilla';
import { useWorkspace } from '../../../app/context.tsx';
import type { Workspace } from '../../../app/workspace.ts';
import type { Check, Key, PackContent } from './inspect.ts';
import type { Answer, Question } from './worker.ts';

export { isFine, type Check, type PackContent } from './inspect.ts';

interface Checks {
  /** By the id of the activity. One that is not there was not looked at yet. */
  checks: ReadonlyMap<string, Check>;
  isDone: boolean;
}
interface InspectorClient {
  checks: StoreApi<Checks>;
  packContent(pack: PackItem | null): Promise<PackContent>;
}

function connect(workspace: Workspace): InspectorClient {
  // Vite finds the worker by this exact expression.
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  const ask = (question: Question) => worker.postMessage(question);
  const checks = createStore<Checks>(() => ({ checks: new Map(), isDone: false }));
  const waiting = new Map<number, (content: PackContent) => void>();
  let sent: ReadonlyMap<ItemKind, ReadonlyMap<string, AdminItem>> = new Map();
  let keys = 0;

  const tellNews = () => {
    const { items } = workspace.getState();
    const changed: AdminItem[] = [];
    const gone: Key[] = [];
    for (const [kind, now] of items) {
      const before = sent.get(kind);
      if (now === before) continue;
      for (const item of now.values()) if (before?.get(item.id) !== item) changed.push(item);
      for (const id of before?.keys() ?? []) if (!now.has(id)) gone.push({ kind, id });
    }
    sent = items;
    if (changed.length + gone.length === 0) return;
    checks.setState({ isDone: false });
    ask({ type: 'update', changed, gone });
  };
  worker.addEventListener('message', ({ data }: MessageEvent<Answer>) => {
    if (data.type === 'pack') {
      waiting.get(data.key)?.(data.content);
      waiting.delete(data.key);
      return;
    }
    checks.setState((state) => ({ checks: new Map([...state.checks, ...data.checks]), isDone: data.isDone }));
  });
  tellNews();
  workspace.subscribe(tellNews);
  return {
    checks,
    packContent: (pack) =>
      new Promise((resolve) => {
        waiting.set(++keys, resolve);
        ask({ type: 'pack', key: keys, pack });
      }),
  };
}

const clients = new WeakMap<Workspace, InspectorClient>();
function useInspector(): InspectorClient {
  const workspace = useWorkspace();
  let client = clients.get(workspace);
  if (!client) clients.set(workspace, (client = connect(workspace)));
  return client;
}

/** What is not right yet in the saved activities. It fills up in the background. */
export const useChecks = (): Checks => useStore(useInspector().checks);

/** What a pack brings, or the whole starter collection for `null`. The last answer stays until the next one is here. */
export function usePackContent(pack: PackItem | null): { content: PackContent | undefined; isCurrent: boolean } {
  const inspector = useInspector();
  const items = useStore(useWorkspace(), (state) => state.items);
  // Names and colours change nothing about the content.
  const question = JSON.stringify(pack && [pack.id, pack.coverId, pack.resourceIds, pack.activityIds, pack.sequenceIds, pack.missionIds]);
  const [answer, setAnswer] = useState<{ content: PackContent; question: string; items: unknown }>();
  useEffect(() => {
    let isWanted = true;
    void inspector.packContent(pack).then((content) => isWanted && setAnswer({ content, question, items }));
    return () => void (isWanted = false);
  }, [inspector, question, items]);
  return { content: answer?.content, isCurrent: answer?.question === question && answer.items === items };
}

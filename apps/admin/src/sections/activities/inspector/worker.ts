import type { AdminItem, PackItem } from '@zero1/core';
import { ENGINES } from '@zero1/engines/logic.ts';
import { createInspector, type Check, type Key, type PackContent } from './inspect.ts';

export type Question = { type: 'update'; changed: AdminItem[]; gone: Key[] } | { type: 'pack'; key: number; pack: PackItem | null };
/** `null` as a pack stands for what every app has from the start. */
export type Answer = { type: 'checks'; checks: [id: string, check: Check][]; isDone: boolean } | { type: 'pack'; key: number; content: PackContent };

const AT_ONCE_MS = 120;
const inspector = createInspector(ENGINES);
const answer = (message: Answer) => postMessage(message);
let round = 0;

/** In portions, so that questions about packs are answered in between. */
async function checkAll() {
  const mine = ++round;
  let checks: [string, Check][] = [];
  let since = performance.now();
  for (const id of inspector.activityIds()) {
    checks.push([id, inspector.check(id)]);
    if (performance.now() - since < AT_ONCE_MS) continue;
    answer({ type: 'checks', checks, isDone: false });
    await new Promise((resolve) => setTimeout(resolve));
    if (mine !== round) return;
    checks = [];
    since = performance.now();
  }
  answer({ type: 'checks', checks, isDone: true });
}

addEventListener('message', ({ data }: MessageEvent<Question>) => {
  if (data.type === 'pack') return answer({ type: 'pack', key: data.key, content: data.pack ? inspector.packContent(data.pack) : inspector.coreContent() });
  inspector.update(data.changed, data.gone);
  void checkAll();
});

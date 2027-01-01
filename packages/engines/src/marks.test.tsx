// @vitest-environment happy-dom
// @vitest-environment-options { "url": "http://localhost/?marks=0" }
// Arabic can be read without vowel marks: a grown-up may switch them off, and some browsers put them in the wrong places.
// So everything that a game shows goes through `t`, also the words of its rounds. Here one game of every template opens,
// and its worksheet with the answers.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { CATALOG, starterItems } from '@zero1/content';
import { pictureName } from '@zero1/content/resources/define.ts';
import { CORE_RESOURCES, PACK_RESOURCES } from '@zero1/content/resources/index.ts';
import { withoutMarks, type Activity, type EngineRegistry, type FileRef, type Resource } from '@zero1/core';
import { createDemoLibrary } from '@zero1/engine-sdk/harness/demoLibrary.ts';
import { StageHarness } from '@zero1/engine-sdk/harness/StageHarness.tsx';
import { H } from '@zero1/engine-sdk/harness/strings.ts';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ENGINES } from './logic.ts';
import { loadEngineView } from './views.ts';

const engines: EngineRegistry = ENGINES;
const file = (name: string): FileRef => ({ hash: Buffer.from(name.padEnd(32, '-')).toString('hex').slice(0, 64), mime: 'image/svg+xml', bytes: 1000 });
const pictures = [...CORE_RESOURCES, ...Object.values(PACK_RESOURCES).flat()].flatMap((seed) => pictureName(seed) ?? []);
const items = starterItems({ files: new Map(pictures.map((name) => [name, file(name)])), engines, now: '2026-01-01T00:00:00.000Z' });
const activities = items.flatMap(({ kind, data }) => (kind === 'activity' ? [data as Activity] : []));
const library = createDemoLibrary(items.flatMap(({ kind, data }) => (kind === 'resource' ? [data as Resource] : [])), { catalog: CATALOG });

beforeEach(() => {
  // Nothing has a size here, and games wait for theirs. They also ask a canvas how wide their words are.
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(900);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(620);
  const pen = {
    get: (_: object, name: string) => (text: string) =>
      name === 'measureText' ? { width: text.length * 50, actualBoundingBoxAscent: 70, actualBoundingBoxDescent: 20 } : { data: [], addColorStop() {} },
    set: () => true,
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(new Proxy({}, pen) as never);
  vi.stubGlobal('Path2D', class {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** What eyes see. Somebody who hears the page is better off with the marks. */
function shown(): string {
  const page = screen.getByRole('main').cloneNode(true) as HTMLElement;
  for (const heard of page.querySelectorAll('.sr-only')) heard.remove();
  return page.textContent;
}

it('shows no vowel marks where nobody wants them, in any game and on any worksheet', { timeout: 300_000 }, async () => {
  const games = new Map(activities.map((activity) => [activity.templateId ?? activity.id, activity]));
  expect(games.size).toBeGreaterThan(190);
  const marked: string[] = [];
  for (const { id, engine, config } of games.values()) {
    const view = await loadEngineView(engine.id);
    const logic = engines[engine.id];
    const look = (where: string) => {
      const text = shown();
      expect(text.length, `${id}, ${where}`).toBeGreaterThan(5);
      if (text !== withoutMarks(text)) marked.push(`${id}, ${where}: ${text}`);
    };
    await act(async () => render(<StageHarness view={view} logic={logic} config={config} resources={library} lang="ar" difficulty={2} />));
    look('on the screen');
    if (view.Worksheet && logic.printable?.(config) !== false) {
      await act(async () => fireEvent.click(screen.getByRole('button', { name: withoutMarks(H.answers.ar) })));
      look('on paper');
    }
    cleanup();
  }
  expect(marked).toEqual([]);
});

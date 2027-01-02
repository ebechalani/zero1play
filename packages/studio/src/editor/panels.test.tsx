// @vitest-environment happy-dom
import { cleanup, render, screen, within } from '@testing-library/react';
import { createActivity } from '@zero1/core';
import { ENGINES } from '@zero1/engines/logic.ts';
import { afterEach, describe, expect, it } from 'vitest';
import { contentLibrary } from '../demo/content.ts';
import { StudioDemo } from '../demo/world.tsx';
import { EditorContext, type Editing } from './context.ts';
import { openDraft } from './draft.ts';
import { GamePanel } from './GamePanel.tsx';
import { Preview } from './Preview.tsx';
import { RulesPanel } from './RulesPanel.tsx';

afterEach(cleanup);

/** What a teacher can choose for a game: the names of everything in these parts of the editor. */
function choices(templateId: string) {
  const library = contentLibrary();
  const template = library.catalog.templates.find(({ id }) => id === templateId)!;
  const engine = ENGINES[template.engineId as keyof typeof ENGINES];
  const activity = createActivity({ engine, template, resources: [], catalog: library.catalog, lang: 'en', now: '2026-01-01T00:00:00.000Z', id: 'demo' });
  // With a problem nothing is played, and the bar above the game is there all the same.
  const issues = [{ level: 'error', code: 'test', message: { en: 'Not yet' } }];
  const nothing = () => {};
  const editing = { ...openDraft(activity, ENGINES).draft!, library, issues, lang: 'en', level: 1, setLevel: nothing, setLang: nothing, change: nothing, setConfig: nothing };
  const { container } = render(
    <StudioDemo library={library}>
      <EditorContext value={editing as unknown as Editing}>
        <section aria-label="settings">
          <GamePanel />
          <RulesPanel />
        </section>
        <Preview target={null} small={false} />
      </EditorContext>
    </StudioDemo>,
  );
  const preview = screen.getByRole('region', { name: 'Preview of the game' });
  return { settings: container.textContent!, canChooseLevel: within(preview).queryByRole('radio', { name: 'Hard' }) !== null };
}

describe('the settings of a game', () => {
  it('leave out what changes nothing on a page to write on', () => {
    const { settings, canChooseLevel } = choices('write-freely');
    for (const name of ['How hard is it?', 'Children start with', 'Suit each child', 'Tries in each round', 'Hints']) expect.soft(settings).not.toContain(name);
    expect(canChooseLevel).toBe(false);
  });
  it('promise no values where the levels are fixed, and no judgement where nothing can be wrong', () => {
    const { settings, canChooseLevel } = choices('press-any-key');
    expect(settings).toContain('Children start with');
    for (const name of ['How hard is it?', 'Suit each child']) expect.soft(settings).not.toContain(name);
    expect(canChooseLevel).toBe(true);
  });
  it('are all there for a game with questions', () => {
    const { settings, canChooseLevel } = choices('rocket-sums');
    for (const name of ['How hard is it?', 'Children start with', 'Suit each child', 'Tries in each round', 'Hints']) expect.soft(settings).toContain(name);
    expect(canChooseLevel).toBe(true);
  });
});

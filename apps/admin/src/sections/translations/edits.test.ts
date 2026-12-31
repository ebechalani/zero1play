import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Lang, LocalizedText } from '@zero1/core';
import type { Phrase } from '@zero1/i18n';
import type { Workspace } from '../../app/workspace.ts';
import { openWorkspace } from '../../test-kit.tsx';
import { createEdits, type Edits } from './edits.ts';

const play: Phrase = { id: 'app.play', en: 'Play', fr: 'Jouer', ar: 'اِلْعَبْ' };
const hello: Phrase = { id: 'app.hello', en: 'Hello, {name}!', fr: 'Bonjour, {name} !', ar: 'مَرْحَبًا يَا {name}!' };

let workspace: Workspace;
let edits: Edits;
const saved = (id: string) => {
  const item = workspace.item('translation', id);
  return item && [item.status, item.data.text];
};
/** Types a text and leaves the field. */
const write = (phrase: Phrase, lang: Lang, ...texts: string[]) => {
  for (const text of texts) edits.write(phrase, lang, text);
  edits.close();
};

beforeEach(async () => {
  workspace = await openWorkspace([]);
  edits = createEdits(workspace);
});
afterEach(() => void vi.useRealTimers());

describe('typing into a text of the app', () => {
  it('saves everything together, a moment after the last key', async () => {
    vi.useFakeTimers();
    const saveMany = vi.spyOn(workspace, 'saveMany');
    write(play, 'en', 'G', 'Go');
    write(play, 'fr', 'Vas-y');
    write(hello, 'en', 'Hi {name}!');
    await vi.advanceTimersByTimeAsync(500);
    expect(saveMany).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(600);
    expect(saveMany).toHaveBeenCalledTimes(1);
    expect(saved('app.play')).toEqual(['published', { en: 'Go', fr: 'Vas-y' }]);
    expect(saved('app.hello')).toEqual(['published', { en: 'Hi {name}!' }]);
    expect(edits.getState().typed.size).toBe(0);
  });

  it('keeps what lacks something, and saves the rest', async () => {
    write(hello, 'en', 'Hi!');
    write(play, 'en', 'Go');
    await edits.save();
    expect(saved('app.hello')).toBeUndefined();
    expect(saved('app.play')).toEqual(['published', { en: 'Go' }]);
    expect([...edits.getState().typed.keys()]).toEqual(['app.hello:en']);
    write(hello, 'en', 'Hi {name}!');
    await edits.save();
    expect(saved('app.hello')).toEqual(['published', { en: 'Hi {name}!' }]);
  });

  it('puts the original back when the field is empty or says the same', async () => {
    write(play, 'en', 'Go');
    write(play, 'fr', 'Vas-y');
    await edits.save();
    write(play, 'en', '  ');
    await edits.save();
    expect(saved('app.play')).toEqual(['published', { fr: 'Vas-y' }]);
    write(play, 'fr', 'Jouer');
    await edits.save();
    // Hidden and not deleted, with the words that it had: lists of changes still have a name for it.
    expect(saved('app.play')).toEqual(['hidden', { fr: 'Vas-y' }]);
    write(play, 'en', 'Start');
    await edits.save();
    expect(saved('app.play')).toEqual(['published', { en: 'Start' }]);
  });

  it('writes on top of what somebody else has saved in the meantime', async () => {
    await workspace.backend.save({ kind: 'translation', id: 'app.play', data: { id: 'app.play', text: { ar: 'هَيَّا', en: 'Start' } }, status: 'published', inCore: true, baseVersion: null });
    write(play, 'en', 'Go');
    await edits.save();
    expect(edits.getState().problem).toBeNull();
    expect(saved('app.play')).toEqual(['published', { ar: 'هَيَّا', en: 'Go' }]);
  });

  /** The other owner saves something, and nobody here has heard of it yet. */
  const byOther = (id: string, text: LocalizedText) =>
    workspace.backend.save({ kind: 'translation', id, data: { id, text }, status: 'published', inCore: true, baseVersion: workspace.item('translation', id)?.version ?? null });

  it('tells what somebody else has written there in the meantime, and brings it back', async () => {
    edits.tellLost = vi.fn();
    write(play, 'en', 'Go');
    write(play, 'fr', 'Vas-y');
    await byOther('app.play', { ar: 'هَيَّا', en: 'Start' });
    await edits.save();
    expect(saved('app.play')).toEqual(['published', { ar: 'هَيَّا', en: 'Go', fr: 'Vas-y' }]);
    expect(vi.mocked(edits.tellLost).mock.calls).toEqual([[[expect.objectContaining({ phrase: play, lang: 'en', text: 'Start' })]]]);
    // Going back step by step leads to their words as well, and not to what stood there before them.
    expect([edits.undo()?.lang, edits.undo()?.text]).toEqual(['fr', 'Start']);
    await edits.save();
    expect(saved('app.play')).toEqual(['published', { ar: 'هَيَّا', en: 'Start' }]);
    expect(edits.tellLost).toHaveBeenCalledOnce();
  });

  it('never takes the own words for those of somebody else', async () => {
    edits.tellLost = vi.fn();
    write(play, 'en', 'Go');
    const saving = edits.save();
    write(play, 'en', 'Go on');
    await saving;
    write(play, 'en', 'Go on!');
    await edits.save();
    expect(saved('app.play')).toEqual(['published', { en: 'Go on!' }]);
    expect(edits.tellLost).not.toHaveBeenCalled();
  });

  it('leaves alone what somebody typed and took back', async () => {
    edits.tellLost = vi.fn();
    write(play, 'en', 'Pla', 'Play');
    await byOther('app.play', { en: 'Start' });
    await workspace.load();
    await edits.save();
    expect(saved('app.play')).toEqual(['published', { en: 'Start' }]);
    expect(edits.tellLost).not.toHaveBeenCalled();
  });

  it('tells when it cannot be saved, and keeps the words for another try', async () => {
    const saveMany = vi.spyOn(workspace, 'saveMany').mockRejectedValue(new Error('offline'));
    edits.warn = vi.fn(() => () => {});
    write(play, 'en', 'Go');
    await edits.save();
    expect(edits.warn).toHaveBeenCalledTimes(1);
    expect(edits.ownOf('app.play')).toEqual({ en: 'Go' });
    saveMany.mockRestore();
    await edits.save();
    expect([edits.getState().problem, saved('app.play')]).toEqual([null, ['published', { en: 'Go' }]]);
  });
});

describe('taking it back', () => {
  it('goes back field by field', async () => {
    write(play, 'en', 'G', 'Go');
    write(play, 'fr', 'Vas-y');
    write(play, 'en', 'Start');
    await edits.save();
    expect([edits.undo()?.text, edits.ownOf('app.play')]).toEqual(['Go', { en: 'Go', fr: 'Vas-y' }]);
    expect([edits.undo()?.lang, edits.ownOf('app.play')]).toEqual(['fr', { en: 'Go' }]);
    expect([edits.undo()?.text, edits.ownOf('app.play')]).toEqual(['', {}]);
    expect(edits.undo()).toBeUndefined();
    await edits.save();
    expect(saved('app.play')?.[0]).toBe('hidden');
  });

  it('never leads to something half finished', () => {
    write(hello, 'en', 'Hi!');
    write(hello, 'en', 'Hi {name}!');
    expect([edits.undo()?.text, edits.ownOf('app.hello'), edits.getState().steps]).toEqual(['', {}, []]);
  });

  it('has nothing to do when somebody thought better of it', () => {
    write(play, 'en', 'G', 'Go', 'Play');
    write(hello, 'en', 'Hi');
    edits.dropIncomplete();
    expect([edits.getState().typed.size, edits.getState().steps]).toEqual([1, []]);
  });
});

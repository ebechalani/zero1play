import { useEffect } from 'react';
import type { Autosave } from '../autosave.ts';
import type { History } from '../history.ts';

/** Save, undo and redo from the keyboard. Text fields undo letters by themselves. `paused` while something else fills the screen. */
export function useKeys(history: Pick<History<unknown>, 'undo' | 'redo'>, save: Pick<Autosave<unknown>, 'flush'>, paused: boolean): void {
  useEffect(() => {
    if (paused) return;
    const press = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key === 's') {
        event.preventDefault();
        void save.flush();
        return;
      }
      if (key !== 'z' && key !== 'y') return;
      if ((event.target as Element).closest?.('input:not([type="checkbox"], [type="radio"], [type="range"]), textarea, dialog')) return;
      event.preventDefault();
      if (key === 'y' || event.shiftKey) history.redo();
      else history.undo();
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, [history, save, paused]);
}

import { useEffect } from 'react';

interface FileDrag {
  /** Comes again and again as long as files are held. `isTaken`: something on the page under the pointer takes files itself. */
  over(event: DragEvent, isTaken: boolean): void;
  leave(): void;
  drop(event: DragEvent): void;
}

/** Follows files that are held over the window. If nobody did, the browser would leave the portal and show the file. */
export function followFiles({ over, leave, drop }: FileDrag): () => void {
  const events = new AbortController();
  const on = (name: 'dragenter' | 'dragover' | 'dragleave' | 'drop', act: (event: DragEvent, isTaken: boolean) => void) =>
    window.addEventListener(
      name,
      (event) => {
        if (!event.dataTransfer?.types.includes('Files')) return;
        const isTaken = event.defaultPrevented;
        event.preventDefault();
        act(event, isTaken);
      },
      { signal: events.signal },
    );
  on('dragenter', over);
  on('dragover', over);
  // Leaving the window has no place where it goes to.
  on('dragleave', (event) => event.relatedTarget === null && leave());
  on('drop', drop);
  return () => events.abort();
}

/**
 * For a page with places for files: while one is held over the window they light up, and a file
 * that misses them changes nothing. Whatever was typed on the page is safe.
 */
export function useFilePlaces() {
  useEffect(() => {
    const show = (isOver: boolean) => void document.documentElement.toggleAttribute('data-file-over', isOver);
    const stop = followFiles({
      over(event, isTaken) {
        show(true);
        event.dataTransfer!.dropEffect = isTaken ? 'copy' : 'none';
      },
      leave: () => show(false),
      drop: () => show(false),
    });
    return () => {
      stop();
      show(false);
    };
  }, []);
}

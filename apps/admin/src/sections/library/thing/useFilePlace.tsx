import { useRef, useState, type DragEvent, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import type { FileRef } from '@zero1/core';
import { useArrival } from './arrivals.ts';
import { useTakeFile, type Family } from './useTakeFile.ts';

const ACCEPT: Record<Family, string> = {
  image: 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml',
  audio: 'audio/*,.m4a,.weba',
  video: 'video/mp4,video/webm',
  application: '.json,application/json',
};

interface FilePlace {
  /** Opens the window in which a file is chosen. */
  choose(): void;
  isBusy: boolean;
  /** For the element on which files can be dropped. */
  drop: { 'data-takes': Family; 'data-over': true | undefined; onDragOver(event: DragEvent): void; onDragLeave(event: DragEvent): void; onDrop(event: DragEvent): void };
  /** Belongs somewhere near it. It cannot be seen. */
  input: ReactNode;
}

/** Makes something on the page a place for a file, chosen or dropped. */
export function useFilePlace(family: Family, label: string, onFile: (file: FileRef) => void): FilePlace {
  const take = useTakeFile();
  const element = useRef<HTMLInputElement>(null);
  const [isOver, setIsOver] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const work = useRef(Promise.resolve());
  useArrival(isBusy, () => work.current);
  const bring = (source: File | undefined) => {
    if (!source || isBusy) return;
    setIsBusy(true);
    work.current = take(source, family, () => bring(source)).then((file) =>
      // At once, because somebody may be waiting to save the thing together with this file.
      flushSync(() => {
        setIsBusy(false);
        if (file) onFile(file);
      }),
    );
  };
  return {
    choose: () => element.current?.click(),
    isBusy,
    drop: {
      'data-takes': family,
      'data-over': isOver || undefined,
      onDragOver(event) {
        event.preventDefault();
        setIsOver(true);
      },
      onDragLeave: (event) => !event.currentTarget.contains(event.relatedTarget as Node | null) && setIsOver(false),
      onDrop(event) {
        event.preventDefault();
        setIsOver(false);
        bring(event.dataTransfer.files[0]);
      },
    },
    input: (
      <input
        ref={element}
        type="file"
        hidden
        accept={ACCEPT[family]}
        aria-label={label}
        onChange={(event) => {
          bring(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
    ),
  };
}

import type { ReactNode } from 'react';
import { Icon, type IconName } from '@zero1/art';
import type { FileRef } from '@zero1/core';
import { useT } from '@zero1/i18n';
import { cx, Spinner } from '@zero1/ui';
import { S } from './strings.ts';
import { useFilePlace } from './useFilePlace.tsx';
import type { Family } from './useTakeFile.ts';

interface SlotProps {
  family: Family;
  /** What pressing it does, for screen readers. */
  label: string;
  onFile(file: FileRef): void;
  className?: string;
  children: ReactNode;
}

/** A place for one file. Press it to choose one, or drop one on it. */
export function Slot({ family, label, onFile, className, children }: SlotProps) {
  const { choose, isBusy, drop, input } = useFilePlace(family, label, onFile);
  return (
    <>
      <button type="button" className={cx('library-slot', className)} aria-label={label} aria-busy={isBusy || undefined} onClick={choose} {...drop}>
        {children}
        {isBusy && <Spinner />}
      </button>
      {input}
    </>
  );
}

/** Where the picture will be, as long as there is none. */
export function EmptyPicture({ icon, onFile }: { icon: IconName; onFile(file: FileRef): void }) {
  const t = useT();
  return (
    <div data-gap="file">
      <Slot family="image" label={t(S.addPicture)} onFile={onFile} className="library-looks-empty">
        <Icon name={icon} />
        <strong>{t(S.addPicture)}</strong>
        <span>{t(S.addPictureText)}</span>
      </Slot>
    </div>
  );
}

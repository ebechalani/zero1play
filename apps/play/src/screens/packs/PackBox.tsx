import { useState, type CSSProperties, type MouseEvent } from 'react';
import { Icon, Img, type IconName } from '@zero1/art';
import { contentPaths, type PackSummary } from '@zero1/core';
import { useFileUrl } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { cx, ProgressBar } from '@zero1/ui';
import type { PackState, ShelfPack } from './shelf.ts';
import { K } from './strings.ts';

/** Where new content comes from. Empty in a copy without a library on the internet. */
const CONTENT_URL: string = (import.meta.env.VITE_CONTENT_URL ?? '').replace(/\/+$/, '');

export const STATES: Record<PackState, { icon: IconName; label: (typeof K)[keyof typeof K] }> = {
  ready: { icon: 'check', label: K.stateReady },
  update: { icon: 'update', label: K.stateUpdate },
  new: { icon: 'star', label: K.stateNew },
  loading: { icon: 'download', label: K.stateLoading },
  paused: { icon: 'pause', label: K.statePaused },
  'too-new': { icon: 'lock', label: K.stateTooNew },
};

/** The picture of a pack. Before a pack is installed, it comes from the library on the internet. */
export function PackCover({ summary, className }: { summary: PackSummary; className?: string }) {
  const { cover } = summary;
  const { url, missing } = useFileUrl(cover);
  const [broken, setBroken] = useState(false);
  const src = url ?? (missing && cover && CONTENT_URL ? `${CONTENT_URL}/${contentPaths.file(cover.hash)}` : undefined);
  return (
    <span className={cx('pack-cover', className)}>
      {src && !broken ? <Img src={src} alt="" onError={() => setBroken(true)} /> : cover && !missing && !broken ? null : <Icon name="packs" />}
    </span>
  );
}

export interface PackBoxProps {
  pack: Pick<ShelfPack, 'summary' | 'state'>;
  /** 0 to 1 while it is being downloaded. */
  progress?: number;
  onOpen?(event: MouseEvent<HTMLButtonElement>): void;
  className?: string;
}

/** A toy box with the first picture of the pack looking out of a round window. */
export function PackBox({ pack: { summary, state }, progress, onOpen, className }: PackBoxProps) {
  const { t } = useLocale();
  const { icon, label } = STATES[state];
  const box = { className: cx('pack-box', className), 'data-state': state, style: { '--pack': summary.color } as CSSProperties };
  const content = (
    <>
      <span className="pack-lid" />
      <span className="pack-front">
        <span className="pack-window">
          <PackCover summary={summary} />
        </span>
        <span className="pack-name">{t(summary.name)}</span>
        {progress !== undefined && <ProgressBar hideLabel label={t(label)} value={progress} tone="leaf" className="pack-progress" />}
      </span>
      {state !== 'ready' && (
        <span className="pack-flag">
          <Icon name={icon} />
          <span>{t(label)}</span>
        </span>
      )}
    </>
  );
  if (!onOpen) return <div {...box}>{content}</div>;
  return (
    <button type="button" onClick={onOpen} {...box}>
      {content}
    </button>
  );
}

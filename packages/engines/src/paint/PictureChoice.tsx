import { useEffect, useRef, type CSSProperties } from 'react';
import { usePress, useStageSize } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { ALBUM, type PictureId } from './album.ts';
import { ColorPicture } from './ColorPicture.tsx';
import type { Paint } from './fields.ts';
import { PICTURES } from './pictures/index.ts';
import { S } from './strings.ts';

const GAP = 8;

export interface PictureChoiceProps {
  pictures: PictureId[];
  current: PictureId;
  paintsOf(id: PictureId): ReadonlyMap<number, Paint>;
  onChoose(id: PictureId): void;
  onClose(): void;
}

/** All pictures of the round lie on the sheet, small, as they are now. */
export function PictureChoice({ pictures, current, paintsOf, onChoose, onClose }: PictureChoiceProps) {
  const { t } = useLocale();
  const place = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(place);
  // As many next to each other as makes them largest.
  let size = 0;
  for (let c = 1; c <= pictures.length; c += 1) {
    size = Math.max(size, Math.floor(Math.min((width - GAP) / c, (height - GAP) / Math.ceil(pictures.length / c)) - GAP));
  }
  useEffect(() => {
    if (size > 0) place.current!.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus({ preventScroll: true });
  }, [size > 0]);
  return (
    <div
      ref={place} className="pt-choice" role="dialog" aria-label={t(S.album)} style={{ gap: GAP, '--card': `${size}px` } as CSSProperties}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return;
        event.stopPropagation();
        onClose();
      }}
    >
      {size > 0 && pictures.map((id) => <Choice key={id} id={id} paints={paintsOf(id)} isCurrent={id === current} label={t(ALBUM[id].name)} onChoose={onChoose} />)}
    </div>
  );
}

function Choice({ id, paints, isCurrent, label, onChoose }: { id: PictureId; paints: ReadonlyMap<number, Paint>; isCurrent: boolean; label: string; onChoose(id: PictureId): void }) {
  const press = usePress<HTMLButtonElement>(() => onChoose(id));
  return (
    <button type="button" className="pt-card" data-picture={id} aria-label={label} aria-pressed={isCurrent} {...press}>
      <ColorPicture picture={PICTURES[id]} paints={paints} />
    </button>
  );
}

import type { CSSProperties } from 'react';
import { Icon, Img } from '@zero1/art';
import type { FileRef } from '@zero1/core';
import { useFileUrl } from '@zero1/engine-sdk';
import './packs.css';

interface PackBoxProps {
  name: string;
  color: string;
  cover: FileRef | null | undefined;
}

/** A toy box with a picture looking out of a round window, exactly as the app shows it (apps/play/src/screens/packs/PackBox.tsx). */
export function PackBox({ name, color, cover }: PackBoxProps) {
  const { url } = useFileUrl(cover);
  return (
    <span className="pack-box" style={{ '--pack': color } as CSSProperties}>
      <span className="pack-box-lid" />
      <span className="pack-box-front">
        <span className="pack-box-window">{url ? <Img src={url} alt="" /> : <Icon name="packs" />}</span>
        <span className="pack-box-name">{name}</span>
      </span>
    </span>
  );
}

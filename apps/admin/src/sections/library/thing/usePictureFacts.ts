import { useEffect, useState } from 'react';
import type { FileRef } from '@zero1/core';
import { useFileUrl } from '@zero1/engine-sdk';
import { loadPicture } from '../media.ts';
import { readPixels, type PictureFacts } from './pixels.ts';

const SIDE = 96;

/** Looks at a small copy of the picture. Undefined until it is there. */
export function usePictureFacts(file: FileRef | null | undefined): PictureFacts | undefined {
  const { url } = useFileUrl(file);
  const [seen, setSeen] = useState<{ url: string; facts: PictureFacts } | null>(null);
  useEffect(() => {
    if (!url) return;
    let current = true;
    loadPicture(url).then(
      (picture) => {
        const scale = SIDE / Math.max(picture.naturalWidth, picture.naturalHeight, 1);
        const [width, height] = [picture.naturalWidth, picture.naturalHeight].map((side) => Math.max(1, Math.round(side * scale)));
        const canvas = new OffscreenCanvas(width, height);
        const pen = canvas.getContext('2d', { willReadFrequently: true })!;
        pen.drawImage(picture, 0, 0, width, height);
        if (current) setSeen({ url, facts: readPixels(pen.getImageData(0, 0, width, height).data, width, height) });
      },
      () => {},
    );
    return () => {
      current = false;
    };
  }, [url]);
  return seen && seen.url === url ? seen.facts : undefined;
}

import { useEffect, useState, type CSSProperties } from 'react';
import type { KeptPicture } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { PictureFrame } from './PictureFrame.tsx';
import { DONE } from './texts.ts';

/** The end of a game has room for so many. The others are in the album as well. */
const MOST = 4;

/** What the child has made, in small frames at the end of the game. */
export function KeptPictures({ pictures }: { pictures: readonly KeptPicture[] }) {
  const { t } = useLocale();
  const shown = pictures.slice(-MOST);
  const tall = Math.max(...shown.map(({ width, height }) => height / width));
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    const made = shown.map(({ bytes, mime }) => URL.createObjectURL(new Blob([bytes], { type: mime })));
    setUrls(made);
    return () => made.forEach((url) => URL.revokeObjectURL(url));
  }, [pictures]);
  return (
    <div className="zp-done-kept">
      <div className="zp-done-wall" data-count={shown.length} style={{ '--count': shown.length, '--tall': tall } as CSSProperties} aria-hidden>
        {shown.map(({ width, height }, index) => (
          <PictureFrame key={index} src={urls[index]} width={width} height={height} tone={index} />
        ))}
      </div>
      <p className="zp-done-text">{t(shown.length > 1 ? DONE.pictures : DONE.picture)}</p>
    </div>
  );
}

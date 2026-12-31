import type { CSSProperties } from 'react';
import { Img } from '@zero1/art';
import { cx } from '@zero1/ui';
import './picture-frame.css';

const TONES = ['yellow', 'turquoise', 'coral', 'purple', 'leaf', 'blue'] as const;

export interface PictureFrameProps {
  /** Left out while the file is being looked up, and when it is gone. */
  src?: string;
  /** Of the picture. Only their proportion matters. */
  width: number;
  height: number;
  /** Decides the colour of the frame. The same number always gives the same one. */
  tone?: number;
  alt?: string;
  className?: string;
}

/**
 * Something that a child has painted, in a frame. The picture is as large as `--room-w` and
 * `--room-h` allow, with the frame around it, and `--frame` says how wide that is.
 */
export function PictureFrame({ src, width, height, tone = 0, alt = '', className }: PictureFrameProps) {
  return (
    <span className={cx('z1-frame', className)} data-tone={TONES[Math.abs(tone) % TONES.length]} style={{ '--ratio': width / height } as CSSProperties}>
      {src ? <Img src={src} alt={alt} /> : <span className="z1-frame-paper" role={alt ? 'img' : undefined} aria-label={alt || undefined} />}
    </span>
  );
}

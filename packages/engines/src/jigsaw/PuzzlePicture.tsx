import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { Drawing, Img } from '@zero1/art';
import type { Resource } from '@zero1/core';
import { useFileUrl } from '@zero1/engine-sdk';
import { cx } from '@zero1/ui';
import { groundOf } from './ground.ts';
import './jigsaw.css';

/** Draws the whole picture so wide and so high. Pieces show a part of it. */
export type Painter = (pen: CanvasRenderingContext2D, width: number, height: number) => void;

/** How much of the shorter side a single thing takes. */
const THING = 0.84;

type Fit = 'cover' | 'contain';
function drawInto(pen: CanvasRenderingContext2D, image: HTMLImageElement, fit: Fit, x: number, y: number, width: number, height: number) {
  const [w, h] = [image.naturalWidth || 1, image.naturalHeight || 1];
  const scale = fit === 'cover' ? Math.max(width / w, height / h) : Math.min(width / w, height / h);
  pen.drawImage(image, x + (width - w * scale) / 2, y + (height - h * scale) / 2, w * scale, h * scale);
}

export interface PuzzlePictureProps {
  resource: Resource | undefined;
  seed: number;
  /** Width divided by height. */
  aspect: number;
  className?: string;
  /** Tells how to paint this picture onto a canvas, as soon as it is there and again when a finer one has come. */
  onPainter?(painter: Painter): void;
}

/** What the puzzle shows: a landscape, or a single thing on a friendly ground. It fills its box. */
export function PuzzlePicture({ resource, seed, aspect, className, onPainter }: PuzzlePictureProps) {
  const isScene = resource?.kind === 'background';
  const { url, missing } = useFileUrl(resource?.image);
  const [isBroken, setBroken] = useState(false);
  /** Without its picture, the puzzle still has a ground to put together. */
  const isLost = missing || isBroken;
  const hasGround = !isScene || isLost;
  const ground = useMemo(() => (hasGround ? groundOf(seed, aspect) : null), [hasGround, seed, aspect]);
  const images = useRef<{ ground?: HTMLImageElement; front?: HTMLImageElement }>({});

  const tell = () => {
    const { ground: back, front } = images.current;
    if (!onPainter || (hasGround && !back) || (!isLost && !front)) return;
    onPainter((pen, width, height) => {
      if (back) drawInto(pen, back, 'cover', 0, 0, width, height);
      const size = THING * Math.min(width, height);
      if (front && isScene) drawInto(pen, front, 'cover', 0, 0, width, height);
      else if (front) drawInto(pen, front, 'contain', (width - size) / 2, (height - size) / 2, size, size);
    });
  };
  const tellLatest = useEffectEvent(tell);
  useEffect(() => {
    if (isLost) tellLatest();
  }, [isLost]);

  return (
    <span className={cx('jig-picture', className)} data-scene={isScene || undefined} aria-hidden>
      {ground && (
        <Drawing
          svg={ground}
          onLoad={({ currentTarget }) => {
            images.current.ground = currentTarget;
            tell();
          }}
        />
      )}
      {url && !isLost && (
        <Img
          src={url}
          alt=""
          style={isScene ? undefined : { width: `${THING * 100 * Math.min(1, 1 / aspect)}%`, height: `${THING * 100 * Math.min(1, aspect)}%` }}
          onLoad={({ currentTarget }) => {
            images.current.front = currentTarget;
            tell();
          }}
          onError={() => setBroken(true)}
        />
      )}
    </span>
  );
}

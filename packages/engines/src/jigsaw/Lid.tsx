import { usePress } from '@zero1/engine-sdk';
import type { ComponentProps, CSSProperties } from 'react';
import { PuzzlePicture } from './PuzzlePicture.tsx';

interface LidProps extends Pick<ComponentProps<typeof PuzzlePicture>, 'resource' | 'seed' | 'aspect'> {
  label: string;
  /** Width in pixels, and where it lies. */
  width: number;
  style?: CSSProperties;
  onPress(): void;
}

/** The small picture on the lid of the box: this is what it will look like. */
export const Lid = ({ label, width, style, onPress, ...picture }: LidProps) => (
  <button type="button" className="jig-lid" aria-label={label} style={{ '--shape': picture.aspect, width, ...style } as CSSProperties} {...usePress(onPress)}>
    <PuzzlePicture {...picture} />
  </button>
);

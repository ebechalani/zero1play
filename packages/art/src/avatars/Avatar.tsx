import { useMemo } from 'react';
import { Drawing, type DrawingProps } from '../image.tsx';
import { avatarSvg, type AvatarLook } from './draw.ts';

export interface AvatarProps extends AvatarLook, Omit<DrawingProps, 'svg' | 'alt' | 'title' | 'id' | 'color'> {
  /** Whose portrait it is, for screen readers. Without it the picture counts as decoration. */
  title?: string;
}

/** The portrait of a player. */
export function Avatar({ id, color, accessory = null, title = '', ...rest }: AvatarProps) {
  const svg = useMemo(() => avatarSvg({ id, color, accessory }), [id, color, accessory]);
  return <Drawing svg={svg} alt={title} {...rest} />;
}

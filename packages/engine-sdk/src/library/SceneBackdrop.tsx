import { createContext, useContext, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Img } from '@zero1/art';
import { zBackdrop, type Backdrop, type Resource } from '@zero1/core';
import { cx } from '@zero1/ui';
import { useStageSize, type Size } from '../shared/useStageSize.ts';
import { useFileUrl } from './context.tsx';
import './library.css';

export interface Scene {
  /** Where feet touch the ground: pixels from the upper edge of the scene. */
  ground: number;
  /** The scene is dark. Text and controls on it should be light. */
  dark: boolean;
}

const PLAIN: Backdrop = zBackdrop.parse({});

/** Where the ground is in a box that the picture covers. The middle of the picture always stays in the middle of the box. */
export function groundIn(box: Size, picture: Size, ground: number): number {
  const height = picture.height * Math.max(box.width / picture.width, box.height / picture.height);
  return Math.min(box.height, (box.height - height) / 2 + height * ground);
}

const SceneContext = createContext<Scene>({ ground: 0, dark: false });

/** Facts about the scene around this component. */
export const useScene = (): Scene => useContext(SceneContext);

export interface SceneBackdropProps {
  /** A resource of kind `background`. Without one there is only a friendly sky. */
  resource: Resource | undefined;
  className?: string;
  style?: CSSProperties;
  /** Whatever happens in front of the scene. It fills the same box and can ask `useScene()` for the ground. */
  children?: ReactNode;
}

/**
 * Covers its box with a background. The facts are also there for style sheets:
 * `--ground` in pixels, and `data-dark` on dark scenes.
 */
export function SceneBackdrop({ resource, className, style, children }: SceneBackdropProps) {
  const ref = useRef<HTMLDivElement>(null);
  const size = useStageSize(ref);
  const { url } = useFileUrl(resource?.image);
  const [shown, setShown] = useState(false);
  const { ground, dark, sky } = resource?.backdrop ?? PLAIN;
  const { width = 1600, height = 900 } = resource?.image ?? {};
  const scene = useMemo(() => ({ ground: Math.round(groundIn(size, { width, height }, ground)), dark }), [size, width, height, ground, dark]);
  return (
    <div
      ref={ref}
      className={cx('z1-scene', className)}
      data-dark={dark || undefined}
      style={{ '--ground': `${scene.ground}px`, '--sky': sky, ...style } as CSSProperties}
    >
      {url && <Img key={url} src={url} alt="" data-shown={shown || undefined} onLoad={() => setShown(true)} />}
      <SceneContext value={scene}>{children}</SceneContext>
    </div>
  );
}

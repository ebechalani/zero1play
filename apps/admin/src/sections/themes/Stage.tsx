import { useRef, type ReactNode } from 'react';
import { useStageSize } from '@zero1/engine-sdk';
import './stage.css';

interface StageProps {
  /** The size of the screen in its own pixels. */
  screen: { width: number; height: number };
  children: ReactNode;
  /** Lies above the screen and is not made smaller with it. Gets the size of one pixel of the screen. */
  over?(scale: number): ReactNode;
  className?: string;
}

/** The screen of another device, made as small as the place for it. It is only to look at. */
export function Stage({ screen, children, over, className }: StageProps) {
  const box = useRef<HTMLDivElement>(null);
  const { width } = useStageSize(box);
  const scale = width / screen.width;
  return (
    <div ref={box} className={className ? `stage ${className}` : 'stage'} style={{ aspectRatio: `${screen.width} / ${screen.height}`, maxWidth: `calc(var(--stage-height) * ${screen.width / screen.height})` }}>
      {scale > 0 && (
        <>
          <div className="stage-screen" inert style={{ width: screen.width, height: screen.height, transform: `scale(${scale})` }}>
            {children}
          </div>
          {over?.(scale)}
        </>
      )}
    </div>
  );
}

// What waits on the way: shells, and a sleepy whale under its seaweed.
import { memo } from 'react';
import { MARGIN, type SeaView } from './SeaScene.tsx';
import { Paints, paint, Shine, VINYL } from './paint.tsx';
import type { SeaScene } from './sea.ts';

const P = 'pi-things';
export const SHELLS = ['pink', 'yellow', 'purple'] as const;

export const Shell = ({ color }: { color: (typeof SHELLS)[number] }) => (
  <g>
    <path d="M-1.6 3 L-2.6 4.6 H2.6 L1.6 3 Z" fill={VINYL[color][2]} />
    <path d="M0 4 C-5.4 3.4 -5.8 -1.4 -4.4 -2.6 C-4 -4.4 -2.4 -4.8 -1.7 -4.2 C-0.9 -5.4 0.9 -5.4 1.7 -4.2 C2.4 -4.8 4 -4.4 4.4 -2.6 C5.8 -1.4 5.4 3.4 0 4 Z" fill={paint(P, color)} />
    <path d="M0 3.4 V-4 M0 3.4 L-2.6 -3.2 M0 3.4 L2.6 -3.2 M0 3.4 L-4 -0.8 M0 3.4 L4 -0.8" stroke={VINYL[color][2]} strokeWidth="0.5" strokeLinecap="round" opacity="0.65" />
    <Shine x={-2.2} y={-2.4} rx={1} />
  </g>
);

export const Weed = () => (
  <g fill="none" strokeLinecap="round">
    <path d="M-4.6 9 Q-7 3 -2.6 0 T-3 -7.6" stroke={VINYL.leaf[2]} strokeWidth="2.2" />
    <path d="M4 9.6 Q6.8 3.6 2.4 0.4 T3.4 -7" stroke={VINYL.leaf[1]} strokeWidth="2.2" />
    <ellipse cx="0" cy="0.2" rx="4.4" ry="3" stroke={VINYL.leaf[2]} strokeWidth="2.2" fill="#B7E77B" fillOpacity="0.35" />
    <path d="M-3 -1.4 Q0 -3.4 2.8 -1.6" stroke="#DDF7B8" strokeWidth="0.8" />
  </g>
);

const Whale = () => (
  <g>
    <ellipse cx="0" cy="0.6" rx="20" ry="1.8" fill="#8E5A34" opacity="0.35" />
    <path d="M-15 -8 C-21 -9 -25.4 -13.6 -24.6 -17.6 C-21.4 -18.6 -19 -16.4 -18 -13.8 C-16.8 -17 -13.4 -18.8 -11.2 -17 C-11.6 -13 -12 -10.4 -10 -8 Z" fill={paint(P, 'blue')} />
    <path d="M-17 -7.6 C-13 -8.4 -9.6 -20.6 4 -20.6 C15.4 -20.6 21.4 -13.6 21.4 -8 C21.4 -2 14 0.4 4 0.4 C-7 0.4 -14.6 -1.6 -17 -7.6 Z" fill={paint(P, 'blue')} />
    <path d="M21 -6 C19 -0.8 12.6 0.4 4 0.4 C-3.4 0.4 -9 -0.4 -12.8 -2.6 C-4 -1.4 13 -1.8 21 -6 Z" fill="#E4EDFF" />
    <path d="M2 -4 C-1 -1.6 -1.6 2 0.6 3 C3.6 2.6 6.4 -0.6 6.6 -3.6 Z" fill={VINYL.blue[2]} />
    <g className="pi-asleep" fill="none" stroke="#1E2A5A" strokeWidth="0.9" strokeLinecap="round">
      <path d="M11.4 -9.6 q1.7 1.6 3.4 0" />
      <path d="M15.2 -5.4 q1.4 0.6 2.6 -0.2" />
    </g>
    <g className="pi-awake">
      <ellipse cx="13" cy="-9.8" rx="1.3" ry="1.7" fill="#1E2A5A" />
      <circle cx="12.6" cy="-10.5" r="0.5" fill="#fff" />
      <path d="M13.6 -5.6 Q17 -3 19.4 -7" fill="none" stroke="#1E2A5A" strokeWidth="0.9" strokeLinecap="round" />
    </g>
    <circle cx="10.4" cy="-6.6" r="1.5" fill="#FF6B6B" opacity="0.4" />
    <Shine x={1} y={-17.6} rx={4} ry={1.3} turn={-14} opacity={0.6} />
  </g>
);

export const Things = memo(function Things({ scene, view, taken }: { scene: SeaScene; view: SeaView; taken: readonly boolean[] }) {
  const width = scene.length + 2 * MARGIN;
  return (
    <svg viewBox={`${-MARGIN} ${view.top} ${width} ${view.height}`} width={width * view.scale} height={view.height * view.scale} aria-hidden="true">
      <Paints prefix={P} colors={['pink', 'yellow', 'purple', 'blue', 'leaf']} />
      {scene.whale && (
        <g transform={`translate(${scene.whale.x} ${scene.whale.y})`}>
          <g className="pi-whale" data-free={taken.every(Boolean) || undefined}>
            <Whale />
          </g>
        </g>
      )}
      {scene.things.map(({ x, y }, i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <g className="pi-find" data-taken={taken[i] || undefined}>
            {scene.whale ? (
              <Weed />
            ) : (
              <>
                <circle r="6.6" fill="#fff" opacity="0.2" />
                <circle r="6.6" fill="none" stroke="#fff" strokeWidth="0.6" opacity="0.7" />
                <Shell color={SHELLS[i % SHELLS.length]} />
                <Shine x={-4} y={-4} rx={1.3} />
              </>
            )}
          </g>
        </g>
      ))}
    </svg>
  );
});

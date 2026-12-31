import { useId, type Ref } from 'react';
import { PATCHES, seen } from './rolling.ts';

/** One dark patch in the middle of a ball of radius 100, with rounded corners. */
const PATCH = Array.from({ length: 5 }, (_, i) => {
  const at = (turn: number, r: number) => [Math.cos(turn) * r, Math.sin(turn) * r].map((value) => value.toFixed(1)).join(' ');
  const corner = (i * 2 * Math.PI) / 5;
  return `${i === 0 ? 'M' : 'L'}${at(corner - 0.18, 34)}Q${at(corner, 41)} ${at(corner + 0.18, 34)}`;
}).join('') + 'Z';

/** Moves the patches to where they are now. `patches` is the group that holds them. */
export function showPatches(patches: SVGGElement, turned: typeof PATCHES, tilt: number): void {
  turned.forEach((patch, i) => {
    const { x, y, front, turn } = seen(patch, tilt);
    const { style } = patches.children[i] as SVGElement;
    style.opacity = front > 0.04 ? '1' : '0';
    // Near the edge a patch is seen from the side.
    style.transform = `translate(${(x * 97).toFixed(1)}px, ${(y * 97).toFixed(1)}px) rotate(${turn.toFixed(1)}deg) scaleX(${Math.max(0.05, front).toFixed(3)})`;
  });
}

/** A football whose patches roll with it, while light and shade stay where they are. */
export function Ball({ patches }: { patches: Ref<SVGGElement> }) {
  const id = useId();
  return (
    <svg viewBox="-100 -100 200 200" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}white`} cx=".36" cy=".28" r=".85">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset=".55" stopColor="#F1F5FF" />
          <stop offset="1" stopColor="#C3CEEF" />
        </radialGradient>
        <radialGradient id={`${id}shade`} cx=".34" cy=".26" r=".82">
          <stop offset=".55" stopColor="#1E2F86" stopOpacity="0" />
          <stop offset=".82" stopColor="#1E2F86" stopOpacity=".16" />
          <stop offset="1" stopColor="#1E2F86" stopOpacity=".42" />
        </radialGradient>
        <clipPath id={`${id}round`}>
          <circle r="98" />
        </clipPath>
      </defs>
      <circle r="98" fill={`url(#${id}white)`} />
      <g ref={patches} clipPath={`url(#${id}round)`} fill="#2C3A74">
        {PATCHES.map((_, i) => (
          <path key={i} d={PATCH} />
        ))}
      </g>
      <circle r="98" fill={`url(#${id}shade)`} />
      <ellipse cx="-36" cy="-50" rx="24" ry="12" transform="rotate(-32 -36 -50)" fill="#fff" opacity=".85" />
    </svg>
  );
}

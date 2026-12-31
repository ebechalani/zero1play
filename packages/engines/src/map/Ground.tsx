// Forests, deserts and ice painted softly on the map of the world.
import { PATCHES } from './outlines/patches.ts';

const COLOURS: Record<keyof typeof PATCHES, [string, string]> = { forest: ['#8ED07A', '#5BB463'], savanna: ['#F6D06A', '#E8B244'], desert: ['#FBE6A9', '#EFC877'], jungle: ['#5FC27A', '#2F9C62'], ice: ['#FFFFFF', '#DCE8FF'] };
const pathOf = (rings: string) =>
  rings.split('|').map((ring) => {
    const points = ring.split(',').map((point) => point.split(' ').map(Number));
    const middle = (i: number) => points[i].map((value, axis) => (value + points[(i + 1) % points.length][axis]) / 2).join(' ');
    return `M${middle(points.length - 1)}${points.map((point, i) => `Q${point.join(' ')} ${middle(i)}`).join('')}Z`;
  }).join('');

export const Ground = () =>
  Object.entries(PATCHES).map(([id, rings]) => {
    const [light, base] = COLOURS[id as keyof typeof PATCHES];
    return (
      <g key={id}>
        <linearGradient id={`mp-ground-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={light} />
          <stop offset="1" stopColor={base} />
        </linearGradient>
        <path d={pathOf(rings)} fill={`url(#mp-ground-${id})`} stroke={light} strokeWidth="16" strokeOpacity="0.45" strokeLinejoin="round" />
      </g>
    );
  });

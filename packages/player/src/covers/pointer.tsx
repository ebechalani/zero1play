import type { ReactNode } from 'react';
import { draw, Drawing } from '@zero1/art';
import { CharacterView } from '@zero1/engine-sdk';
import { BLANKET_ART, DOOR_FRAME, POINTING, SPARK, SPONGE, WIPING } from '@zero1/engines/pointer/drawings.ts';
import { BALLS, MOUSE, PAD, PAW, TUBS } from '@zero1/engines/pointer/toys.ts';
import { CORE_CHARACTER, Look, type CoverProps, type EngineCover } from './parts.tsx';

const LENS = draw('cover-lens', (a) => {
  a.dot(108, 112, 88, 88, '#33407c', 0.25);
  a.group('rotate(-45 100 100)', () => a.pill(84, 184, 32, 84, 'coral', { r: 14 }));
  a.dot(100, 100, 84, 84, '#EAF7FF');
  a.ring(100, 100, 92, 92, 18, 'blue');
}, 240, 240);

const units = (value: number) => `${(value * 1.2).toFixed(2)} * var(--unit)`;
/** Puts something on a cover of 100 x 62.5: its left and upper edge, and its width, measured from the middle, so that it stays there in every box. */
const At = ({ x, y, size, turn = 0, children }: { x: number; y: number; size: number; turn?: number; children: ReactNode }) => (
  <span style={{ position: 'absolute', left: `calc(50% + ${units(x - 50)})`, top: `calc(50% + ${units(y - 31.25)})`, width: `calc(${units(size)})`, transform: turn ? `rotate(${turn}deg)` : undefined }}>{children}</span>
);
/** A picture of the game. It fills a square. */
const Pic = ({ children, ...place }: { x: number; y: number; size: number; turn?: number; children: ReactNode }) => (
  <At {...place}>
    <span style={{ display: 'block', aspectRatio: 1 }}>{children}</span>
  </At>
);
const Toy = ({ svg }: { svg: string }) => <Drawing svg={svg} style={{ display: 'block', width: '100%', maxWidth: 'none' }} />;
/** Drawings that lie on each other. */
const Pile = ({ of }: { of: string[] }) => (
  <span style={{ display: 'grid' }}>
    {of.map((svg, i) => (
      <span key={i} style={{ gridArea: '1 / 1' }}>
        <Toy svg={svg} />
      </span>
    ))}
  </span>
);

function Touch({ pictures: [a, b = a, c = a], show }: CoverProps) {
  return (
    <>
      <Pic x={70} y={7} size={23} turn={8}>{show(b)}</Pic>
      <Pic x={5} y={33} size={25} turn={-8}>{show(c)}</Pic>
      <Pic x={29} y={10} size={42}>{show(a)}</Pic>
      <At x={52} y={34} size={24}><Toy svg={POINTING} /></At>
    </>
  );
}

/** Where the leaves lie that nobody has wiped away yet. */
const LEFT_OVER = [[2, 2], [2, 22], [3, 42], [20, 47], [38, 49], [21, -3], [56, 47], [73, 42], [77, 23], [72, 3]];

function Wipe({ config, pictures: [a], show }: CoverProps) {
  const pieces = BLANKET_ART[config.blanket as keyof typeof BLANKET_ART] ?? BLANKET_ART.leaves;
  return (
    <>
      <Pic x={27} y={9} size={46}>{show(a)}</Pic>
      {LEFT_OVER.map(([x, y], i) => (
        <At key={i} x={x} y={y} size={24} turn={i * 40}><Toy svg={pieces[i % pieces.length]} /></At>
      ))}
      <At x={57} y={27} size={25} turn={14}><Toy svg={config.blanket === 'bubbles' ? SPONGE : config.mode === 'wipe' ? WIPING : POINTING} /></At>
    </>
  );
}

function Doors({ pictures: [a], show }: CoverProps) {
  return (
    <>
      <At x={6} y={12} size={43}><Pile of={[DOOR_FRAME, BLANKET_ART.doors[0]]} /></At>
      <At x={51} y={12} size={43}><span style={{ display: 'block', aspectRatio: 1, borderRadius: '4cqw', background: 'var(--color-snow)' }} /></At>
      <Pic x={57} y={21} size={31}>{show(a)}</Pic>
      <At x={51} y={12} size={43}><Toy svg={DOOR_FRAME} /></At>
      <At x={27} y={33} size={24}><Toy svg={POINTING} /></At>
    </>
  );
}

function Buttons({ pictures, show }: CoverProps) {
  return (
    <>
      <At x={3} y={33} size={33}><Toy svg={TUBS.left.back} /></At>
      <Pic x={10} y={21} size={19}>{show(pictures[0])}</Pic>
      <At x={3} y={33} size={33}><Toy svg={TUBS.left.front} /></At>
      <At x={64} y={33} size={33}><Toy svg={TUBS.right.back} /></At>
      <Pic x={71} y={21} size={19}>{show(pictures.at(-1))}</Pic>
      <At x={64} y={33} size={33}><Toy svg={TUBS.right.front} /></At>
      <At x={30} y={6} size={40}><Pile of={[MOUSE.body, MOUSE.left, MOUSE.right, MOUSE.wheel]} /></At>
      <At x={36.5} y={16} size={8} turn={-8}><Toy svg={PAW} /></At>
      <At x={55.5} y={16} size={8} turn={8}><Toy svg={PAW} /></At>
    </>
  );
}

function Closer({ pictures: [a], show }: CoverProps) {
  return (
    <>
      <At x={25} y={6} size={66}><Toy svg={LENS} /></At>
      <Pic x={37} y={17} size={31}>{show(a)}</Pic>
      <At x={57} y={9} size={19}><Toy svg={SPARK} /></At>
      <Pic x={11} y={43} size={8}>{show(a)}</Pic>
      <At x={12} y={36} size={12}><Toy svg={SPARK} /></At>
    </>
  );
}

function Hands() {
  return (
    <>
      <At x={33} y={2} size={34}><CharacterView id={CORE_CHARACTER} expression="happy" still /></At>
      <At x={39} y={36} size={22}><Toy svg={BALLS[0]} /></At>
      <At x={3} y={35} size={35}><Pile of={[PAD.left.base, PAD.left.top]} /></At>
      <At x={62} y={35} size={35}><Pile of={[PAD.right.base, PAD.right.top]} /></At>
    </>
  );
}

const COVERS: Record<string, (props: CoverProps) => ReactNode> = { touch: Touch, sides: Buttons, zoom: Closer, 'both-hands': Hands };

/** What the round window of an island shows of each. */
const LOOKS = new Map<(props: CoverProps) => ReactNode, { x?: number; y?: number; width: number }>([[Touch, { x: 62, y: 47, width: 84 }], [Buttons, { y: 42, width: 114 }], [Closer, { x: 67, y: 46, width: 88 }], [Hands, { y: 44, width: 114 }], [Doors, { y: 45, width: 108 }], [Wipe, { y: 46, width: 84 }]]);

function Cover(props: CoverProps) {
  const Mode = COVERS[props.config.mode] ?? (props.config.blanket === 'doors' ? Doors : Wipe);
  return (
    <Look {...LOOKS.get(Mode)}>
      <Mode {...props} />
    </Look>
  );
}

export const cover: EngineCover = { icon: 'pointer', Cover };

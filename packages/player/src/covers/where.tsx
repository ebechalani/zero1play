import type { CSSProperties, ReactNode } from 'react';
import { Drawing } from '@zero1/art';
import { markArt } from '@zero1/engines/where/furniture.ts';
import { handSvg } from '@zero1/engines/where/hands.ts';
import type { WhereConfig } from '@zero1/engines/where/logic.ts';
import type { MarkId } from '@zero1/engines/where/places.ts';
import { Look, type CoverProps, type EngineCover } from './parts.tsx';

/** A place on a cover of 100 x 62.5, measured from its middle, so that it stays there in every box. */
const at = (left: number, top: number, width: number, height = width): CSSProperties => {
  const units = (value: number) => `${(value * 1.2).toFixed(2)} * var(--unit)`;
  return { position: 'absolute', maxWidth: 'none', left: `calc(50% + ${units(left - 50)})`, top: `calc(50% + ${units(top - 31.25)})`, width: `calc(${units(width)})`, height: `calc(${units(height)})` };
};

/** Something that one can hide in, with whoever hides between its back and its front. */
function Hideout({ id, x, floor, scale, children }: { id: MarkId; x: number; floor: number; scale: number; children?: ReactNode }) {
  const { back, front, box } = markArt(id, false);
  const place = at(x + box.x * scale, floor + box.y * scale, box.width * scale, box.height * scale);
  return (
    <>
      <Drawing svg={back} style={place} />
      {children}
      <Drawing svg={front} style={place} />
    </>
  );
}
const Guest = ({ left, top, size, children }: { left: number; top: number; size: number; children: ReactNode }) => <span style={at(left, top, size)}>{children}</span>;

/** Only in, on and under, also at the higher levels. */
const isAboutEasyWords = ({ levels }: CoverProps['config']) => (levels as WhereConfig['levels'])[2].places.length <= 3;

/** What the round window of an island shows of each. */
const LOOKS: Record<string, { x?: number; y: number; width: number }> = { name: { x: 62, y: 42, width: 100 }, put: { x: 57, y: 42, width: 98 }, hands: { y: 42, width: 104 } };

const Cover = (props: CoverProps) => (
  <Look {...(LOOKS[props.config.mode] ?? LOOKS.name)}>
    <Hiding {...props} />
  </Look>
);

/** Both hands, or somebody who peeps out of a box while others are on and under a table. */
function Hiding({ config, pictures, show }: CoverProps) {
  if (config.mode === 'hands') {
    return (
      <>
        <Drawing svg={handSvg({ side: 'left', seen: 'back', turn: -12, cuff: 'coral' })} style={at(4, 10, 46)} />
        <Drawing svg={handSvg({ side: 'right', seen: 'back', turn: 12, cuff: 'blue' })} style={at(50, 10, 46)} />
      </>
    );
  }
  const [first, second = first, third = second] = pictures;
  if (config.mode === 'put') {
    // One thing is still in the air, on its way.
    return (
      <>
        <Hideout id="table" x={36} floor={56} scale={0.27}>
          <Guest left={27} top={36} size={19}>{show(second)}</Guest>
        </Hideout>
        <Guest left={62} top={36} size={21}>{show(third)}</Guest>
        <Guest left={32} top={5} size={21}>{show(first)}</Guest>
      </>
    );
  }
  if (isAboutEasyWords(config)) {
    return (
      <>
        <Hideout id="table" x={29} floor={56} scale={0.23}>
          <Guest left={20} top={38} size={18}>{show(second)}</Guest>
        </Hideout>
        <Guest left={16} top={8} size={24}>{show(first)}</Guest>
        <Hideout id="box" x={74} floor={56} scale={0.23}>
          <Guest left={62} top={17} size={25}>{show(third)}</Guest>
        </Hideout>
      </>
    );
  }
  return (
    <>
      <Guest left={55} top={12} size={25}>{show(second)}</Guest>
      <Hideout id="box" x={44} floor={56} scale={0.31}>
        <Guest left={27} top={11} size={30}>{show(first)}</Guest>
      </Hideout>
      <Guest left={68} top={34} size={24}>{show(third)}</Guest>
    </>
  );
}

export const cover: EngineCover = { icon: 'where', Cover };

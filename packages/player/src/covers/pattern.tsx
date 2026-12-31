import { Hole, Thing, type EngineCover } from './parts.tsx';

export const cover: EngineCover = {
  icon: 'repeat',
  Cover: ({ pictures: [a, b = a], show }) => (
    <>
      <Thing>{show(a)}</Thing>
      <Thing>{show(b)}</Thing>
      <Thing>{show(a)}</Thing>
      <Hole className="z1-cover-ask" />
    </>
  ),
};

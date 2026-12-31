import { Tile, Words, type EngineCover } from './parts.tsx';

export const cover: EngineCover = {
  icon: 'layers',
  Cover: ({ config, pictures: [a], show }) => (
    <>
      <Tile tilt={-8}>{show(a)}</Tile>
      <Tile className="z1-cover-back" tilt={2} />
      <Tile tilt={9}>{config.pairing === 'word' ? <Words /> : show(a, config.pairing === 'shadow')}</Tile>
    </>
  ),
};

import { Tile, Words, type EngineCover } from './parts.tsx';

export const cover: EngineCover = {
  icon: 'text-size',
  Cover: ({ config, pictures: [a], show }) =>
    config.mode === 'word-to-picture' ? (
      <>
        <Tile className="z1-cover-word" tilt={-4}>
          <Words />
        </Tile>
        <Tile tilt={5}>{show(a)}</Tile>
      </>
    ) : (
      <>
        <Tile tilt={-5}>{show(a)}</Tile>
        {config.mode === 'connect' && <span className="z1-cover-rope" />}
        <Tile className="z1-cover-word" tilt={4}>
          <Words />
        </Tile>
      </>
    ),
};

import { Icon } from '@zero1/art';
import { Tile, type EngineCover } from './parts.tsx';

export const cover: EngineCover = {
  icon: 'sound',
  Cover: ({ config, pictures: [a, b = a], show }) => (
    <>
      <span className="z1-cover-listen">
        <Icon name={config.prompt === 'sound' ? 'waveform' : 'sound'} />
      </span>
      <Tile tilt={5}>{show(b)}</Tile>
    </>
  ),
};

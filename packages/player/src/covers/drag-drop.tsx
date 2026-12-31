import { Icon } from '@zero1/art';
import { Hole, Thing, Words, type EngineCover } from './parts.tsx';

export const cover: EngineCover = {
  icon: 'drag',
  Cover: ({ config, pictures: [a, b = a], show }) => (
    <>
      <Thing>{show(a)}</Thing>
      <Icon name="forward" className="z1-cover-arrow" />
      <Hole>{config.mode === 'words' ? <Words /> : config.mode === 'pairs' ? show(b) : show(a, true)}</Hole>
    </>
  ),
};

import { Icon } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { Basket, Group, Tile, type CoverProps, type EngineCover } from './parts.tsx';

function Cover({ config, pictures: [a], show }: CoverProps) {
  const { n } = useLocale();
  const number = <Tile className="z1-cover-number">{n(3)}</Tile>;
  switch (config.mode) {
    case 'add':
      return (
        <>
          <Group count={2}>{show(a)}</Group>
          <Icon name="plus" className="z1-cover-arrow" />
          <Group count={1}>{show(a)}</Group>
        </>
      );
    case 'collect':
      return (
        <>
          {number}
          <Basket>{show(a)}</Basket>
        </>
      );
    case 'subtract':
      return (
        <Group count={3} leaving>
          {show(a)}
        </Group>
      );
    default:
      return (
        <>
          <Group count={3}>{show(a)}</Group>
          {number}
        </>
      );
  }
}

export const cover: EngineCover = { icon: 'score', Cover };

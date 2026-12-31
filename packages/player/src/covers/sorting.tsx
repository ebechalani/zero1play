import { Basket, type EngineCover } from './parts.tsx';

interface Baskets {
  baskets?: { id: string; color: string }[];
  items?: { resourceId: string; basketId: string }[];
}

export const cover: EngineCover = {
  icon: 'sort',
  Cover({ config, pictures, show }) {
    const { baskets = [], items = [] } = config as Baskets;
    return baskets.slice(0, 2).map(({ id, color }) => (
      <Basket key={id} color={color}>
        {show(pictures.find((picture) => items.some((item) => item.basketId === id && item.resourceId === picture.id)))}
      </Basket>
    ));
  },
};

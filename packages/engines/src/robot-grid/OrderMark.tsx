import { Drawing, Icon } from '@zero1/art';
import { ROCK } from './drawings.ts';
import type { NewBead } from './program.ts';
import { COMMANDS } from './strings.ts';
import { isStoneOrder, type StoneOrder } from './wheel.ts';

/** The sign of an order. Two of them only count in front of a stone, so a stone lies in their picture. */
export function OrderMark({ type }: { type: NewBead | StoneOrder }) {
  const icon = <Icon name={COMMANDS[type].icon} />;
  if (!isStoneOrder(type)) return icon;
  return (
    <span className="rg-if">
      {icon}
      <Drawing svg={ROCK} />
    </span>
  );
}

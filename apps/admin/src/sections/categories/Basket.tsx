import type { Attribute } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { BASKET_COLORS } from '@zero1/engines/sorting/logic.ts';
import { SmallBasket } from '@zero1/engines/sorting/SmallBasket.tsx';

export type Answer = Attribute['values'][number];

/** The colour that an answer has in sorting games, also when nobody has chosen one. */
export const colorOf = ({ color }: Pick<Answer, 'color'>, index: number): string => color ?? BASKET_COLORS[index % BASKET_COLORS.length];

/** What an answer becomes in a sorting game. */
export function Basket({ answer, index }: { answer: Answer; index: number }) {
  const library = useLibrary();
  return <SmallBasket color={colorOf(answer, index)} index={index} icon={answer.iconId ? library.resource(answer.iconId) : undefined} />;
}

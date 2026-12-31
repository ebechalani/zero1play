// What a round is about, whatever it is made of: who belongs together, why, and what each of them is called.
import { useMemo } from 'react';
import type { LocalizedText, Resource } from '@zero1/core';
import type { StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { drawFigure } from './drawings.ts';
import { cubesOf, type Figure } from './figures.ts';
import type { OddRound } from './logic.ts';
import { figureReason, pictureReason, QUESTIONS } from './reasons.ts';
import { EXAMPLES, paintSign, ruleSign, TOGETHER, valueSign } from './signs.ts';
import { LOOKS, S } from './strings.ts';

export interface Thing {
  id: string;
  label: string;
  resource?: Resource;
  svg?: string;
}

export interface Riddle {
  things: Thing[];
  odd: number;
  /** The sentence at the end. */
  reason: LocalizedText;
  /** The question of the first hint. */
  question: LocalizedText;
  sign: Pick<Thing, 'resource' | 'svg'>;
}

export function useDescribe() {
  const { t, n, listOf } = useLocale();
  const all = (...looks: (string | false)[]) => listOf(looks.filter((look) => look !== false));
  return (figure: Figure): string => {
    const color = t(LOOKS[figure.color]);
    switch (figure.kind) {
      case 'toy':
        return all(
          t(LOOKS[figure.shape]), color, figure.isSmall && t(LOOKS.small), figure.isStriped && t(LOOKS.striped),
          figure.dots > 0 && t(LOOKS.dots, { n: n(figure.dots) }), !!figure.inner && t(LOOKS.inside, { shape: t(LOOKS[figure.inner]) }),
        );
      case 'fish':
        return all(t(LOOKS.fish), color, t(LOOKS[figure.turn]), figure.isSmall && t(LOOKS.small), figure.isStriped && t(LOOKS.striped));
      case 'butterfly': {
        const [left, right] = [figure.left, figure.right].map((wing) => wing.map((count) => n(count)).join(' + '));
        return all(t(LOOKS.butterfly), color, t(LOOKS.wings, { left, right }));
      }
      case 'beetle':
        return all(t(LOOKS.beetle), color, t(LOOKS.wings, { left: n(figure.left), right: n(figure.right) }));
      case 'blocks': {
        const cubes = cubesOf(figure);
        const rows = [...new Set(cubes.map(([, y]) => y))].map((row) => cubes.filter(([, y]) => y === row).map(([x]) => n(x + 1)).join(' '));
        return all(t(LOOKS.blocks), color, t(LOOKS.rows, { rows: rows.join(' / ') }));
      }
    }
  };
}

export function useRiddle(round: OddRound, { catalog, resource }: Pick<StageEnv, 'catalog' | 'resource'>): Riddle {
  const { t, n } = useLocale();
  const describe = useDescribe();
  return useMemo(() => {
    if (round.by === 'rule') {
      return {
        things: round.figures.map((figure, i) => ({ id: `figure-${i}`, label: describe(figure), svg: drawFigure(figure) })),
        odd: round.odd,
        reason: figureReason(round),
        question: QUESTIONS[round.rule],
        sign: { svg: ruleSign(round.rule) },
      };
    }
    const things = round.ids.map((id, i): Thing => ({ id, label: t(resource(id)?.name) || t(S.picture, { n: n(i + 1) }), resource: resource(id) }));
    const { fact, value } = round.reason ?? { fact: '', value: '' };
    const attribute = catalog.attributes.find((one) => one.id === fact);
    const own = attribute?.values.find((one) => one.id === value);
    const picture = resource((fact === 'category' ? catalog.categories.find((one) => one.id === value)?.coverId : own?.iconId) ?? EXAMPLES[`${fact}:${value}`] ?? '');
    const svg = fact === 'color' && own?.color ? paintSign(own.color) : (valueSign(fact, value) ?? (picture ? undefined : TOGETHER));
    return {
      things,
      odd: round.ids.indexOf(round.oddId),
      reason: pictureReason(fact, value) ?? S.together,
      question: attribute?.question ?? (fact === 'category' ? S.same : S.look),
      sign: svg ? { svg } : { resource: picture },
    };
  // The words follow the language, and `describe` is made from the same two functions.
  }, [round, catalog, resource, t, n]);
}

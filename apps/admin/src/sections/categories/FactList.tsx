import { useMemo, type CSSProperties } from 'react';
import { Mascot } from '@zero1/art';
import { Picture, useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { EmptyState, LinkButton } from '@zero1/ui';
import { useItems } from '../../app/context.tsx';
import { editorPath } from '../../app/nav.ts';
import { StatusBadge } from '../../parts/StatusBadge.tsx';
import { colorOf } from './Basket.tsx';
import { countAnswers, missingAnswers } from './facts.ts';
import { P, S } from './strings.ts';

/** Every fact as a card with its baskets. */
export function FactList() {
  const { t, tn, lang } = useLocale();
  const library = useLibrary();
  const items = useItems('attribute');
  const resources = useItems('resource');
  const sorted = useMemo(() => [...items].sort((a, b) => t(a.data.name).localeCompare(t(b.data.name), lang)), [items, t, lang]);
  if (items.length === 0)
    return (
      <EmptyState
        illustration={<Mascot who="one" expression="thinking" />}
        title={t(S.facts)}
        text={t(S.factsText)}
        action={
          <LinkButton variant="primary" icon="plus" href="#/categories/fact/new">
            {t(S.addFact)}
          </LinkButton>
        }
      />
    );
  return (
    <ul className="card-grid fact-cards">
      {sorted.map(({ id, data, status }) => {
        const count = [...countAnswers(data, resources).values()].reduce((sum, one) => sum + one, 0);
        const missing = missingAnswers(data, resources).length;
        // An answer without a picture of its own is shown by something that has it.
        const example = (answer: string) => resources.find((thing) => thing.data.attributes[id] === answer)?.data;
        return (
          <li key={id}>
            <a className="item-card fact-card" href={`#${editorPath('attribute', id)}`}>
              <span className="fact-baskets">
                {data.values.slice(0, 8).map((value, i) => {
                  const picture = library.resource(value.iconId ?? '') ?? example(value.id);
                  return (
                    <span key={value.id} style={{ '--color': colorOf(value, i) } as CSSProperties} title={t(value.name)}>
                      {picture && <Picture resource={picture} still alt="" />}
                    </span>
                  );
                })}
                {data.values.length > 8 && <em>+{data.values.length - 8}</em>}
              </span>
              <span className="item-card-text">
                <strong>{t(data.name) || id}</strong>
                <span>{t(data.question)}</span>
                <span>{tn(P.answered, count)}</span>
              </span>
              {status !== 'published' && <StatusBadge status={status} />}
            </a>
            {missing > 0 && (
              <LinkButton variant="secondary" size="sm" icon="magic" className="fact-more" href={`#${editorPath('attribute', id)}?fill`}>
                {tn(P.without, missing)}
              </LinkButton>
            )}
          </li>
        );
      })}
    </ul>
  );
}

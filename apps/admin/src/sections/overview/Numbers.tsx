import { useMemo } from 'react';
import { Icon } from '@zero1/art';
import type { AdminItem } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { useItems } from '../../app/context.tsx';
import { hasCover, ItemLook } from '../releases/ItemLook.tsx';
import { COUNTED } from '../releases/kinds.ts';
import { OP } from './strings.ts';

/** What there is, counted, with the newest of it to look at. */
export function Numbers() {
  const { tn } = useLocale();
  const pictures = useItems('resource');
  const activities = useItems('activity');
  const lessons = useItems('sequence');
  const stories = useItems('mission');
  const packs = useItems('pack');
  const both = useMemo(() => [...stories, ...lessons] as AdminItem[], [stories, lessons]);
  return (
    <ul className="numbers">
      <Number href="#/library" text={tn(COUNTED.resource, pictures.length)} items={pictures} />
      <Number href="#/activities" text={tn(COUNTED.activity, activities.length)} items={activities} />
      <Number href="#/lessons" text={tn(OP.lessons, both.length)} items={both} />
      <Number href="#/packs" text={tn(COUNTED.pack, packs.length)} items={packs} />
    </ul>
  );
}

function Number({ href, text, items }: { href: string; text: string; items: readonly AdminItem[] }) {
  const newest = useMemo(() => [...items].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, items[0] && hasCover(items[0].kind) ? 3 : 4), [items]);
  // The number is the first thing in every language, except where a word says it: "one picture" in Arabic.
  const [, number, words] = /^(\d[\d\s]*)(.*)$/.exec(text) ?? [null, '', text];
  return (
    <li>
      <a href={href} className="number">
        <span className="number-looks">
          {newest.map((item) => (
            <ItemLook key={`${item.kind}:${item.id}`} kind={item.kind} item={item} />
          ))}
          {newest.length === 0 && <Icon name="plus" />}
        </span>
        <span className="number-text">
          {number && <strong>{number.trim()} </strong>}
          <span>{words}</span>
        </span>
      </a>
    </li>
  );
}

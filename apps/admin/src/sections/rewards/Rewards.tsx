import { useDeferredValue, useMemo, useState, type ReactNode } from 'react';
import { Icon, Mascot, RewardArt } from '@zero1/art';
import { LANGS, REWARD_TYPES, searchKey, type AdminItem } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { SortableList } from '@zero1/studio';
import { PresentPicture } from '@zero1/studio/editor/PresentField.tsx';
import { Button, Chip, EmptyState, LinkButton, SearchField, Toggle } from '@zero1/ui';
import { useItems } from '../../app/context.tsx';
import { editorPath } from '../../app/nav.ts';
import { S as APP } from '../../app/strings.ts';
import { Page } from '../../parts/Page.tsx';
import { StatusBadge } from '../../parts/StatusBadge.tsx';
import { S as K } from '../../parts/strings.ts';
import { changeOf } from '../categories/changes.ts';
import { useSpot } from '../categories/spot.ts';
import { useChanges } from '../categories/useChanges.ts';
import { useOrder } from '../categories/useOrder.ts';
import { drawingsFor, type RewardType } from './drawings.ts';
import { placeInWhole } from './order.ts';
import { S, TYPES } from './strings.ts';
import { useGoals } from './useGoals.ts';
import './rewards.css';

type Item = AdminItem<'reward'>;

/** What somebody looked for stays while they open a reward and come back. */
const desk = { type: '' as RewardType | '', words: '' };

export function Screen() {
  const { t } = useLocale();
  const items = useItems('reward');
  const sorted = useMemo(() => [...items].sort((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id)), [items]);
  const { ordered, move } = useRewardOrder(sorted);
  const { sentence, warning } = useGoals();
  const [type, setType] = useState(desk.type);
  const [words, setWords] = useState(desk.words);
  const wanted = useDeferredValue(words);
  Object.assign(desk, { type, words });
  useSpot('rewards');

  const shown = useMemo(() => {
    const parts = searchKey(wanted).split(/\s+/);
    const textOf = ({ data }: Item) => searchKey([sentence(data.rule), ...LANGS.flatMap((lang) => [data.name[lang] ?? '', data.description[lang] ?? ''])].join(' '));
    return ordered.filter((item) => (type === '' || item.data.type === type) && (!wanted.trim() || parts.every((part) => textOf(item).includes(part))));
  }, [ordered, type, wanted, sentence]);

  const add = (
    <LinkButton variant="primary" icon="plus" href="#/rewards/new">
      {t(S.add)}
    </LinkButton>
  );
  if (items.length === 0) return <EmptyState illustration={<Mascot who="zero" expression="happy" />} title={t(S.empty)} text={t(S.emptyText)} action={add} />;
  const ids = (list: readonly Item[]) => list.map(({ id }) => id);
  const showAll = () => {
    setType('');
    setWords('');
  };
  return (
    <Page title={t(APP.rewards)} description={t(S.text)} actions={add} className="rewards">
      <div className="reward-tools">
        <div className="reward-types" role="group" aria-label={t(S.kind)}>
          {REWARD_TYPES.map((one) => (
            <Chip key={one} label={t(TYPES[one])} picture={<RewardArt id={drawingsFor(one)[0]} />} selected={type === one} onSelect={(on) => setType(on ? one : '')} />
          ))}
        </div>
        <SearchField label={t(K.search)} value={words} onChange={setWords} />
      </div>
      {shown.length === 0 ? (
        <EmptyState illustration={<Mascot who="one" expression="thinking" />} title={t(K.nothingFound)} text={t(K.nothingFoundText)} action={<Button onClick={showAll}>{t(K.showAll)}</Button>} />
      ) : (
        <SortableList
          items={shown}
          keyOf={({ id }) => id}
          nameOf={({ id, data }) => t(data.name) || id}
          onMove={(from, to) => {
            const place = placeInWhole(ids(ordered), ids(shown), from, to);
            move(place.from, place.to);
          }}
          className="reward-rows"
        >
          {(item, _, handle) => <Row item={item} place={ordered.indexOf(item) + 1} goal={sentence(item.data.rule)} warning={warning(item.data)} handle={handle} />}
        </SortableList>
      )}
    </Page>
  );
}

function Row({ item, place, goal, warning, handle }: { item: Item; place: number; goal: string; warning: string | null; handle: ReactNode }) {
  const { t, n } = useLocale();
  const { run } = useChanges();
  const { id, data, status } = item;
  const name = t(data.name) || t(S.noName);
  const turn = (enabled: boolean) => run({ change: [changeOf(item, (now) => ({ ...now, enabled }))] }, t(enabled ? S.turnedOn : S.turnedOff, { name }));
  return (
    <div className="reward-row" data-off={!data.enabled || undefined}>
      {handle}
      <a href={`#${editorPath('reward', id)}`}>
        <span className="reward-look" data-type={data.type}>
          <PresentPicture reward={data} />
          <i>{n(place)}</i>
        </span>
        <span className="reward-text">
          <strong>{name}</strong>
          <span>{goal}</span>
          {warning && (
            <span className="reward-warning">
              <Icon name="warning" />
              {warning}
            </span>
          )}
        </span>
        <span className="reward-says">{t(data.description)}</span>
      </a>
      {status !== 'published' && <StatusBadge status={status} />}
      <Toggle label={t(S.canWin, { name })} hideLabel checked={data.enabled} onChange={(enabled) => void turn(enabled)} />
    </div>
  );
}

/** `useOrder` names the kinds it was made for. All it needs is an order, which rewards have as well. */
const useRewardOrder = (items: readonly Item[]) => useOrder(items as unknown as AdminItem<'world'>[]) as unknown as { ordered: Item[]; move(from: number, to: number): void };

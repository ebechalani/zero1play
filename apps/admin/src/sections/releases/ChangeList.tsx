import { useState } from 'react';
import { Icon } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { Badge, Panel, type Tone } from '@zero1/ui';
import { KIND_ICONS } from '../../parts/ItemLink.tsx';
import type { Change, ChangeGroup, ChangeType } from './changes.ts';
import { ItemLook } from './ItemLook.tsx';
import { ItemRow, useShown } from './ItemRow.tsx';
import { COUNTED } from './kinds.ts';
import { More } from './More.tsx';
import { R, RP } from './strings.ts';
import { whenText } from './when.ts';

const TONES: Record<ChangeType, Tone> = { added: 'leaf', changed: 'blue', removed: 'coral' };
/** Pictures stand side by side, everything else below each other. */
const FIRST = { tiles: 12, rows: 5 };
const STEP = { tiles: 240, rows: 60 };

/** Everything that is different, sorted by kind and opened up to the single item. */
export function Changes({ groups, number, text }: { groups: readonly ChangeGroup[]; number: number; text: string }) {
  const { t } = useLocale();
  return (
    <Panel title={t(R.changes)} description={text}>
      {groups.map((group) => (
        // After a release the lists start folded again.
        <Group key={`${number}:${group.kind}`} group={group} />
      ))}
    </Panel>
  );
}

function Group({ group: { kind, changes, counts } }: { group: ChangeGroup }) {
  const { tn } = useLocale();
  const look = kind === 'resource' ? 'tiles' : 'rows';
  const [shown, setShown] = useState(FIRST[look]);
  // When all of them are new, the head says so once.
  const isMixed = (['added', 'changed', 'removed'] as const).filter((type) => counts[type] > 0).length > 1;
  return (
    <section className="changes">
      <h3>
        <Icon name={KIND_ICONS[kind]} />
        {tn(COUNTED[kind], changes.length)}
        <span>
          {(['added', 'changed', 'removed'] as const).map((type) => counts[type] > 0 && (
            <Badge key={type} tone={TONES[type]} dot>
              {tn(RP[type], counts[type])}
            </Badge>
          ))}
        </span>
      </h3>
      <ul className={look === 'tiles' ? 'change-tiles' : 'change-rows'}>
        {changes.slice(0, shown).map((change) => (
          <li key={`${change.type}:${change.id}`}>{look === 'tiles' ? <ChangeTile change={change} isMarked={isMixed} /> : <ChangeRow change={change} isMarked={isMixed} />}</li>
        ))}
      </ul>
      <More of={changes.length} shown={shown} first={FIRST[look]} step={STEP[look]} onShow={setShown} />
    </section>
  );
}

/** Why something that was in the last release is not in the next one. */
function useReason() {
  const { t } = useLocale();
  return ({ item }: Change) => t(!item ? R.wasDeleted : item.status === 'draft' ? R.isDraft : item.status === 'hidden' ? R.isHidden : R.inNoPack);
}

function ChangeTile({ change, isMarked }: { change: Change; isMarked: boolean }) {
  const { t } = useLocale();
  const reason = useReason();
  const { look, name, href } = useShown(change);
  const { kind, type, who } = change;
  return (
    <a className="change-tile" data-type={type} href={href} title={who}>
      <ItemLook kind={kind} item={look} />
      <strong>
        <bdi>{name}</bdi>
      </strong>
      {(isMarked || type === 'removed') && (
        <span className="change-mark" data-type={type}>
          {type === 'removed' ? reason(change) : t(R[type])}
        </span>
      )}
    </a>
  );
}

function ChangeRow({ change, isMarked }: { change: Change; isMarked: boolean }) {
  const { t, lang } = useLocale();
  const reason = useReason();
  const { kind, id, type, item, was, who, at } = change;
  return (
    <ItemRow kind={kind} id={id} item={item} was={was} detail={[who, at && whenText(at, lang)]}>
      {(isMarked || type === 'removed') && <Badge tone={TONES[type]}>{type === 'removed' ? reason(change) : t(R[type])}</Badge>}
    </ItemRow>
  );
}

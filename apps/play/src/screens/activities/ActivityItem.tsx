import type { Activity } from '@zero1/core';
import { isPrintable, LANG_INFO } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { ActivityCover, ENGINE_NAMES } from '@zero1/player';
import { useApp } from '@zero1/runtime';
import { Badge, Button, Checkbox, IconButton, Menu, useToast } from '@zero1/ui';
import { useGo } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { useSaving } from '../../app/saving.ts';
import { dateText } from '../../parts/dates.ts';
import { S } from './strings.ts';

export interface ActivityItemProps {
  activity: Activity;
  /** Null while nothing is being selected. */
  selected: boolean | null;
  onSelect(on: boolean): void;
  onVersions(): void;
  onRemove(): void;
}

/** One game of the teacher, with everything one can do with it. */
export function ActivityItem({ activity, selected, onSelect, onVersions, onRemove }: ActivityItemProps) {
  const app = useApp();
  const { t, listOf, lang } = useLocale();
  const go = useGo();
  const toast = useToast();
  const saving = useSaving();
  const name = t(activity.title) || t(S.noTitle);
  const visible = activity.status === 'published';
  const engine = ENGINE_NAMES[activity.engine.id as keyof typeof ENGINE_NAMES];
  const facts = [engine ? t(engine) : activity.engine.id, listOf(activity.languages.map((id) => LANG_INFO[id].nativeName)), t(S.changed, { date: dateText(activity.updatedAt, lang) })];

  const attempt = async (work: () => Promise<unknown>, done?: string) => {
    try {
      await work();
      if (done) toast.success(done);
    } catch (error) {
      console.error('The activity could not be changed.', error);
      toast.error(t(S.failed));
    }
  };
  return (
    <li className="mine-card" data-selected={selected || undefined}>
      <button
        type="button"
        className="mine-open"
        aria-label={selected === null ? `${t(S.edit)}: ${name}` : t(S.selectOne, { name })}
        onClick={(event) => (selected === null ? void go(paths.studio(activity.id), { origin: event }) : onSelect(!selected))}
      >
        <ActivityCover activity={activity} className="mine-cover" />
      </button>
      {selected !== null && <Checkbox hideLabel className="mine-check" label={t(S.selectOne, { name })} checked={selected} onChange={onSelect} />}
      <div className="mine-about">
        <h2>{name}</h2>
        <p>{facts.join(' · ')}</p>
        {(!visible || activity.origin === 'imported') && (
          <p className="mine-badges">
            {!visible && <Badge icon="eye-off">{t(activity.status === 'draft' ? S.draft : S.hidden)}</Badge>}
            {activity.origin === 'imported' && <Badge icon="import">{t(S.imported)}</Badge>}
          </p>
        )}
      </div>
      <div className="mine-actions">
        <Button variant="primary" icon="play" onClick={(event) => void go(paths.play(activity.id, paths.activities), { origin: event })}>
          {t(S.play)}
        </Button>
        <Button icon="edit" onClick={(event) => void go(paths.studio(activity.id), { origin: event })}>
          {t(S.edit)}
        </Button>
        <Menu
          label={t(S.more, { name })}
          align="end"
          trigger={<IconButton icon="more" label={t(S.more, { name })} className="ms-auto" />}
          entries={[
            { label: t(S.present), icon: 'present', onSelect: () => void go(paths.present(activity.id, paths.activities)) },
            isPrintable(activity, app.engines) && { label: t(S.print), icon: 'print', onSelect: () => void go(paths.worksheet(activity.id, paths.activities)) },
            { label: t(S.export), icon: 'export', hint: t(S.exportHint), onSelect: () => void saving.activities([activity]) },
            'line',
            { label: t(S.duplicate), icon: 'duplicate', onSelect: () => void attempt(() => app.workshop.duplicate(activity), t(S.copied)) },
            { label: t(S.versions), icon: 'history', onSelect: onVersions },
            {
              label: t(visible ? S.hide : S.show),
              icon: visible ? 'eye-off' : 'eye',
              onSelect: () => void attempt(() => app.workshop.setVisible(activity.id, !visible), t(visible ? S.nowHidden : S.nowShown)),
            },
            'line',
            { label: t(S.delete), icon: 'trash', danger: true, onSelect: onRemove },
          ]}
        />
      </div>
    </li>
  );
}

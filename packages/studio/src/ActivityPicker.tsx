import { useDeferredValue, useMemo, useState } from 'react';
import { Icon } from '@zero1/art';
import { usedResourceIds, type Activity } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { ENGINES } from '@zero1/engines/logic.ts';
import { definePlural, defineStrings, useLocale } from '@zero1/i18n';
import { ActivityCover } from '@zero1/player';
import { Button, Dialog, EmptyState, SearchField, Segmented, SelectField } from '@zero1/ui';
import { matches, NO_FILTER, searchText } from './activity-filter.ts';
import { useKindsIn } from './kinds/useKindsIn.ts';
import './activity-picker.css';

const S = defineStrings('studio.activities', {
  title: { en: 'Which games?', fr: 'Quels jeux ?', ar: 'أي ألعاب؟' },
  titleOne: { en: 'Which game?', fr: 'Quel jeu ?', ar: 'أي لعبة؟' },
  search: { en: 'Search by title or picture', fr: 'Chercher par titre ou image', ar: 'البحث بالعنوان أو الصورة' },
  from: { en: 'Where from', fr: 'Provenance', ar: 'المصدر' },
  world: { en: 'World', fr: 'Monde', ar: 'العالم' },
  allWorlds: { en: 'All worlds', fr: 'Tous les mondes', ar: 'كل العوالم' },
  kind: { en: 'Kind of game', fr: 'Type de jeu', ar: 'نوع اللعبة' },
  allKinds: { en: 'All kinds of games', fr: 'Tous les types de jeux', ar: 'كل أنواع الألعاب' },
  add: { en: 'Add', fr: 'Ajouter', ar: 'إضافة' },
  take: { en: 'Take this game', fr: 'Prendre ce jeu', ar: 'اختيار هذه اللعبة' },
  cancel: { en: 'Cancel', fr: 'Annuler', ar: 'إلغاء' },
  none: { en: 'Nothing found', fr: 'Aucun résultat', ar: 'لا توجد نتائج' },
  noneText: { en: 'Try another word, or look in the other group.', fr: 'Essayez un autre mot ou cherchez dans l’autre groupe.', ar: 'جرّب كلمة أخرى أو ابحث في المجموعة الأخرى.' },
});
const CHOSEN = definePlural('studio.activities.chosen', {
  en: { one: '{count} game chosen', other: '{count} games chosen' },
  fr: { one: '{count} jeu choisi', other: '{count} jeux choisis' },
  ar: { zero: 'لم تُختر أي لعبة', one: 'اختيرت لعبة واحدة', two: 'اختيرت لعبتان', few: 'اختيرت {count} ألعاب', many: 'اختيرت {count} لعبة', other: 'اختيرت {count} لعبة' },
});

export interface ActivityGroup {
  id: string;
  label: string;
  activities: readonly Activity[];
}

export interface ActivityPickerProps {
  open: boolean;
  onClose(): void;
  /** Gets the chosen ids in the order they were chosen. */
  onPick(ids: string[]): void;
  /** Such as "My games" and "From the worlds". The first one with something in it is shown first. */
  groups: readonly ActivityGroup[];
  /** Only one game is wanted. */
  single?: boolean;
}

/** Choose one or more games, for a lesson, a story or a pack. */
export function ActivityPicker(props: ActivityPickerProps) {
  // Starts afresh every time it opens, and keeps its content while it closes.
  const [openings, setOpenings] = useState(0);
  const [wasOpen, setWasOpen] = useState(false);
  if (props.open !== wasOpen) {
    setWasOpen(props.open);
    if (props.open) setOpenings(openings + 1);
  }
  return <Picker key={openings} {...props} />;
}

function Picker({ open, onClose, onPick, groups, single = false }: ActivityPickerProps) {
  const { t, tn } = useLocale();
  const library = useLibrary();
  const [groupId, setGroupId] = useState(() => (groups.find((group) => group.activities.length > 0) ?? groups[0]).id);
  const [filter, setFilter] = useState(NO_FILTER);
  const [chosen, setChosen] = useState<string[]>([]);
  const wanted = useDeferredValue(filter);
  const group = groups.find((entry) => entry.id === groupId) ?? groups[0];
  const all = useMemo(
    () => group.activities.map((activity) => ({ activity, text: searchText(activity, library, usedResourceIds(activity, ENGINES)) })),
    [group, library],
  );
  const shown = all.filter(({ activity, text }) => matches(activity, text, wanted));
  const kinds = useKindsIn(group.activities);
  const worlds = library.catalog.worlds.filter((world) => group.activities.some((activity) => activity.worldId === world.id));
  const change = (part: Partial<typeof filter>) => setFilter((old) => ({ ...old, ...part }));
  const toggle = (id: string) => setChosen((ids) => (single ? [id] : ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]));

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="xl"
      icon="activities"
      title={t(single ? S.titleOne : S.title)}
      onSubmit={() => chosen.length > 0 && onPick(chosen)}
      footer={
        <>
          <span className="me-auto" role="status">
            {!single && tn(CHOSEN, chosen.length)}
          </span>
          <Button onClick={onClose}>{t(S.cancel)}</Button>
          <Button variant="primary" type="submit" icon={single ? 'check' : 'plus'} disabled={chosen.length === 0}>
            {t(single ? S.take : S.add)}
          </Button>
        </>
      }
    >
      <div className="activity-picker">
        <div className="activity-picker-tools">
          {groups.length > 1 && (
            <Segmented
              hideLabel
              label={t(S.from)}
              value={group.id}
              onChange={(id) => {
                setGroupId(id);
                change({ worldId: '', engineId: '' });
              }}
              options={groups.map(({ id, label }) => ({ value: id, label }))}
            />
          )}
          <SearchField className="activity-picker-search" label={t(S.search)} placeholder={t(S.search)} value={filter.words} onChange={(words) => change({ words })} data-autofocus />
          {worlds.length > 1 && (
            <SelectField
              hideLabel
              label={t(S.world)}
              value={filter.worldId}
              onChange={(worldId) => change({ worldId })}
              options={[{ value: '', label: t(S.allWorlds) }, ...worlds.map((world) => ({ value: world.id, label: t(world.name) }))]}
            />
          )}
          <SelectField
            hideLabel
            label={t(S.kind)}
            value={filter.engineId}
            onChange={(engineId) => change({ engineId })}
            options={[{ value: '', label: t(S.allKinds) }, ...kinds]}
          />
        </div>
        {shown.length === 0 ? (
          <EmptyState title={t(S.none)} text={t(S.noneText)} />
        ) : (
          <ul className="activity-picker-list">
            {shown.map(({ activity }) => {
              const place = chosen.indexOf(activity.id);
              return (
                <li key={activity.id}>
                  <button type="button" aria-pressed={place >= 0} onClick={() => toggle(activity.id)}>
                    <ActivityCover activity={activity} className="activity-picker-cover" />
                    <span>{t(activity.title)}</span>
                    {place >= 0 && (
                      <span className="activity-picker-place" aria-hidden>
                        {single ? <Icon name="check" /> : place + 1}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Dialog>
  );
}

import { useMemo, useState } from 'react';
import { LANGS, searchKey, type Catalog, type LocalizedText } from '@zero1/core';
import { useLocale, type Translatable } from '@zero1/i18n';
import { Button, Checkbox, Chip, Dialog, Field, SearchField } from '@zero1/ui';
import { AgesField } from './AgesField.tsx';
import { useEditor } from './context.ts';
import { S } from './strings.ts';

/** For whom the game is and what it is good for. */
export function GoalsPanel() {
  const { activity, change, library } = useEditor();
  const { t } = useLocale();
  const { catalog } = library;
  const skills = useMemo<Entry[]>(
    () => catalog.skills.map(({ id, name, worldId }) => ({ id, name, group: catalog.worlds.find((world) => world.id === worldId)?.name ?? S.other })),
    [catalog],
  );
  const objectives = useMemo(() => objectivesOf(catalog), [catalog]);
  return (
    <>
      <AgesField value={activity.ageRange} onChange={(ageRange) => change((now) => ({ ...now, ageRange }))} />
      <EntryPicker label={t(S.skills)} help={t(S.skillsHelp)} add={t(S.addSkill)} entries={skills} value={activity.skills} most={20} onChange={(ids) => change((now) => ({ ...now, skills: ids }))} />
      {objectives.length > 0 && (
        <EntryPicker
          label={t(S.objectives)}
          help={catalog.curriculum.some((node) => node.sample) ? t(S.sample) : undefined}
          add={t(S.addObjective)}
          entries={objectives}
          value={activity.objectiveIds}
          most={40}
          onChange={(objectiveIds) => change((now) => ({ ...now, objectiveIds }))}
        />
      )}
    </>
  );
}

interface Entry {
  id: string;
  name: Translatable;
  /** Heading above it. Entries with the same one stand together. */
  group: Translatable;
}

/** The objectives and competencies of the curriculum, each below its way through grade, term and unit. */
function objectivesOf({ curriculum }: Catalog): Entry[] {
  const byId = new Map(curriculum.map((node) => [node.id, node]));
  return curriculum
    .filter(({ level }) => level === 'objective' || level === 'competency')
    .map((node) => {
      const way: LocalizedText[] = [];
      for (let up = node.parentId ? byId.get(node.parentId) : undefined; up; up = up.parentId ? byId.get(up.parentId) : undefined) {
        if (up.level !== 'curriculum' && up.level !== 'objective') way.unshift(up.title);
      }
      const joined = Object.fromEntries(LANGS.map((lang) => [lang, way.map((title) => title[lang] ?? title.en ?? '').join(' · ')]));
      return { id: node.id, name: node.title, group: joined };
    });
}

/** Choose several from a long list, with a search. */
function EntryPicker({ label, help, add, entries, value, most, onChange }: { label: string; help?: string; add: string; entries: Entry[]; value: readonly string[]; most: number; onChange(ids: string[]): void }) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [words, setWords] = useState('');
  const wanted = searchKey(words);
  const found = entries.filter(({ name, group }) => searchKey(`${t(name)} ${t(group)}`).includes(wanted));
  const groups = [...new Set(found.map(({ group }) => t(group)))];
  const toggle = (id: string, on: boolean) => onChange(on ? [...value, id] : value.filter((one) => one !== id));
  return (
    <Field group label={label} help={help}>
      {value.length > 0 && (
        <div className="ed-chips">
          {value.map((id) => {
            const entry = entries.find((one) => one.id === id);
            return <Chip key={id} label={entry ? t(entry.name) : id} onRemove={() => toggle(id, false)} />;
          })}
        </div>
      )}
      <Button size="sm" icon="plus" onClick={() => setOpen(true)}>
        {add}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        size="md"
        icon="curriculum"
        title={label}
        description={help}
        footer={
          <Button variant="primary" onClick={() => setOpen(false)}>
            {t(S.done)}
          </Button>
        }
      >
        <div className="ed-entries">
          <SearchField label={t(S.search)} value={words} onChange={setWords} data-autofocus />
          {groups.length === 0 && <p role="status">{t(S.nothingFound)}</p>}
          {groups.map((group) => (
            <fieldset key={group}>
              <legend>{group}</legend>
              {found
                .filter((entry) => t(entry.group) === group)
                .map(({ id, name }) => (
                  <Checkbox key={id} label={t(name)} checked={value.includes(id)} disabled={!value.includes(id) && value.length >= most} onChange={(on) => toggle(id, on)} />
                ))}
            </fieldset>
          ))}
        </div>
      </Dialog>
    </Field>
  );
}

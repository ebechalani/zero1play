import { useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { SelectField } from '@zero1/ui';
import { S as C } from '../categories/strings.ts';
import { CLASSROOM } from '../worlds/games.ts';
import { IslandLook } from '../worlds/IslandLook.tsx';
import { S } from './strings.ts';

/** The world of a game, with a look at its island. */
export function WorldField({ value, onChange }: { value: string | null; onChange(worldId: string | null): void }) {
  const { t } = useLocale();
  const { worlds } = useLibrary().catalog;
  const world = worlds.find(({ id }) => id === value);
  return (
    <div className="world-field">
      {world && (
        <span aria-hidden>
          <IslandLook world={world} />
        </span>
      )}
      <SelectField
        label={t(C.world)}
        value={world?.id ?? ''}
        onChange={(id) => onChange(id || null)}
        options={[
          { value: '', label: t(S.noWorld) },
          ...worlds.filter((one) => one.id !== CLASSROOM || one === world).sort((a, b) => a.order - b.order).map((one) => ({ value: one.id, label: t(one.name) || one.id })),
        ]}
      />
    </div>
  );
}

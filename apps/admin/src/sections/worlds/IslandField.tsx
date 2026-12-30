import { useState } from 'react';
import { isIsland } from '@zero1/art';
import type { FileRef, World } from '@zero1/core';
import { useT } from '@zero1/i18n';
import { WorldPicture } from '@zero1/player';
import { Button, Field, FileDrop } from '@zero1/ui';
import { useTakeFile } from '../library/thing/useTakeFile.ts';
import { S } from './strings.ts';

const PICTURES = ['image/png', 'image/webp', 'image/svg+xml', 'image/jpeg'];

/** What stands for the world on the map. The islands of the app are drawn; a new world gets a picture. */
export function IslandField({ world, onChange }: { world: World; onChange(image: FileRef | null): void }) {
  const t = useT();
  const take = useTakeFile();
  const [isBusy, setIsBusy] = useState(false);
  const add = async (file: File) => {
    setIsBusy(true);
    const image = await take(file, 'image', () => void add(file));
    setIsBusy(false);
    if (image) onChange(image);
  };
  const isOwn = !isIsland(world.id);
  return (
    <Field group label={t(S.island)}>
      <div className="island-field">
        <span className="island-field-look">
          <WorldPicture world={world} />
        </span>
        <div>
          <p className="quiet">{t(isOwn ? (world.image ? S.islandHelp : S.islandNone) : S.islandOwn)}</p>
          {isOwn && <FileDrop label={t(S.islandChoose)} hideLabel accept={PICTURES} icon="image" busy={isBusy} onFiles={([file]) => void add(file)} help={!world.image && t(S.islandHelp)} />}
          {isOwn && world.image && (
            <Button size="sm" icon="trash" onClick={() => onChange(null)}>
              {t(S.islandRemove)}
            </Button>
          )}
        </div>
      </div>
    </Field>
  );
}

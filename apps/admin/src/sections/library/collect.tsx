// Putting things into a collection, one that exists or a new one.
import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router';
import { newId, zCollection } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Button, Dialog, SelectField, TextField, useToast } from '@zero1/ui';
import { useItems, useWorkspace } from '../../app/context.tsx';
import { useAttempt } from '../../app/errors.ts';
import { S } from './strings.ts';

const NEW = 'new';

/** Adds things to a collection, or makes one for them. True when it worked. */
function useCollect() {
  const { t, lang } = useLocale();
  const workspace = useWorkspace();
  const attempt = useAttempt();
  const toast = useToast();
  const navigate = useNavigate();
  return useCallback(
    async (thingIds: readonly string[], collection: { id: string } | { name: string }): Promise<boolean> => {
      const known = 'id' in collection ? workspace.item('collection', collection.id) : undefined;
      const id = known?.id ?? newId('col');
      const data = known?.data ?? zCollection.parse({ id, name: { [lang]: 'name' in collection ? collection.name.trim() : '' }, resourceIds: [] });
      const saved = await attempt(() =>
        workspace.save({
          kind: 'collection', id, status: known?.status ?? 'draft', inCore: known?.inCore ?? true, baseVersion: known?.version ?? null,
          data: { ...data, resourceIds: [...new Set([...data.resourceIds, ...thingIds])] },
        }),
      );
      if (saved) toast.success(t(S.added, { name: t(saved.data.name) }), { action: { label: t(S.open), onAction: () => void navigate(`/collections/${id}`) } });
      return saved !== undefined;
    },
    [t, lang, workspace, attempt, toast, navigate],
  );
}

/** Asks for the collection. */
export function CollectDialog({ thingIds, open, onClose }: { thingIds: readonly string[]; open: boolean; onClose(): void }) {
  const { t } = useLocale();
  const collections = useItems('collection');
  const collect = useCollect();
  const [chosen, setChosen] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  // Nothing is suggested when there is a choice: thirty things in the wrong collection are a nuisance.
  const id = chosen ?? (collections.length > 0 ? '' : NEW);
  const isReady = id === NEW ? name.trim() !== '' : id !== '';
  const add = async () => {
    if (!isReady || busy) return;
    setBusy(true);
    const done = await collect(thingIds, id === NEW ? { name } : { id });
    setBusy(false);
    if (!done) return;
    setName('');
    setChosen(null);
    onClose();
  };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      icon="collection"
      title={t(S.addTo)}
      onSubmit={() => void add()}
      footer={
        <>
          <Button onClick={onClose}>{t(S.cancel)}</Button>
          <Button type="submit" variant="primary" disabled={!isReady} loading={busy}>
            {t(S.add)}
          </Button>
        </>
      }
    >
      <div className="library-form">
        <SelectField
          label={t(S.collection)}
          value={id}
          onChange={setChosen}
          options={[...(id ? [] : [{ value: '', label: t(S.chooseCollection), disabled: true }]), { value: NEW, label: t(S.newCollection) }, ...collections.map((item) => ({ value: item.id, label: t(item.data.name) || item.id }))]}
        />
        {id === NEW && <TextField autoFocus label={t(S.collectionName)} value={name} onChange={setName} maxLength={120} />}
      </div>
    </Dialog>
  );
}

// Putting things into a collection, one that exists or a new one.
import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router';
import { AdminError, newId, zCollection, type SaveInput } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Button, Dialog, SelectField, TextField, useToast } from '@zero1/ui';
import { useItems, useWorkspace } from '../../app/context.tsx';
import { useAttempt } from '../../app/errors.ts';
import { S } from './strings.ts';

const NEW = 'new';

/** Adds things to a collection, or makes one with this name for them. True when it worked. */
function useCollect() {
  const { t, lang } = useLocale();
  const workspace = useWorkspace();
  const attempt = useAttempt();
  const toast = useToast();
  const navigate = useNavigate();
  return useCallback(
    async (thingIds: readonly string[], id: string, newName?: string): Promise<boolean> => {
      const saved = await attempt(() =>
        workspace.change((): SaveInput[] => {
          // As it is by now: somebody else may have put something into it as well.
          const known = workspace.item('collection', id);
          if (!known && newName === undefined) throw new AdminError('not-found', id);
          const data = known?.data ?? zCollection.parse({ id, name: {}, resourceIds: [] });
          const next = { ...data, name: newName === undefined ? data.name : { ...data.name, [lang]: newName }, resourceIds: [...new Set([...data.resourceIds, ...thingIds])] };
          return [{ kind: 'collection', id, data: next, status: known?.status ?? 'draft', inCore: known?.inCore ?? true, baseVersion: known?.version ?? null }];
        }),
      );
      if (saved) toast.success(t(S.added, { name: t(workspace.item('collection', id)?.data.name) }), { action: { label: t(S.open), onAction: () => void navigate(`/collections/${id}`) } });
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
  /** Of a new collection. It stays the same while the window is open. When only the answer gets lost, there are not two of them. */
  const [fresh, setFresh] = useState(() => newId('col'));
  const [busy, setBusy] = useState(false);
  // Nothing is suggested when there is a choice: thirty things in the wrong collection are a nuisance.
  const id = chosen ?? (collections.length > 0 ? '' : NEW);
  const isReady = id === NEW ? name.trim() !== '' : id !== '';
  const close = () => {
    setFresh(newId('col'));
    onClose();
  };
  const add = async () => {
    if (!isReady || busy) return;
    setBusy(true);
    const done = await (id === NEW ? collect(thingIds, fresh, name.trim()) : collect(thingIds, id));
    setBusy(false);
    if (!done) return;
    setName('');
    setChosen(null);
    close();
  };
  return (
    <Dialog
      open={open}
      onClose={close}
      size="sm"
      icon="collection"
      title={t(S.addTo)}
      onSubmit={() => void add()}
      footer={
        <>
          <Button onClick={close}>{t(S.cancel)}</Button>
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

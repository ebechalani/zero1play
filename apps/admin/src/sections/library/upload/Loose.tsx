import { useDeferredValue, useMemo, useState } from 'react';
import { Icon } from '@zero1/art';
import { LANG_INFO, LANGS, newId, nowIso, zResource, type FileRef, type Resource } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Button, IconButton, Panel, SelectField, useToast } from '@zero1/ui';
import { useWorkspace } from '../../../app/context.tsx';
import { useAttempt } from '../../../app/errors.ts';
import { NO_CATEGORY, type Thing } from '../find.ts';
import { ListenButton } from '../ListenButton.tsx';
import { changeThings } from '../save.ts';
import { P, S } from '../strings.ts';
import { ThingPicker } from '../ThingPicker.tsx';
import { Look } from '../Tiles.tsx';
import { useFirst } from '../useFirst.tsx';
import { nameFinder, readFileName } from './guess.ts';
import { NO_RIGHTS, uploadsOf, type Upload, type Use } from './uploads.ts';

/** What a loose file is about to become. */
interface Plan {
  upload: Upload;
  use: Use;
  thing: Resource | undefined;
  /** It takes the place of something that the thing has already. */
  replaces: boolean;
  isReady: boolean;
}

const hasIt = (thing: Resource, use: Use, file: FileRef) => {
  if (use === 'own') return false;
  if (use === 'animation') return Boolean(thing.animation) && thing.animation!.hash !== file.hash;
  return use !== 'noise' && Boolean(thing.audio[use]) && thing.audio[use]!.hash !== file.hash;
};

function withFile(data: Resource, use: Exclude<Use, 'own'>, file: FileRef): Resource {
  if (use === 'animation') return { ...data, animation: file };
  if (use === 'noise') return { ...data, sounds: [...data.sounds.filter(({ hash }) => hash !== file.hash), file].slice(-8) };
  return { ...data, audio: { ...data.audio, [use]: file } };
}

/** Sounds and animations that are stored, but belong to nothing yet. Their names suggest where they go; a person decides. */
export function Loose({ uploads, fresh }: { uploads: readonly Upload[]; fresh: ReadonlyMap<string, unknown> }) {
  const { t, tn } = useLocale();
  const library = useLibrary();
  const workspace = useWorkspace();
  const attempt = useAttempt();
  const toast = useToast();
  const queue = uploadsOf(workspace);
  const [busy, setBusy] = useState(false);
  const resources = useDeferredValue(library.resources());
  const names = useMemo(() => nameFinder(resources), [resources]);

  const plans = uploads.map((upload): Plan => {
    const { words, lang, isNoise } = readFileName(upload.name);
    const match = names.find(words, lang, ({ id, kind }) => fresh.has(id) && kind !== 'sound');
    const thing = upload.thingId ? library.resource(upload.thingId) : match?.resource;
    const guessed = isNoise && thing ? 'noise' : (lang ?? match?.lang ?? 'own');
    const use = upload.use ?? (upload.file!.mime === 'application/json' ? 'animation' : guessed);
    const isReady = use === 'own' || thing !== undefined;
    return { upload, use, thing, isReady, replaces: thing !== undefined && hasIt(thing, use, upload.file!) };
  });
  const sure = plans.filter(({ isReady, replaces }) => isReady && !replaces);
  const { shown, button } = useFirst(plans);

  const accept = async (wanted: readonly Plan[]) => {
    setBusy(true);
    let done = 0;
    for (const plan of wanted) {
      if (!(await attempt(() => attach(plan)))) break;
      done++;
    }
    if (done > 0) toast.success(tn(P.attached, done));
    setBusy(false);
  };

  /** Everything a plan says, saved and taken off the list. */
  const attach = async ({ upload, use, thing }: Plan): Promise<true> => {
    const file = upload.file!;
    if (use === 'own') {
      const { words, lang } = readFileName(upload.name);
      const id = newId('snd');
      const now = nowIso();
      const data = zResource.parse({
        id, version: 1, kind: 'sound', category: NO_CATEGORY, name: words ? { [lang ?? 'en']: words } : {},
        sounds: [file], rights: NO_RIGHTS, createdAt: now, updatedAt: now,
      });
      await workspace.save({ kind: 'resource', id, data, status: 'draft', inCore: true, baseVersion: null });
      queue.change(upload.key, { state: 'saved', thingId: id });
    } else {
      await changeThings(workspace, [thing!.id], (one: Thing) => ({ ...one, data: withFile(one.data, use, file) }));
      queue.forget([upload.key]);
    }
    return true;
  };

  return (
    <Panel
      title={t(S.findPlace)}
      description={t(S.findPlaceText)}
      className="library-loose"
      actions={
        sure.length > 1 && (
          <Button variant="primary" size="sm" icon="check" loading={busy} onClick={() => void accept(sure)}>
            {tn(P.useAll, sure.length)}
          </Button>
        )
      }
    >
      <ul>
        {shown.map((plan) => (
          <LooseRow key={plan.upload.key} plan={plan} isBusy={busy} onAccept={() => void accept([plan])} onLeaveOut={() => queue.forget([plan.upload.key])} onChange={(change) => queue.change(plan.upload.key, change)} />
        ))}
      </ul>
      {button}
    </Panel>
  );
}

interface LooseRowProps {
  plan: Plan;
  isBusy: boolean;
  onAccept(): void;
  onLeaveOut(): void;
  onChange(change: Pick<Partial<Upload>, 'use' | 'thingId'>): void;
}

function LooseRow({ plan: { upload, use, thing, replaces, isReady }, isBusy, onAccept, onLeaveOut, onChange }: LooseRowProps) {
  const { t } = useLocale();
  const [picking, setPicking] = useState(false);
  const isAnimation = upload.file!.mime === 'application/json';
  const uses: { value: Use; label: string }[] = isAnimation
    ? [{ value: 'animation', label: t(S.asAnimation) }]
    : [...LANGS.map((lang) => ({ value: lang, label: t(S.asVoice, { language: LANG_INFO[lang].nativeName }) })), { value: 'noise', label: t(S.asNoise) }, { value: 'own', label: t(S.asOwn) }];
  return (
    <li>
      {isAnimation ? (
        <span className="library-loose-sign">
          <Icon name="motion" />
        </span>
      ) : (
        <ListenButton file={upload.file!} name={upload.name} />
      )}
      <strong>
        <bdi>{upload.name}</bdi>
      </strong>
      <SelectField<Use> label={t(S.use)} hideLabel value={use} onChange={(next) => onChange({ use: next })} options={uses} disabled={isAnimation} />
      {use !== 'own' && (
        <button type="button" className="library-loose-thing" data-empty={!thing || undefined} onClick={() => setPicking(true)}>
          {thing ? <Look resource={thing} /> : <Icon name="search" className="library-sign" />}
          <span>
            {thing && <small>{t(S.belongsTo)}</small>}
            {thing ? t(thing.name) || thing.id : t(S.chooseThing)}
          </span>
        </button>
      )}
      {replaces && <em>{t(S.replaces)}</em>}
      <span className="page-actions">
        <Button size="sm" icon="check" disabled={!isReady || isBusy} onClick={onAccept}>
          {t(S.yes)}
        </Button>
        <IconButton size="sm" icon="close" label={t(S.leaveOutOne, { name: upload.name })} onClick={onLeaveOut} />
      </span>
      {picking && <ThingPicker open title={t(S.chooseThing)} isOffered={({ data }) => isAnimation || data.kind !== 'sound'} onPick={(thingId) => onChange({ thingId, use })} onClose={() => setPicking(false)} />}
    </li>
  );
}

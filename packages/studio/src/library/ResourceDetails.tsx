import { useState } from 'react';
import { useAudio, useCanSpeak } from '@zero1/audio';
import { hasText, LANG_INFO, LANGS, tagNames, type Lang, type LocalizedText, type Resource } from '@zero1/core';
import { Picture, useFileUrl, useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Button, Dialog, IconButton, LocalizedField, Menu, TextField, useToast } from '@zero1/ui';
import { useStudio, useStudioNotes } from '../host.tsx';
import { S } from './strings.ts';

/** A picture up close: what it is called and how that sounds, and what one can keep about it. */
export function ResourceDetails({ resource }: { resource: Resource | null }) {
  const { t } = useLocale();
  const { catalog } = useLibrary();
  const { notes } = useStudio();
  const toast = useToast();
  const favorite = useStudioNotes((state) => (resource ? (state.notes.get(resource.id)?.favorite ?? false) : false));
  const [renaming, setRenaming] = useState(false);
  if (!resource) {
    return (
      <aside className="lib-details" aria-label={t(S.about)}>
        <p className="lib-details-hint">{t(S.aboutHint)}</p>
      </aside>
    );
  }
  const category = catalog.categories.find((one) => one.id === resource.category);
  const group = category?.subcategories.find((one) => one.id === resource.subcategory);
  const facts = Object.entries(resource.attributes).map(([id, value]) => catalog.attributes.find((attribute) => attribute.id === id)?.values.find((one) => one.id === value)?.name);
  const words = new Set([category?.name, group?.name, ...facts, ...resource.tags.map(tagNames(catalog))].map((word) => t(word)).filter(Boolean));
  const failed = (error: unknown) => {
    console.error('The note could not be saved.', error);
    toast.error(t(S.failed));
  };
  return (
    <aside className="lib-details" aria-label={t(S.about)}>
      <div className="lib-details-picture" data-scene={resource.kind === 'background' || undefined}>
        <Picture resource={resource} alt="" />
      </div>
      <div className="lib-details-head">
        <h3>{t(resource.name) || t(S.noName)}</h3>
        <IconButton
          icon={favorite ? 'heart' : 'heart-outline'}
          label={t(favorite ? S.removeFavorite : S.addFavorite)}
          pressed={favorite}
          className="lib-heart"
          onClick={() => void notes.toggleFavorite(resource.id).catch(failed)}
        />
      </div>
      <ul className="lib-names">
        {LANGS.map((lang) => (
          <NameLine key={`${resource.id}-${lang}`} resource={resource} lang={lang} />
        ))}
      </ul>
      {words.size > 0 && (
        <ul className="lib-facts">
          {[...words].map((word) => (
            <li key={word}>{word}</li>
          ))}
        </ul>
      )}
      <div className="lib-details-tools">
        {resource.sounds[0] && <SoundButton resource={resource} />}
        <CollectMenu resourceIds={[resource.id]} />
        <Button size="sm" variant="quiet" icon="edit" onClick={() => setRenaming(true)}>
          {t(S.ownNames)}
        </Button>
      </div>
      <Rename key={resource.id} resource={resource} open={renaming} onClose={() => setRenaming(false)} />
    </aside>
  );
}

function NameLine({ resource, lang }: { resource: Resource; lang: Lang }) {
  const { t, spoken } = useLocale();
  const audio = useAudio();
  const { url } = useFileUrl(resource.audio[lang]);
  const canSpeak = useCanSpeak(lang);
  const known = hasText(resource.name, lang);
  const { nativeName, dir } = LANG_INFO[lang];
  return (
    <li data-missing={!known || undefined}>
      <small>{nativeName}</small>
      <span lang={lang} dir={dir}>
        {known ? resource.name[lang] : t(S.noName)}
      </span>
      {known && (url || canSpeak) && (
        <IconButton
          icon="sound"
          size="sm"
          label={t(S.listenIn, { language: nativeName })}
          onClick={() => void audio.say(spoken({ [lang]: resource.name[lang] }), lang, { recording: url })}
        />
      )}
    </li>
  );
}

function SoundButton({ resource }: { resource: Resource }) {
  const { t } = useLocale();
  const audio = useAudio();
  const { url } = useFileUrl(resource.sounds[0]);
  return (
    <Button size="sm" icon="waveform" disabled={!url} onClick={() => url && void audio.playUrl(url)}>
      {t(S.itsSound)}
    </Button>
  );
}

/** The teacher's own names. The library itself is never changed. */
function Rename({ resource, open, onClose }: { resource: Resource; open: boolean; onClose(): void }) {
  const { t } = useLocale();
  const { notes } = useStudio();
  const toast = useToast();
  const [name, setName] = useState<LocalizedText>(resource.name);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setName(resource.name);
  }
  const save = async () => {
    try {
      // Only what differs is the teacher's own. The rest may still be corrected by an update of the library.
      const own = Object.fromEntries(LANGS.filter((lang) => name[lang]?.trim() && name[lang] !== resource.name[lang]).map((lang) => [lang, name[lang]!.trim()]));
      if (Object.keys(own).length > 0) await notes.annotate(resource.id, { name: own });
      onClose();
    } catch (error) {
      console.error('The names could not be saved.', error);
      toast.error(t(S.failed));
    }
  };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      icon="edit"
      title={t(S.ownNames)}
      description={t(S.ownNamesText)}
      onSubmit={() => void save()}
      footer={
        <>
          <Button onClick={onClose}>{t(S.cancel)}</Button>
          <Button variant="primary" type="submit">
            {t(S.save)}
          </Button>
        </>
      }
    >
      <LocalizedField label={t(S.name)} layout="stack" value={name} onChange={setName} maxLength={60} />
    </Dialog>
  );
}

/** Puts pictures into one of the teacher's own collections, or into a new one. */
export function CollectMenu({ resourceIds, label }: { resourceIds: readonly string[]; label?: string }) {
  const { t } = useLocale();
  const { notes } = useStudio();
  const toast = useToast();
  const collections = useStudioNotes((state) => state.collections);
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState('');

  const attempt = async (work: () => Promise<string>) => {
    try {
      toast.success(await work());
      return true;
    } catch (error) {
      console.error('The collection could not be saved.', error);
      toast.error(t(S.failed));
      return false;
    }
  };
  const create = async () => {
    const done = await attempt(async () => {
      const collection = await notes.saveCollection({ name, resourceIds: [...resourceIds] });
      return t(S.inCollection, { name: collection.name });
    });
    if (done) setNaming(false);
  };
  const start = () => {
    setName('');
    setNaming(true);
  };
  const button = (
    <Button size="sm" variant="quiet" icon="collection">
      {label ?? t(S.collect)}
    </Button>
  );
  return (
    <>
      {collections.length === 0 ? (
        <Button size="sm" variant="quiet" icon="collection" onClick={start}>
          {label ?? t(S.collect)}
        </Button>
      ) : (
        <Menu
          label={label ?? t(S.collect)}
          trigger={button}
          entries={[
            ...collections.map((collection) => {
              const inside = resourceIds.every((id) => collection.resourceIds.includes(id));
              return {
                label: collection.name,
                checked: inside,
                onSelect: () =>
                  void attempt(async () => {
                    const others = collection.resourceIds.filter((id) => !resourceIds.includes(id));
                    await notes.saveCollection({ ...collection, resourceIds: inside ? others : [...others, ...resourceIds] });
                    return t(inside ? S.outOfCollection : S.inCollection, { name: collection.name });
                  }),
              };
            }),
            'line' as const,
            { label: t(S.newCollection), icon: 'plus' as const, onSelect: start },
          ]}
        />
      )}
      <Dialog
        open={naming}
        onClose={() => setNaming(false)}
        size="sm"
        icon="collection"
        title={t(S.newCollection)}
        onSubmit={() => name.trim() && void create()}
        footer={
          <>
            <Button onClick={() => setNaming(false)}>{t(S.cancel)}</Button>
            <Button variant="primary" type="submit" disabled={!name.trim()}>
              {t(S.save)}
            </Button>
          </>
        }
      >
        <TextField label={t(S.collectionName)} value={name} onChange={setName} placeholder={t(S.collectionHint)} maxLength={60} data-autofocus />
      </Dialog>
    </>
  );
}

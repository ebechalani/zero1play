import { duplicateStory, LANG_INFO, storyActivityIds, storyLangs, type Mission } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { StoryCover } from '@zero1/player';
import { useApp } from '@zero1/runtime';
import { Badge, Button, IconButton, Menu, useToast } from '@zero1/ui';
import { useGo } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { useSaving } from '../../app/saving.ts';
import { dateText } from '../../parts/dates.ts';
import { GAMES, S } from './strings.ts';

/** One story of the teacher, like a poster, with everything one can do with it. */
export function StoryItem({ story }: { story: Mission }) {
  const app = useApp();
  const { t, tn, lang } = useLocale();
  const go = useGo();
  const toast = useToast();
  const saving = useSaving();
  const name = t(story.title) || t(S.noTitle);
  const isVisible = story.status === 'published';
  const facts = [tn(GAMES, storyActivityIds(story).length), storyLangs(story).map((id) => LANG_INFO[id].nativeName).join(', '), t(S.changed, { date: dateText(story.updatedAt, lang) })];
  const edit = (origin: Element) => void go(paths.storyEditor(story.id), { origin });

  const attempt = async (work: () => Promise<unknown>) => {
    try {
      await work();
    } catch (error) {
      console.error('The story could not be changed.', error);
      toast.error(t(S.failed));
    }
  };
  const duplicate = () =>
    attempt(async () => {
      await app.workshop.saveStory(duplicateStory(story));
      toast.success(t(S.copied));
    });
  const show = (on: boolean) =>
    attempt(async () => {
      await app.workshop.saveStory({ ...story, status: on ? 'published' : 'hidden' });
      toast.success(t(on ? S.nowShown : S.nowHidden));
    });
  const remove = () =>
    attempt(async () => {
      const putBack = await app.workshop.removeStory(story.id);
      toast.success(t(S.deleted, { name }), { action: { label: t(S.undo), onAction: () => void putBack() }, duration: 10_000 });
    });

  return (
    <li className="mine-card">
      <button type="button" className="mine-open" aria-label={`${t(S.edit)}: ${name}`} onClick={(event) => edit(event.currentTarget)}>
        <StoryCover story={story} plain className="mine-cover" />
      </button>
      <div className="mine-about">
        <h2>{name}</h2>
        <p>{facts.filter(Boolean).join(' · ')}</p>
        {(!isVisible || story.origin === 'imported') && (
          <p className="mine-badges">
            {!isVisible && <Badge icon="eye-off">{t(story.status === 'draft' ? S.draft : S.hidden)}</Badge>}
            {story.origin === 'imported' && <Badge icon="import">{t(S.imported)}</Badge>}
          </p>
        )}
      </div>
      <div className="mine-actions">
        <Button variant="primary" icon="play" onClick={(event) => void go(paths.story(story.id, paths.shelf('stories')), { origin: event })}>
          {t(S.play)}
        </Button>
        <Button icon="edit" onClick={(event) => edit(event.currentTarget)}>
          {t(S.edit)}
        </Button>
        <Menu
          label={t(S.more, { name })}
          align="end"
          trigger={<IconButton icon="more" label={t(S.more, { name })} className="ms-auto" />}
          entries={[
            { label: t(S.export), icon: 'export', hint: t(S.exportHint), onSelect: () => void saving.story(story) },
            'line',
            { label: t(S.duplicate), icon: 'duplicate', onSelect: () => void duplicate() },
            { label: t(isVisible ? S.hide : S.show), icon: isVisible ? 'eye-off' : 'eye', onSelect: () => void show(!isVisible) },
            'line',
            { label: t(S.delete), icon: 'trash', danger: true, onSelect: () => void remove() },
          ]}
        />
      </div>
    </li>
  );
}

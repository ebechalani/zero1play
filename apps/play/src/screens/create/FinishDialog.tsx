import { Icon, type IconName } from '@zero1/art';
import { useLocale, type Phrase } from '@zero1/i18n';
import { ActivityCover } from '@zero1/player';
import type { EditorState } from '@zero1/studio';
import { Button, Dialog, Toggle } from '@zero1/ui';
import { useGo } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { useSaving } from '../../app/saving.ts';
import { S } from './strings.ts';

/** The game is done: what would the teacher like to do with it? */
export function FinishDialog({ open, state, onClose }: { open: boolean; state: EditorState; onClose(): void }) {
  const { t } = useLocale();
  const go = useGo();
  const saving = useSaving();
  const { activity, setStatus, flush } = state;
  const here = paths.studio(activity.id);
  const leave = async (to: string, origin?: Element) => {
    if (await flush()) await go(to, { origin });
  };
  const way = (icon: IconName, label: Phrase, onClick: (origin: Element) => void) => (
    <li>
      <button type="button" onClick={(event) => onClick(event.currentTarget)}>
        <Icon name={icon} />
        {t(label)}
      </button>
    </li>
  );
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="md"
      icon="success"
      tone="leaf"
      title={t(S.finished)}
      description={t(S.finishedText)}
      footer={
        <>
          <Button onClick={onClose}>{t(S.goOnEditing)}</Button>
          <Button variant="primary" icon="activities" onClick={(event) => void leave(paths.activities, event.currentTarget)}>
            {t(S.mine)}
          </Button>
        </>
      }
    >
      <div className="finish">
        <ActivityCover activity={activity} />
        <ul>
          {way('play', S.play, (origin) => void leave(paths.play(activity.id, here), origin))}
          {way('present', S.present, (origin) => void leave(paths.present(activity.id, here), origin))}
          {way('print', S.print, (origin) => void leave(paths.worksheet(activity.id, here), origin))}
          {way('export', S.export, () => void flush().then((saved) => saved && saving.activities([activity])))}
          {way('magic', S.more, (origin) => void leave(`${paths.magic}?with=${encodeURIComponent(activity.id)}&from=${encodeURIComponent(here)}`, origin))}
        </ul>
      </div>
      <Toggle row label={t(S.show)} help={t(S.showText)} checked={activity.status === 'published'} onChange={(on) => setStatus(on ? 'published' : 'hidden')} />
    </Dialog>
  );
}

import { isPrintable } from '@zero1/core';
import { ActivityCover } from '@zero1/player';
import { useApp } from '@zero1/runtime';
import type { EditorState } from '@zero1/studio';
import { useGo } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { useSaving } from '../../app/saving.ts';
import { FinishDialog } from '../../parts/FinishDialog.tsx';
import { S } from './strings.ts';

/** The game is done: play it, show it, print it, or make more of it. */
export function GameFinished({ open, state, onClose }: { open: boolean; state: EditorState; onClose(): void }) {
  const app = useApp();
  const go = useGo();
  const saving = useSaving();
  const { activity, setStatus, flush } = state;
  const here = paths.studio(activity.id);
  const leave = async (to: string, origin: Element) => {
    if (await flush()) await go(to, { origin });
  };
  return (
    <FinishDialog
      open={open}
      onClose={onClose}
      title={S.finished}
      cover={<ActivityCover activity={activity} />}
      ways={[
        { icon: 'play', label: S.play, onSelect: (origin) => void leave(paths.play(activity.id, here), origin) },
        { icon: 'present', label: S.present, onSelect: (origin) => void leave(paths.present(activity.id, here), origin) },
        ...(isPrintable(activity, app.engines) ? [{ icon: 'print' as const, label: S.print, onSelect: (origin: Element) => void leave(paths.worksheet(activity.id, here), origin) }] : []),
        { icon: 'export', label: S.export, onSelect: () => void flush().then((saved) => saved && saving.activities([app.workshop.activity(activity.id) ?? activity])) },
        { icon: 'magic', label: S.more, onSelect: (origin) => void leave(`${paths.magic}?with=${encodeURIComponent(activity.id)}&from=${encodeURIComponent(here)}`, origin) },
      ]}
      isShown={activity.status === 'published'}
      onShow={(on) => setStatus(on ? 'published' : 'hidden')}
      onShelf={(origin) => void leave(paths.activities, origin)}
    />
  );
}

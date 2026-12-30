import { Icon } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { engineIcon } from '@zero1/player';
import { Dialog } from '@zero1/ui';
import { editorPath } from '../../app/nav.ts';
import { gameName } from '../activities/strings.ts';
import { S } from './strings.ts';
import { branchOf, type Entry } from './tree.ts';
import { useNameOf } from './useNameOf.ts';
import { useShown } from './view.ts';

/** The games that work on an entry or on something below it, each with what it works on. */
export function GamesDialog({ entry, onClose }: { entry: Entry; onClose(): void }) {
  const { t } = useLocale();
  const { games } = useShown();
  const nameOf = useNameOf();
  const below = branchOf(entry).slice(1);
  return (
    <Dialog open onClose={onClose} icon="activities" title={t(S.gamesFor, { name: nameOf(entry) })}>
      <ul className="item-links entry-links">
        {(games.get(entry.id) ?? []).map(({ id, data }) => (
          <li key={id}>
            <a className="item-link" href={`#${editorPath('activity', id)}`}>
              <Icon name={engineIcon(data.engine.id)} />
              <span>
                <strong>{t(data.title) || id}</strong>
                <small>
                  {below
                    .filter((one) => data.objectiveIds.includes(one.id))
                    .map(nameOf)
                    .join(' · ') || t(gameName(data.engine.id))}
                </small>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}

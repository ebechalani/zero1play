import { useState } from 'react';
import type { PackItem } from '@zero1/core';
import { Picture, useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { ActivityCover } from '@zero1/player';
import { Button, Panel } from '@zero1/ui';
import { editorPath } from '../../app/nav.ts';
import { S as K } from '../../parts/strings.ts';
import type { PackContent } from '../activities/inspector/index.ts';
import { COUNTED } from '../releases/kinds.ts';
import { alongside } from './contents.ts';
import { S } from './strings.ts';

const FIRST = 24;

/** What the chosen things need, and what therefore travels in the box as well. */
export function Along({ pack, content }: { pack: PackItem; content: PackContent | undefined }) {
  const { t, tn } = useLocale();
  const library = useLibrary();
  const [isOpen, setIsOpen] = useState(false);
  if (!content) return null;
  const { activityIds, resourceIds } = alongside(pack, content);
  const shown = isOpen ? resourceIds : resourceIds.slice(0, FIRST);
  const facts = [activityIds.length > 0 && tn(COUNTED.activity, activityIds.length), resourceIds.length > 0 && tn(COUNTED.resource, resourceIds.length)].filter(Boolean);
  return (
    <Panel title={t(S.along)} description={facts.length > 0 ? `${t(S.alongText)} ${facts.join(' · ')}` : t(S.alongNothing)}>
      {activityIds.length > 0 && (
        <ul className="pack-along-games">
          {activityIds.map((id) => {
            const game = library.activity(id);
            return (
              game && (
                <li key={id}>
                  <a href={`#${editorPath('activity', id)}`}>
                    <ActivityCover activity={game} plain />
                    {t(game.title) || id}
                  </a>
                </li>
              )
            );
          })}
        </ul>
      )}
      {resourceIds.length > 0 && (
        <ul className="pack-along">
          {shown.map((id) => {
            const resource = library.resource(id);
            const name = t(resource?.name) || id;
            return (
              <li key={id}>
                <a href={`#${editorPath('resource', id)}`} title={name} aria-label={name}>
                  <Picture resource={resource} alt="" still />
                </a>
              </li>
            );
          })}
        </ul>
      )}
      {resourceIds.length > FIRST && !isOpen && (
        <Button size="sm" variant="quiet" icon="chevron-down" onClick={() => setIsOpen(true)}>
          {t(K.showAll)}
        </Button>
      )}
    </Panel>
  );
}

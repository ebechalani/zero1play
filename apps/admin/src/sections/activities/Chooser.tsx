import { useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Icon } from '@zero1/art';
import { usedResourceIds, type Template } from '@zero1/core';
import { Picture, useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { ActivityCover } from '@zero1/player';
import { KindsOfGames, sampleOf, useTemplates } from '@zero1/studio';
import { Chip, IconButton } from '@zero1/ui';
import { useWorkspace } from '../../app/context.tsx';
import { S as K } from '../../parts/strings.ts';
import { useFromTop } from '../library/shelf.ts';
import { S } from './strings.ts';
import './activities.css';

/** The kinds of games, each shown with a few pictures it could have. */
export function Chooser() {
  const { t } = useLocale();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { worlds } = useLibrary().catalog;
  const templates = useTemplates();
  const world = worlds.find(({ id }) => id === params.get('world'));
  const query = world ? `?world=${encodeURIComponent(world.id)}` : '';
  // Everything the page shows is part of its address, so the way back leads to the same place.
  const show = (change: Record<string, string>) => {
    const next = { world: world?.id ?? '', group: params.get('group') ?? '', words: params.get('words') ?? '', ...change };
    setParams(Object.fromEntries(Object.entries(next).filter(([, value]) => value)), { replace: true });
  };
  useFromTop();
  return (
    <div className="page chooser">
      <header className="page-head">
        <IconButton icon="back" label={t(K.back)} onClick={() => void navigate('/activities')} />
        <div>
          <h1>{t(S.chooseTitle)}</h1>
          <p>{t(S.chooseText)}</p>
        </div>
        {world && <Chip icon="worlds" label={t(S.forWorld, { name: t(world.name) })} onRemove={() => show({ world: '' })} />}
      </header>
      <MagicWay samples={templates.slice(0, 3)} query={query} />
      <KindsOfGames
        templates={templates}
        look={{ words: params.get('words') ?? '', group: params.get('group') ?? '' }}
        onLook={(look) => show({ ...look })}
        linkTo={(template) => `#/activities/new/${encodeURIComponent(template.id)}${query}`}
      />
    </div>
  );
}

/** The other way round: pictures first, and every game they can become. */
function MagicWay({ samples, query }: { samples: readonly Template[]; query: string }) {
  const { t } = useLocale();
  const library = useLibrary();
  const { engines } = useWorkspace();
  const { revision } = library;
  const games = useMemo(() => samples.flatMap((template) => sampleOf(template, library, engines) ?? []), [samples.map(({ id }) => id).join(), library, revision, engines]);
  const pictures = games.length > 0 ? usedResourceIds(games[0], engines).slice(0, 3) : [];
  return (
    <a className="magic-way" href={`#/activities/new/magic${query}`}>
      <Icon name="magic" />
      <span>
        <strong>{t(S.magic)}</strong>
        {t(S.magicText)}
      </span>
      <span className="magic-show" aria-hidden>
        {pictures.map((id) => (
          <Picture key={id} resource={library.resource(id)} still alt="" />
        ))}
        <Icon name="forward" />
        {games.map((game) => (
          <ActivityCover key={game.id} activity={game} plain />
        ))}
      </span>
      <Icon name="forward" />
    </a>
  );
}

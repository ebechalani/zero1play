import { useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Icon } from '@zero1/art';
import { usedResourceIds, type Template } from '@zero1/core';
import { Picture, useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { ActivityCover, engineIcon } from '@zero1/player';
import { sampleOf, useTemplates } from '@zero1/studio';
import { Chip, IconButton } from '@zero1/ui';
import { useWorkspace } from '../../app/context.tsx';
import { S as K } from '../../parts/strings.ts';
import { useFromTop } from '../library/shelf.ts';
import { GROUPS, S } from './strings.ts';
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
  useFromTop();
  return (
    <div className="page chooser">
      <header className="page-head">
        <IconButton icon="back" label={t(K.back)} onClick={() => void navigate('/activities')} />
        <div>
          <h1>{t(S.chooseTitle)}</h1>
          <p>{t(S.chooseText)}</p>
        </div>
        {world && <Chip icon="worlds" label={t(S.forWorld, { name: t(world.name) })} onRemove={() => setParams({}, { replace: true })} />}
      </header>
      <MagicWay samples={templates.slice(0, 3)} query={query} />
      {GROUPS.map(({ id, name }) => {
        const some = templates.filter(({ group }) => group === id);
        if (some.length === 0) return null;
        return (
          <section key={id} aria-labelledby={`group-${id}`}>
            <h2 id={`group-${id}`}>{t(name)}</h2>
            <ul className="chooser-grid">
              {some.map((template) => (
                <li key={template.id}>
                  <TemplateCard template={template} query={query} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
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

function TemplateCard({ template, query }: { template: Template; query: string }) {
  const { t } = useLocale();
  const library = useLibrary();
  const { engines } = useWorkspace();
  const { revision } = library;
  // The revision stands for the content.
  const sample = useMemo(() => sampleOf(template, library, engines), [template, library, revision, engines]);
  return (
    <a className="chooser-card" href={`#/activities/new/${encodeURIComponent(template.id)}${query}`}>
      {sample && <ActivityCover activity={sample} plain />}
      <strong>
        <Icon name={engineIcon(template.engineId)} />
        {t(template.name) || template.id}
      </strong>
      <span>{t(template.description)}</span>
    </a>
  );
}

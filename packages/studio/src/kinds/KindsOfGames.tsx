import { useMemo } from 'react';
import { Icon, Mascot } from '@zero1/art';
import { searchKey, type Template } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale, type Phrase } from '@zero1/i18n';
import { ActivityCover, ENGINE_NAMES, engineIcon } from '@zero1/player';
import { Button, Chip, EmptyState, SearchField } from '@zero1/ui';
import { hasWord } from '../activity-filter.ts';
import { sampleOf } from '../editor/samples.ts';
import { useStudio } from '../host.tsx';
import { otherWords } from './other-words.ts';
import { GROUPS, S } from './strings.ts';
import './kinds.css';

/** What somebody looks for among the kinds of games: words, or one group. */
export interface Look {
  words: string;
  /** Empty means all groups. */
  group: string;
}

export interface KindsOfGamesProps {
  templates: readonly Template[];
  look: Look;
  onLook(look: Look): void;
  /** The address of a kind, where it has one. */
  linkTo?(template: Template): string;
  onChoose?(template: Template, origin: Element): void;
}

/** What is shown at most of a group before somebody asks for all of it. The style sheet keeps as many as fit side by side. */
const SHORT = 8;

/** Everything somebody could type to find a kind of game, in all languages. */
const wordsOf = ({ id, name, description, engineId, group }: Template) => {
  const names = [name, description, (ENGINE_NAMES as Partial<Record<string, Phrase>>)[engineId]];
  return searchKey([...names.flatMap((text) => Object.values(text ?? {})), otherWords(engineId, id, group)].join(' '));
};

/** There are more than a hundred kinds of games. So this shows a few of every group, one whole group, or what somebody searches for. */
export function KindsOfGames({ templates, look, onLook, linkTo, onChoose }: KindsOfGamesProps) {
  const { t, n } = useLocale();
  const all = useMemo(() => templates.map((template) => ({ template, text: wordsOf(template) })), [templates]);
  const groups = GROUPS.map((group) => ({ ...group, all: all.filter(({ template }) => template.group === group.id) })).filter((group) => group.all.length > 0);
  const chosen = groups.find(({ id }) => id === look.group);
  const words = searchKey(look.words).split(/\s+/).filter(Boolean);
  const isShort = !chosen && words.length === 0;
  const shown = (chosen ? [chosen] : groups)
    .map((group) => ({ ...group, found: group.all.filter(({ text }) => words.every((word) => hasWord(text, word))).map(({ template }) => template) }))
    .filter(({ found }) => found.length > 0);
  // One or the other: words look into all groups.
  const inGroup = (group: string) => onLook({ words: '', group });

  return (
    <div className="kinds">
      <div className="kinds-find">
        <SearchField size="lg" label={t(S.search)} value={look.words} onChange={(next) => onLook({ words: next, group: '' })} />
        <div role="group" aria-label={t(S.groups)}>
          <Chip label={t(S.all)} selected={!chosen} onSelect={() => onLook({ ...look, group: '' })} />
          {groups.map(({ id, name }) => (
            <Chip key={id} label={t(name)} selected={id === chosen?.id} onSelect={(on) => inGroup(on ? id : '')} />
          ))}
        </div>
      </div>
      {shown.length === 0 && (
        <EmptyState
          illustration={<Mascot who="one" expression="thinking" />}
          title={t(S.nothing)}
          text={t(S.nothingText)}
          action={<Button onClick={() => inGroup('')}>{t(S.showAll)}</Button>}
        />
      )}
      {shown.map(({ id, name, found }) => (
        <section key={id} aria-labelledby={`kinds-${id}`}>
          <header>
            <h3 id={`kinds-${id}`}>{t(name)}</h3>
            {isShort && found.length > 3 && (
              <Button variant="quiet" aria-label={`${t(name)}: ${t(S.allOf, { count: n(found.length) })}`} onClick={() => inGroup(id)}>
                {t(S.allOf, { count: n(found.length) })}
              </Button>
            )}
          </header>
          <ul data-short={isShort || undefined}>
            {(isShort ? found.slice(0, SHORT) : found).map((template) => (
              <li key={template.id}>
                <KindCard template={template} href={linkTo?.(template)} onChoose={(origin) => onChoose?.(template, origin)} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** A kind of game, shown with a few pictures it could have. */
function KindCard({ template, href, onChoose }: { template: Template; href: string | undefined; onChoose(origin: Element): void }) {
  const { engines } = useStudio();
  const library = useLibrary();
  const { t } = useLocale();
  const { revision } = library;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the revision stands for the content
  const sample = useMemo(() => sampleOf(template, library, engines), [template, library, revision, engines]);
  const content = (
    <>
      {sample && <ActivityCover activity={sample} plain />}
      <strong>
        <Icon name={engineIcon(template.engineId)} />
        {t(template.name) || template.id}
      </strong>
      <span>{t(template.description)}</span>
    </>
  );
  return href ? (
    <a className="kind-card" href={href}>
      {content}
    </a>
  ) : (
    <button type="button" className="kind-card" onClick={(event) => onChoose(event.currentTarget)}>
      {content}
    </button>
  );
}

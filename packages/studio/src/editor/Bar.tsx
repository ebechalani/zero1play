import type { ReactNode } from 'react';
import { Icon } from '@zero1/art';
import { LANG_INFO, type Lang, type LocalizedText } from '@zero1/core';
import { useLocale, type Translatable } from '@zero1/i18n';
import { Button, IconButton, Popover, Spinner } from '@zero1/ui';
import type { SaveState } from '../autosave.ts';
import type { History } from '../history.ts';
import { NOTES, PROBLEMS, S } from './strings.ts';

/** Something that is missing, or that is good to know. */
export interface BarIssue {
  level: 'error' | 'warning';
  message: Translatable;
  /** The button that leads to where it can be solved. It calls `onStart` when somebody presses it. */
  solution?(onStart: () => void): ReactNode;
}

export interface BarProps {
  title: LocalizedText;
  onTitle(title: string): void;
  /** Stands in the place of a missing name. */
  noTitle: string;
  /** The language in which the name is written. */
  lang: Lang;
  /** A small control beside the name. */
  tools?: ReactNode;
  issues: readonly BarIssue[];
  /** What it says when nothing is missing. */
  ready: string;
  /** What it means for children that something is missing. */
  notReady: string;
  canTry?: boolean;
  onBack(origin: Element): void;
  history: Pick<History<unknown>, 'undo' | 'redo' | 'canUndo' | 'canRedo'>;
  save: SaveState;
  onSaveAgain(): void;
  onTry(): void;
  children?: ReactNode;
}

/** The bar on top: the name of a game or a story, whether it is saved and ready, and what to do with it. */
export function Bar({ title, onTitle, noTitle, lang, tools, issues, ready, notReady, canTry = true, onBack, history, save, onSaveAgain, onTry, children }: BarProps) {
  const { t } = useLocale();
  return (
    <header className="ed-bar" data-tools={tools ? '' : undefined}>
      <IconButton icon="back" label={t(S.back)} onClick={(event) => onBack(event.currentTarget)} />
      <h1 className="sr-only">{title[lang] || noTitle}</h1>
      <input
        className="ed-title"
        aria-label={t(S.title)}
        placeholder={noTitle}
        lang={lang}
        dir={LANG_INFO[lang].dir}
        maxLength={80}
        value={title[lang] ?? ''}
        onChange={(event) => onTitle(event.target.value)}
      />
      {tools && <span className="ed-bar-tools">{tools}</span>}
      <SaveSign state={save} onAgain={onSaveAgain} />
      <span className="ed-steps">
        <IconButton icon="undo" label={t(S.undo)} keys="Ctrl+Z" disabled={!history.canUndo} onClick={history.undo} />
        <IconButton icon="redo" label={t(S.redo)} keys="Ctrl+Y" disabled={!history.canRedo} onClick={history.redo} />
      </span>
      <Issues issues={issues} ready={ready} notReady={notReady} />
      <Button icon="play" className="ed-try-button" disabled={!canTry} onClick={onTry}>
        {t(S.tryIt)}
      </Button>
      {children}
    </header>
  );
}

function SaveSign({ state, onAgain }: { state: SaveState; onAgain(): void }) {
  const { t } = useLocale();
  if (state === 'failed') {
    return (
      <Button size="sm" variant="quiet" icon="warning" className="ed-save" onClick={onAgain}>
        {t(S.saveAgain)}
      </Button>
    );
  }
  return (
    <span className="ed-save" role="status">
      {state === 'saved' ? <Icon name="check" /> : <Spinner />}
      <span>{t(state === 'saved' ? S.saved : S.saving)}</span>
    </span>
  );
}

/** Is it ready for children? If not, everything that is missing, each with a way to solve it. */
function Issues({ issues, ready, notReady }: Pick<BarProps, 'issues' | 'ready' | 'notReady'>) {
  const { t, tn, n } = useLocale();
  const errors = issues.filter(({ level }) => level === 'error');
  const notes = issues.filter(({ level }) => level === 'warning');
  if (issues.length === 0) {
    return (
      <span className="ed-state" data-ready role="status">
        <Icon name="success" />
        <span>{ready}</span>
      </span>
    );
  }
  return (
    <Popover
      label={t(errors.length > 0 ? S.toFix : S.hints)}
      align="end"
      className="ed-issues"
      trigger={
        <button type="button" className="ed-state" data-level={errors.length > 0 ? 'error' : 'warning'}>
          <Icon name={errors.length > 0 ? 'warning' : 'info'} />
          <span>{errors.length > 0 ? tn(PROBLEMS, errors.length) : tn(NOTES, notes.length)}</span>
          <b aria-hidden>{n(errors.length || notes.length)}</b>
        </button>
      }
    >
      {(close) => (
        <>
          {[
            { title: S.toFix, text: notReady, list: errors },
            { title: S.hints, text: null, list: notes },
          ].map(
            ({ title, text, list }) =>
              list.length > 0 && (
                <section key={title.id}>
                  <h3>{t(title)}</h3>
                  {text && <p>{text}</p>}
                  <ul>
                    {list.map((issue, index) => (
                      <li key={index}>
                        <span>{t(issue.message)}</span>
                        {issue.solution?.(close)}
                      </li>
                    ))}
                  </ul>
                </section>
              ),
          )}
        </>
      )}
    </Popover>
  );
}

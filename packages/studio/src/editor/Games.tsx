import { useMemo, useState } from 'react';
import { Icon } from '@zero1/art';
import { newId, nowIso, slotsIn, usedResourceIds, type Activity, type Template } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { ActivityCover, engineIcon } from '@zero1/player';
import { Button, Dialog } from '@zero1/ui';
import { useStudio } from '../host.tsx';
import { S as K } from '../kinds/strings.ts';
import { useEditor } from './context.ts';
import { inAnotherGame, picturesOf } from './draft.ts';
import { S } from './strings.ts';

/** So many games are shown before somebody asks for all of them. */
const FIRST = 12;

/** The templates that can be used, in their order. */
export const useTemplates = (): Template[] => {
  const { catalog, revision } = useLibrary();
  const { engines } = useStudio();
  return useMemo(
    () => catalog.templates.filter((template) => template.enabled && engines[template.engineId]).sort((a, b) => a.order - b.order),
    // The revision stands for the content of the catalogue.
    [catalog, revision, engines],
  );
};

/** The same pictures in every other game, ready to look at. */
export function Games({ onAnother }: { onAnother?(activity: Activity): void }) {
  const editor = useEditor();
  const { activity, library, lang, change } = editor;
  const { engines } = useStudio();
  const { t, n } = useLocale();
  const templates = useTemplates();
  const [isAll, setAll] = useState(false);
  const [chosen, setChosen] = useState<{ template: Template; activity: Activity } | null>(null);
  const [open, setOpen] = useState(false);
  const covers = useMemo(() => {
    const context = { engines, library, lang, id: activity.id, now: nowIso() };
    const pictures = new Set(picturesOf(editor, library).map(({ id }) => id));
    return templates.flatMap((template) => {
      if (template.id === activity.templateId) return { template, activity };
      if (engines[template.engineId].slots.length === 0) return [];
      const other = inAnotherGame(editor, template, context)!;
      if (slotsIn(engines[template.engineId], other.config).length === 0) return [];
      // A game that takes none of these pictures, such as chess, would be a game without anything of the teacher.
      return pictures.size === 0 || usedResourceIds(other, engines).some((id) => pictures.has(id)) ? { template, activity: other } : [];
    });
    // Only the pictures and the scene decide how the covers look.
  }, [templates, activity.config, activity.scene, activity.templateId, library, engines]);

  const view = (cover: { template: Template; activity: Activity }) => {
    setChosen(cover);
    setOpen(true);
  };
  const close = () => setOpen(false);
  return (
    <div className="ed-games">
      <p>{t(S.otherGamesText)}</p>
      <ul>
        {(isAll ? covers : covers.slice(0, FIRST)).map((cover) => {
          const current = cover.template.id === activity.templateId;
          return (
            <li key={cover.template.id}>
              <button type="button" aria-current={current || undefined} disabled={current} onClick={() => view(cover)}>
                <ActivityCover activity={cover.activity} plain />
                <span>
                  <Icon name={engineIcon(cover.template.engineId)} />
                  {t(cover.template.name)}
                </span>
                {current && <small>{t(S.current)}</small>}
              </button>
            </li>
          );
        })}
      </ul>
      {!isAll && covers.length > FIRST && (
        <Button className="ed-games-more" onClick={() => setAll(true)}>
          {t(K.allOf, { count: n(covers.length) })}
        </Button>
      )}
      <Dialog
        open={open}
        onClose={close}
        size="md"
        icon={chosen ? engineIcon(chosen.template.engineId) : undefined}
        title={t(chosen?.template.name)}
        description={t(chosen?.template.description)}
        footer={
          <>
            <Button
              onClick={() => {
                change((now) => ({ ...now, ...chosen!.activity, id: now.id, version: now.version, createdAt: now.createdAt }));
                close();
              }}
            >
              {t(S.changeGame)}
            </Button>
            {onAnother && (
              <Button
                variant="primary"
                icon="plus"
                onClick={() => {
                  onAnother({ ...chosen!.activity, id: newId('act'), status: 'draft', worldId: null });
                  close();
                }}
              >
                {t(S.anotherGame)}
              </Button>
            )}
          </>
        }
      >
        {chosen && <ActivityCover activity={chosen.activity} className="ed-games-cover" />}
        {onAnother && <p className="ed-note">{t(S.anotherGameText)}</p>}
      </Dialog>
    </div>
  );
}

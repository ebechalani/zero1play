import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Mascot } from '@zero1/art';
import { LANG_INFO, LANGS, newId, nowIso, zSequence, type Lang, type Sequence } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { ActivityCover } from '@zero1/player';
import { ActivityPicker, moved, SortableList } from '@zero1/studio';
import { Button, ColorSwatches, EmptyState, IconButton, LocalizedField, Panel, Segmented, TextArea } from '@zero1/ui';
import { useItem } from '../../app/context.tsx';
import { NotFound } from '../../app/failures.tsx';
import { editorPath } from '../../app/nav.ts';
import { AgeField } from '../../parts/fields.tsx';
import { ItemPage } from '../../parts/ItemPage.tsx';
import { PictureField } from '../../parts/PictureField.tsx';
import { StatusBadge } from '../../parts/StatusBadge.tsx';
import { S as K } from '../../parts/strings.ts';
import { useDraft, type Draft } from '../../parts/useDraft.ts';
import { useItemId } from '../../parts/useItemId.ts';
import { S as A } from '../activities/strings.ts';
import { useAddDraft } from '../activities/Studio.tsx';
import { useFresh } from '../activities/useFresh.ts';
import { useFromTop } from '../library/shelf.ts';
import { S as L } from '../library/strings.ts';
import { R } from '../releases/strings.ts';
import { P as W } from '../worlds/strings.ts';
import { COVER_KINDS, coverIdOf } from './cover.ts';
import { LessonTry } from './LessonTry.tsx';
import { LessonView } from './LessonView.tsx';
import { S } from './strings.ts';
import { useGames } from './useGames.ts';
import './lessons.css';

const BACK = '/lessons';
/** As many games as a lesson can hold. */
const MOST = 60;

export function Screen() {
  const { id, isNew } = useItemId('lesson');
  return <LessonPage key={id} id={id} isNew={isNew} />;
}

function LessonPage({ id, isNew }: { id: string; isNew: boolean }) {
  const [params] = useSearchParams();
  // The list of activities leads here with the games that were chosen there.
  const create = () => {
    const steps = (params.get('with')?.split(',') ?? []).slice(0, MOST).map((activityId) => ({ activityId }));
    const now = nowIso();
    return zSequence.parse({ schema: 1, id, version: 1, title: {}, description: {}, steps, origin: 'zero1', createdAt: now, updatedAt: now });
  };
  const draft = useDraft('sequence', id, isNew ? create : undefined);
  return draft ? <Editor draft={draft} /> : <NotFound back={BACK} />;
}

const copyOf = (lesson: Sequence): Sequence => {
  const now = nowIso();
  return { ...structuredClone(lesson), id: newId('lesson'), version: 1, createdAt: now, updatedAt: now };
};

function Editor({ draft }: { draft: Draft<'sequence'> }) {
  const { t, tn } = useLocale();
  const library = useLibrary();
  const addDraft = useAddDraft();
  const [trying, setTrying] = useState<number | null>(null);
  const { data, change, isDirty } = draft;
  const { steps } = data;
  useFresh(draft);
  useFromTop();
  const games = useMemo(() => steps.map(({ activityId }) => library.activity(activityId)), [steps, library, library.revision]);
  const canTry = games.some(Boolean);
  return (
    <ItemPage
      draft={draft}
      back={BACK}
      title={t(data.title) || t(S.addLesson)}
      askCore
      actions={
        <Button icon="play" disabled={!canTry} onClick={() => setTrying(games.findIndex(Boolean))}>
          {t(S.try)}
        </Button>
      }
      menu={[{ label: t(A.duplicate), icon: 'duplicate', onSelect: () => void addDraft('sequence', copyOf(data), !isDirty) }]}
      aside={
        <Panel title={t(S.look)}>
          <PictureField label={t(S.cover)} help={t(S.coverHelp)} kinds={COVER_KINDS} value={coverIdOf(library, data.cover)} onChange={(picture) => change({ cover: (picture && library.resource(picture)?.image) || null })} />
          <ColorSwatches label={t(K.color)} custom value={data.color} onChange={(color) => change({ color })} />
          <AgeField value={data.ageRange} onChange={(ageRange) => change({ ageRange })} />
        </Panel>
      }
    >
      <LessonView lesson={data} games={games} onPlay={setTrying} />
      <Steps draft={draft} onTry={setTrying} />
      <Panel title={t(S.about)}>
        <LocalizedField label={t(R.title)} layout="stack" value={data.title} onChange={(title) => change({ title })} maxLength={80} placeholder={S.titleHint} />
        <LocalizedField label={t(K.description)} optional multiline rows={3} value={data.description} onChange={(description) => change({ description })} maxLength={400} />
      </Panel>
      {trying !== null && <LessonTry title={t(data.title) || tn(W.games, steps.length)} games={games} start={trying} onClose={() => setTrying(null)} />}
    </ItemPage>
  );
}

function Steps({ draft, onTry }: { draft: Draft<'sequence'>; onTry(index: number): void }) {
  const { t, n, lang } = useLocale();
  const library = useLibrary();
  const groups = useGames();
  const [isPicking, setIsPicking] = useState(false);
  // One switch for all notes, so that somebody writes a whole lesson in one language, and then in the next.
  const [noteLang, setNoteLang] = useState<Lang>(lang);
  const { steps } = draft.data;
  const change = (next: Sequence['steps']) => draft.change({ steps: next });
  const write = (index: number, words: string) =>
    change(
      steps.map((step, i) => {
        if (i !== index) return step;
        const { [noteLang]: _, ...others } = step.note ?? {};
        const note = words ? { ...others, [noteLang]: words } : others;
        return Object.keys(note).length > 0 ? { ...step, note } : { activityId: step.activityId };
      }),
    );
  const isFull = steps.length >= MOST;
  return (
    <Panel
      title={t(S.games)}
      description={steps.length > 0 ? t(S.gamesText) : undefined}
      className="lesson-games"
      actions={
        <Button icon="plus" variant={steps.length === 0 ? 'primary' : 'secondary'} disabled={isFull} onClick={() => setIsPicking(true)}>
          {t(S.addGames)}
        </Button>
      }
    >
      {isFull && <p className="quiet">{t(S.isFull)}</p>}
      {steps.length === 0 ? (
        <EmptyState illustration={<Mascot who="one" expression="explaining" />} title={t(S.noGames)} text={t(S.noGamesText)} />
      ) : (
        <>
          <Segmented size="sm" hideLabel label={t(S.noteLang)} value={noteLang} onChange={setNoteLang} options={LANGS.map((one) => ({ value: one, label: LANG_INFO[one].nativeName }))} />
          <SortableList
            className="lesson-steps"
            items={steps}
            keyOf={(step, index) => `${step.activityId}:${steps.slice(0, index).filter((other) => other.activityId === step.activityId).length}`}
            nameOf={({ activityId }) => t(library.activity(activityId)?.title) || activityId}
            onMove={(from, to) => change(moved(steps, from, to))}
          >
            {(step, index, handle) => (
              <Step id={step.activityId} number={n(index + 1)} handle={handle} onTry={() => onTry(index)} onRemove={() => change(steps.filter((_, i) => i !== index))}>
                <TextArea hideLabel rows={1} label={`${t(S.note)} (${LANG_INFO[noteLang].nativeName})`} placeholder={t(S.note)} lang={noteLang} dir={LANG_INFO[noteLang].dir} value={step.note?.[noteLang] ?? ''} maxLength={300} onChange={(words) => write(index, words)} />
              </Step>
            )}
          </SortableList>
        </>
      )}
      <ActivityPicker
        open={isPicking}
        onClose={() => setIsPicking(false)}
        onPick={(ids) => {
          change([...steps, ...ids.map((activityId) => ({ activityId }))].slice(0, MOST));
          setIsPicking(false);
        }}
        groups={groups}
      />
    </Panel>
  );
}

interface StepProps {
  id: string;
  number: string;
  handle: React.ReactNode;
  onTry(): void;
  onRemove(): void;
  children: React.ReactNode;
}

function Step({ id, number, handle, onTry, onRemove, children }: StepProps) {
  const { t } = useLocale();
  const game = useItem('activity', id);
  const name = t(game?.data.title) || (game ? t(R.untitled) : id);
  return (
    <article className="lesson-step" data-missing={!game || undefined}>
      {handle}
      <span className="lesson-step-number">{number}</span>
      {game ? (
        <button type="button" className="lesson-step-cover" aria-label={t(S.tryFrom, { name })} onClick={onTry}>
          <ActivityCover activity={game.data} plain />
        </button>
      ) : (
        <span className="lesson-step-cover" />
      )}
      <div>
        <h3>
          {game ? (
            <a href={`#${editorPath('activity', id)}`} aria-label={t(L.openOne, { name })}>
              {name}
            </a>
          ) : (
            name
          )}
          {game && game.status !== 'published' && <StatusBadge status={game.status} />}
        </h3>
        {(!game || game.status !== 'published') && <p>{t(game ? S.notReady : S.gone)}</p>}
        {children}
      </div>
      <IconButton icon="trash" label={t(K.removeOne, { name })} onClick={onRemove} />
    </article>
  );
}

import { memo, useEffect, useMemo, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import { useBlocker, useNavigate } from 'react-router';
import { useStore } from 'zustand';
import { Mascot } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { Button, Dialog, EmptyState, IconButton, LinkButton, Panel, ProgressBar, useConfirm, useToast } from '@zero1/ui';
import { useWorkspace } from '../../../app/context.tsx';
import { Page } from '../../../parts/Page.tsx';
import { S as K } from '../../../parts/strings.ts';
import { ChosenBar, useRemoveMany } from '../ChosenBar.tsx';
import { CollectDialog } from '../collect.tsx';
import type { Thing } from '../find.ts';
import { NamesTable } from '../NamesTable.tsx';
import { SaveNote, useEdits } from '../SaveNote.tsx';
import { thingsOf } from '../save.ts';
import { atTheTop, portalPage, shelf, useGrowing } from '../shelf.ts';
import { P, S } from '../strings.ts';
import { Together } from '../Together.tsx';
import { useSelection, type Selection } from '../useSelection.ts';
import { AddFilesButton } from './add.tsx';
import { Attention } from './Attention.tsx';
import { LargeOnes } from './LargeOnes.tsx';
import { Loose } from './Loose.tsx';
import { isComing, uploadsOf } from './uploads.ts';

const wide = matchMedia('(width >= 84rem)');
const subscribe = (tell: () => void) => {
  wide.addEventListener('change', tell);
  return () => wide.removeEventListener('change', tell);
};
/** Is there room for the form beside the names? */
const useRoomBeside = () => useSyncExternalStore(subscribe, () => wide.matches);

/** Everything that was added since somebody last pressed "Done": its names, and what holds for all of it. */
export function NewThings() {
  const { t, tn, n } = useLocale();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const workspace = useWorkspace();
  const uploads = uploadsOf(workspace);
  const edits = useEdits();
  const { list } = useStore(uploads);
  const items = useStore(workspace, (state) => state.items.get('resource'));

  const files = useMemo(() => new Map(list.flatMap((upload) => (upload.state === 'saved' ? [[upload.thingId!, upload] as const] : []))), [list]);
  // `items` is new after every save.
  const things = useMemo(() => thingsOf(workspace, files.keys()), [workspace, items, files]);
  const ids = useMemo(() => things.map(({ id }) => id), [things]);
  const selection = useSelection(ids);
  const chosen = useMemo(() => things.filter(({ id }) => selection.chosen.has(id)), [things, selection.chosen]);
  const { count, end } = useGrowing(things.length, 'new', shelf.newThings);
  const [start] = useState(shelf.last);
  useEffect(() => void (shelf.last = null), []);
  const isBeside = useRoomBeside();
  const coming = list.filter(isComing).length;
  const nextOne = list.find(isComing);
  const loose = list.filter(({ state }) => state === 'loose');
  // The form for all of them stands still while files arrive. Without room beside the names, the bar at the end of the
  // page takes care of the chosen ones.
  const settled = useRef<readonly Thing[]>([]);
  if (coming === 0) settled.current = isBeside && chosen.length > 0 ? chosen : things;
  const desk = useRef<HTMLDivElement>(null);
  useAskBeforeLeaving(coming > 0);
  useTellWhatIsLeft(coming > 0, list.filter(({ state }) => state === 'failed' || state === 'loose').length, desk);
  useEffect(() => {
    Object.assign(shelf, { ids, back: '/library?new' });
  }, [ids]);

  const done = async () => {
    const open = list.filter(({ state, canRetry }) => state === 'loose' || canRetry).length;
    if (open > 0 && !(await confirm({ title: tn(P.notInYet, open), message: t(S.finishText), confirmLabel: t(S.finishAnyway), cancelLabel: t(K.back), icon: 'upload' }))) return;
    uploads.forget(list.map(({ key }) => key));
    shelf.newThings = atTheTop();
    void navigate('/library');
  };
  if (list.length === 0) {
    return (
      <EmptyState
        illustration={<Mascot who="zero" expression="waving" />}
        title={t(S.noNewThings)}
        text={t(S.emptyText)}
        action={
          <span className="page-actions">
            <LinkButton variant="secondary" href="#/library">
              {t(K.back)}
            </LinkButton>
            <AddFilesButton variant="primary" />
          </span>
        }
      />
    );
  }
  // The marks around the name keep it in one piece when it is written in the other direction.
  const progress = nextOne && <ProgressBar label={t(S.adding, { name: `\u2068${nextOne.name}\u2069` })} value={(list.length - coming) / list.length} detail={`${n(list.length - coming)} / ${n(list.length)}`} />;
  const forAll = <ForAll things={settled.current} isBeside={isBeside} areChosen={settled.current === chosen} isWaiting={coming > 0} onChoose={selection.set} />;
  return (
    <Page
      title={t(S.newThings)}
      className="library"
      actions={
        <>
          <AddFilesButton variant="secondary" />
          <Button variant="primary" icon="check" disabled={coming > 0} onClick={() => void done()}>
            {t(S.done)}
          </Button>
        </>
      }
      description={
        things.length > 0 && (
          <>
            {tn(P.arrived, things.length)}. {t(S.whenSeen)} <LinkButton href="#/releases">{t(S.toReleases)}</LinkButton>
          </>
        )
      }
    >
      <Attention uploads={list.filter(({ state }) => state === 'failed' || state === 'known')} />
      {loose.length > 0 && <Loose uploads={loose} fresh={files} />}
      {things.length === 0 ? (
        progress
      ) : (
        <div className="library-desk" ref={desk}>
          <div>
            <div className="library-count">
              {progress || <p className="library-table-help">{t(S.tableHelp)}</p>}
              <SaveNote edits={edits} />
              {!isBeside && forAll}
            </div>
            <LargeOnes things={things} />
            <NamesTable things={things} count={count} selection={selection} start={start} edits={edits} files={files} />
            <div ref={end} />
          </div>
          {isBeside && forAll}
        </div>
      )}
      <ChosenBar found={things} selection={selection} />
    </Page>
  );
}

interface ForAllProps {
  things: readonly Thing[];
  /** It stands beside the names. Otherwise it waits behind a button, because the names come first. */
  isBeside: boolean;
  /** Somebody has picked these. Otherwise it is all of them. */
  areChosen: boolean;
  /** Changing "all" while the last ones are still on their way would leave those out. */
  isWaiting: boolean;
  onChoose: Selection['set'];
}

/** What holds for all the new things: thirty pictures of one evening have a lot in common. */
const ForAll = memo(function ForAll({ things, isBeside, areChosen, isWaiting, onChoose }: ForAllProps) {
  const { t, tn } = useLocale();
  const remove = useRemoveMany();
  const [isOpen, setIsOpen] = useState(false);
  const [isCollecting, setIsCollecting] = useState(false);
  return (
    <>
      <Together
        things={things}
        onDone={() => setIsOpen(false)}
        belongs={
          <Button icon="collection" onClick={() => setIsCollecting(true)}>
            {t(S.addTo)}
          </Button>
        }
      >
        {(form, buttons) => {
          if (!isBeside) {
            return (
              <>
                <Button size="sm" icon="edit" disabled={isWaiting} onClick={() => setIsOpen(true)}>
                  {t(S.forAll)}
                </Button>
                <Dialog open={isOpen} onClose={() => setIsOpen(false)} size="lg" title={t(S.forAll)} description={tn(P.things, things.length)} className="library-together" footer={buttons}>
                  {form}
                </Dialog>
              </>
            );
          }
          return (
            <Panel
              className="library-for-all"
              title={areChosen ? tn(P.chosen, things.length) : t(S.forAll)}
              actions={
                areChosen && (
                  <>
                    <IconButton icon="trash" label={t(K.delete)} onClick={() => void remove(things)} />
                    <IconButton icon="close" label={t(S.chooseNone)} onClick={() => onChoose([])} />
                  </>
                )
              }
              footer={!isWaiting && <div className="page-actions">{buttons}</div>}
            >
              {isWaiting && <p className="quiet">{t(S.forAllSoon)}</p>}
              <div hidden={isWaiting}>{form}</div>
            </Panel>
          );
        }}
      </Together>
      <CollectDialog thingIds={things.map(({ id }) => id)} open={isCollecting} onClose={() => setIsCollecting(false)} />
    </>
  );
});

/** Somebody who is busy further down hears that the last file has arrived and that some of them wait at the top. */
function useTellWhatIsLeft(isBusy: boolean, left: number, desk: RefObject<HTMLElement | null>) {
  const { t, tn } = useLocale();
  const toast = useToast();
  const wasBusy = useRef(false);
  useEffect(() => {
    const page = portalPage();
    const isFurtherDown = desk.current !== null && desk.current.getBoundingClientRect().top < page.getBoundingClientRect().top;
    if (wasBusy.current && !isBusy && left > 0 && isFurtherDown) {
      toast.info(tn(P.notInYet, left), { action: { label: t(S.show), onAction: () => (page.scrollTop = 0) }, duration: 12_000 });
    }
    wasBusy.current = isBusy;
  }, [isBusy]);
}

function useAskBeforeLeaving(isBusy: boolean) {
  const { t } = useLocale();
  const confirm = useConfirm();
  const blocker = useBlocker(({ currentLocation, nextLocation }) => isBusy && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    void confirm({ title: t(S.leaveFiles), message: t(S.leaveFilesText), confirmLabel: t(K.leave), cancelLabel: t(K.stay), icon: 'upload' }).then((yes) => (yes ? blocker.proceed() : blocker.reset()));
  }, [blocker.state]);
}

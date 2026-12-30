import { useState } from 'react';
import { useLocale } from '@zero1/i18n';
import type { ToyColor } from '@zero1/ui';
import { DragArea } from '../drag/DragArea.tsx';
import { DragPiece } from '../drag/DragPiece.tsx';
import type { Drop } from '../drag/controller.ts';
import { text } from '../harness/demoContent.ts';
import { StageHarness } from '../harness/StageHarness.tsx';
import { FitPieces, PieceGap } from '../layout/PieceGrid.tsx';
import { StageLayout } from '../layout/StageLayout.tsx';
import { Picture } from '../library/Picture.tsx';
import { DropZone } from '../pieces/DropZone.tsx';
import { PictureTile } from '../pieces/tiles.tsx';
import type { StageProps, WorksheetProps } from '../types.ts';
import { AnswerBox, CutCards, CutLine, JoinColumns, PictureBox } from '../worksheet/parts.tsx';
import { WorksheetPage } from '../worksheet/WorksheetPage.tsx';
import { shadowLogic, sortLogic, type PairsRound, type SortRound } from './games.ts';

const PAINTS: ToyColor[] = ['leaf', 'orange', 'turquoise', 'purple'];

/** A complete sorting game. */
function SortStage({ round: { baskets, pieces }, env, api }: StageProps<unknown, SortRound>) {
  const { t } = useLocale();
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const place = env.reveal ? Object.fromEntries(pieces.map(({ id, basketId }) => [id, basketId])) : placed;

  const drop = ({ pieceId, targetId, target }: Drop) => {
    const correct = pieces.find(({ id }) => id === pieceId)!.basketId === targetId;
    api.attempt({ question: pieceId, correct, resourceId: pieceId });
    if (!correct) return false;
    api.sparkle(target);
    const next = { ...placed, [pieceId]: targetId };
    setPlaced(next);
    if (Object.keys(next).length === pieces.length) api.complete();
  };
  /** A hint shows the first piece that is still waiting, the second one also its basket. */
  const waiting = pieces.find(({ id }) => !place[id]);
  const piece = ({ id, resourceId }: SortRound['pieces'][number]) => (
    <DragPiece key={id} id={id} label={t(env.resource(resourceId)?.name)} disabled={id in place}>
      <PictureTile resource={env.resource(resourceId)} showName={env.showWords} state={env.hint > 0 && id === waiting?.id ? 'hint' : 'idle'} />
    </DragPiece>
  );

  return (
    <DragArea env={env} api={api} onDrop={drop}>
      <StageLayout
        env={env}
        question={{
          count: baskets.length,
          max: 420,
          aspect: 1.15,
          children: baskets.map(({ id, name }, i) => {
            const inside = pieces.filter((each) => place[each.id] === id);
            return (
              <DropZone key={id} kind="basket" id={id} label={t(name)} title={t(name)} paint={PAINTS[i]} hint={env.hint > 1 && waiting?.basketId === id}>
                <FitPieces count={Math.max(3, inside.length)}>{inside.map(piece)}</FitPieces>
              </DropZone>
            );
          }),
        }}
        tray={{ count: pieces.length, max: 180, children: pieces.map((each) => (place[each.id] ? <PieceGap key={each.id} /> : piece(each))) }}
      />
    </DragArea>
  );
}

const CUT = text('Cut out the pictures and glue them where they belong.', 'Découpe les images et colle-les à leur place.', 'قُصَّ الصُّوَرَ وَأَلْصِقْهَا فِي مَكَانِهَا.');

/** Baskets above the line, pictures to cut out below it. */
function SortSheet({ rounds: [round], env }: WorksheetProps<unknown, SortRound>) {
  const { t } = useLocale();
  if (!round) return null;
  const { baskets, pieces } = round;
  return (
    <WorksheetPage instruction={t(CUT)}>
      <div className="flex flex-1 gap-[6mm]">
        {baskets.map(({ id, name }) => {
          const members = pieces.filter(({ basketId }) => basketId === id);
          return (
            <section key={id} className="flex flex-1 flex-col gap-[3mm] rounded-[5mm] border-[0.5mm] border-ink p-[4mm]">
              <h2 className="text-center text-[7mm]">{t(name)}</h2>
              <div className="min-h-0 flex-1">
                <FitPieces count={members.length} gap={10}>
                  {members.map(({ resourceId }) => (
                    <AnswerBox key={resourceId} glue><PictureBox resource={env.resource(resourceId)} plain /></AnswerBox>
                  ))}
                </FitPieces>
              </div>
            </section>
          );
        })}
      </div>
      <CutLine />
      <CutCards max={42}>{pieces.map(({ id, resourceId }) => <PictureBox key={id} resource={env.resource(resourceId)} showName plain />)}</CutCards>
    </WorksheetPage>
  );
}

const shadowOf = (id: string) => `shadow-${id}`;

/** A complete shadow game. */
function ShadowStage({ round: { left, right }, env, api }: StageProps<unknown, PairsRound>) {
  const { t } = useLocale();
  const [found, setFound] = useState<string[]>([]);
  const done = env.reveal ? left : found;
  const waiting = left.find((id) => !done.includes(id));
  const nameOf = (id: string) => t(env.resource(id)?.name);

  const drop = ({ pieceId, targetId, target }: Drop) => {
    const correct = targetId === shadowOf(pieceId);
    api.attempt({ question: pieceId, correct, resourceId: pieceId });
    if (!correct) return false;
    api.sparkle(target);
    setFound([...found, pieceId]);
    if (found.length + 1 === left.length) api.complete();
  };
  const piece = (id: string) => (
    <DragPiece key={id} id={id} label={nameOf(id)} disabled={done.includes(id)}>
      <PictureTile resource={env.resource(id)} showName={env.showWords} state={done.includes(id) ? 'correct' : env.hint > 0 && id === waiting ? 'hint' : 'idle'} />
    </DragPiece>
  );

  return (
    <DragArea env={env} api={api} onDrop={drop}>
      <StageLayout
        env={env}
        question={{
          count: left.length,
          children: left.map((id) => (
            <DropZone key={id} id={shadowOf(id)} label={nameOf(id)} accepts={!done.includes(id)} filled={done.includes(id)} hint={env.hint > 1 && id === waiting}>
              {done.includes(id) ? piece(id) : <Picture resource={env.resource(id)} silhouette />}
            </DropZone>
          )),
        }}
        tray={{ count: right.length, children: right.map((id) => (done.includes(id) ? <PieceGap key={id} /> : piece(id))) }}
      />
    </DragArea>
  );
}

const JOIN = text('Join each picture with its shadow.', 'Relie chaque image à son ombre.', 'نَصِلُ كُلَّ صُورَةٍ بِظِلِّهَا.');

function ShadowSheet({ rounds, env }: WorksheetProps<unknown, PairsRound>) {
  const { t } = useLocale();
  return rounds.map(({ left, right }, i) => (
    <WorksheetPage key={i} instruction={t(JOIN)} page={i + 1} pages={rounds.length}>
      <JoinColumns
        start={right.map((id) => ({ id, children: <PictureBox resource={env.resource(id)} size={38} /> }))}
        end={left.map((id) => ({ id: shadowOf(id), children: <PictureBox resource={env.resource(id)} silhouette size={38} /> }))}
        links={left.map((id) => ({ from: id, to: shadowOf(id) }))}
      />
    </WorksheetPage>
  ));
}

const ANIMALS = ['cow', 'sheep', 'horse', 'hen', 'duck', 'lion', 'elephant', 'giraffe', 'zebra', 'fish', 'whale', 'dolphin', 'octopus', 'bear', 'fox', 'owl'];

export function Sorting() {
  return <StageHarness view={{ Stage: SortStage, Worksheet: SortSheet }} logic={sortLogic} config={{ resourceIds: ANIMALS, attribute: 'habitat' }} background="bg-valley" />;
}

export function Shadows() {
  return <StageHarness view={{ Stage: ShadowStage, Worksheet: ShadowSheet }} logic={shadowLogic} config={{ resourceIds: [...ANIMALS, 'apple', 'banana', 'tree', 'star'] }} background="bg-beach" />;
}

import type { CSSProperties } from 'react';
import { ExercisePages, FitText, JoinColumns, PictureBox, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import './drag-drop.css';
import type { DragConfig, DragRound } from './logic.ts';
import { PAPER } from './strings.ts';

/** Two columns to be joined with a pencil: pictures, and their shadows, partners or words. Two small rounds share a page. */
export function Worksheet({ config: { mode }, rounds, env }: WorksheetProps<DragConfig, DragRound>) {
  const { t } = useLocale();
  const pieces = rounds.flatMap((round) => round.pieces);
  const rows = Math.max(...rounds.map((round) => round.pieces.length));
  const perPage = rows > 3 ? 1 : 2;
  /** Millimetres. Words are wide, and the pencil needs room between the columns. */
  const size = Math.min(mode === 'words' ? 36 : 40, 174 / perPage / rows);
  const todo = pieces.some(({ targetId }) => targetId === null) ? `${t(PAPER[mode])} ${t(PAPER.alone)}` : t(PAPER[mode]);
  return (
    <ExercisePages items={rounds} perPage={perPage} instruction={todo}>
      {(round) => (
        <JoinColumns
          className="dd-paper"
          style={{ '--tag-h': `${Math.min(17, Math.max(11, size * 0.6))}mm` } as CSSProperties}
          start={round.pieces.map(({ id, resourceId }) => ({ id, children: <PictureBox resource={env.resource(resourceId)} size={size} /> }))}
          end={mixed(round).map(({ id, resourceId }) => ({
            id,
            children:
              mode === 'words' ? (
                <FitText className="dd-paper-tag">{t(env.resource(resourceId)?.name)}</FitText>
              ) : (
                <PictureBox resource={env.resource(resourceId)} silhouette={mode === 'shadow'} size={size} className="dd-paper-frame" />
              ),
          }))}
          links={round.pieces.flatMap(({ id, targetId }) => (targetId ? { from: id, to: targetId } : []))}
        />
      )}
    </ExercisePages>
  );
}

/** Lines that go straight across would give the answer away, so the targets move on until there are as few as possible. */
function mixed({ pieces, targets }: DragRound) {
  const straight = (order: DragRound['targets']) => order.filter(({ id }, i) => pieces[i]!.targetId === id).length;
  return targets.map((_, i) => [...targets.slice(i), ...targets.slice(0, i)]).reduce((best, order) => (straight(order) < straight(best) ? order : best));
}

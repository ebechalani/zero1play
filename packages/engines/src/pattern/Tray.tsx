import type { CSSProperties, SyntheticEvent } from 'react';
import { DragPiece, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Ball, Name } from './beads.tsx';
import type { StagePlan } from './plan.ts';
import { S } from './strings.ts';

interface TrayProps {
  ids: readonly string[];
  plan: StagePlan;
  resource: StageEnv['resource'];
  /** The bead that a hint points at. */
  glowing: string | undefined;
  /** Nothing is left to choose. */
  isDone: boolean;
  /** Before a bead is taken, in whatever way. */
  onTouch(event: SyntheticEvent): void;
}

/** The beads to choose from, on one shelf or on several. */
export function Tray({ ids, plan: { choice, gap, perShelf, words }, resource, glowing, isDone, onTouch }: TrayProps) {
  const { t } = useLocale();
  return (
    <div
      className="z1-stage-tray pattern-tray"
      data-done={isDone || undefined}
      role="group"
      aria-label={t(S.choices)}
      style={{ '--piece-w': `${choice}px`, gap, padding: gap } as CSSProperties}
      onPointerDownCapture={onTouch}
      onClickCapture={onTouch}
      onKeyDownCapture={onTouch}
    >
      {shelves(ids, perShelf).map((shelf, row) => (
        <div key={row} style={{ gap }}>
          {shelf.map((id, i) => {
            const name = t(resource(id)?.name);
            const width = words ? Math.max(choice, words.choices[row * perShelf + i]) : undefined;
            const glows = id === glowing;
            return (
              <div key={id} data-choice style={{ width, paddingBottom: words?.height }}>
                {/* There are plenty of each kind, so one always stays behind. */}
                <DragPiece id={id} label={glows ? t(S.lookHere, { name }) : name} copy>
                  <Ball resource={resource(id)} state={glows ? 'hint' : 'idle'} />
                </DragPiece>
                {words && (
                  <Name letters={words.letters} width={words.lines === 2 ? width : undefined}>
                    {name}
                  </Name>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

const shelves = (ids: readonly string[], size: number) => Array.from({ length: Math.ceil(ids.length / size) }, (_, row) => ids.slice(row * size, (row + 1) * size));

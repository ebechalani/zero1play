// The last task in space: every planet flies back to its place in the row.
import { useEffect, useEffectEvent, useState } from 'react';
import { DragArea, DragPiece, DropTarget, FitText, heard, showPace, StageLayout, Tile, useEnding, useMarks, type Drop, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { DiscoverConfig, OrderRound } from './logic.ts';
import { Planet } from './Planet.tsx';
import { rankOf, type SkyId } from './pools.ts';
import { SKY_WORDS } from './sky.ts';
import { S } from './strings.ts';

const placeOf = (index: number) => `place-${index}`;
/** Milliseconds between two planets when the answer is shown. */
const SHOW = 420;

export function Order({ round: { things, tray }, env, api }: StageProps<DiscoverConfig, OrderRound>) {
  const { t, n, spoken } = useLocale();
  const marks = useMarks(env.speed);
  const [placed, setPlaced] = useState<readonly string[]>([]);
  const [isHeard, setHeard] = useState(false);
  const nameOf = (id: string) => SKY_WORDS[id as SkyId];
  const next = things.find((id) => !placed.includes(id));
  useEnding(next === undefined, isHeard, env, api);

  const begin = useEffectEvent(() => void api.say(spoken(S.order)));
  useEffect(() => begin(), []);
  const help = useEffectEvent(() => {
    if (next) api.announce(t(S.nextIs, { name: t(nameOf(next)) }));
  });
  useEffect(() => {
    if (env.hint > 0) help();
  }, [env.hint]);
  useEffect(() => {
    if (!env.reveal || next === undefined) return;
    const timer = setTimeout(() => setPlaced([...placed, next]), showPace(things.length, SHOW / env.speed));
    return () => clearTimeout(timer);
  }, [env.reveal, env.speed, next, placed, things.length]);

  const drop = ({ pieceId, targetId, target }: Drop) => {
    const index = things.findIndex((_, i) => placeOf(i) === targetId);
    const correct = things[index] === pieceId;
    api.attempt({ question: targetId, correct });
    if (!correct) {
      marks.flash(targetId, 'retry');
      return false;
    }
    api.sparkle(target);
    setPlaced([...placed, pieceId]);
    if (placed.length + 1 === things.length) void heard(api.say(spoken(nameOf(pieceId))), env.speed).then(() => setHeard(true));
  };
  const free = things.findIndex((id) => !placed.includes(id));

  return (
    <DragArea env={env} api={api} onDrop={drop} onPick={(id) => void api.say(spoken(nameOf(id)))} placeFor={() => (free < 0 ? null : placeOf(free))} help={t(S.orderHelp)} className="di-order" dir="ltr">
      <StageLayout
        env={env}
        direction="column"
        question={{
          count: things.length + 1,
          aspect: 0.82,
          max: 210,
          children: (
            <>
              <span className="di-first" data-far={rankOf(things[0]) > 1 || undefined} aria-hidden="true">
                <Planet id="sun" />
              </span>
              {things.map((id, i) => {
                const isFilled = placed.includes(id);
                return (
                  <DropTarget key={id} id={placeOf(i)} label={t(S.seat, { n: n(rankOf(id)) })} accepts={!isFilled} className="di-seat" data-filled={isFilled || undefined} data-free={(i === free && !env.reveal) || undefined} data-helped={(i === free && env.hint > 0) || undefined}>
                    <span className="di-hole">
                      {isFilled ? (
                        <DragPiece id={id} label={t(nameOf(id))} disabled>
                          <Planet id={id as SkyId} />
                        </DragPiece>
                      ) : (
                        <b>{n(rankOf(id))}</b>
                      )}
                    </span>
                    {isFilled && <FitText className="di-tile-name">{t(nameOf(id))}</FitText>}
                  </DropTarget>
                );
              })}
            </>
          ),
        }}
        tray={{
          count: tray.length,
          aspect: 0.86,
          max: 180,
          children: tray.map((id) => (
            <span key={id} className="di-tray-place">
              {!placed.includes(id) && (
                <DragPiece id={id} label={t(nameOf(id))}>
                  <Tile paint="#4A4FA8" state={id === next && env.hint > 1 ? 'hint' : 'idle'} className="di-answer">
                    <Planet id={id as SkyId} />
                    <FitText className="di-tile-name">{t(nameOf(id))}</FitText>
                  </Tile>
                </DragPiece>
              )}
            </span>
          )),
        }}
      />
    </DragArea>
  );
}

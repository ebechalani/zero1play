import { useRef, type CSSProperties } from 'react';
import { DragArea, DragPiece, DropTarget, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { Load } from './loads.ts';
import type { TrainConfig, TrainRound } from './logic.ts';
import { AIR, BED, EDGE, GAP, planRoom, planSign, TALL } from './plan.ts';
import { Shed } from './Shed.tsx';
import { Station, Train, type Move } from './Station.tsx';
import { NAMES, S } from './strings.ts';
import './train.css';
import { placeId, useTrain, type Phase } from './useTrain.ts';
import { Covered, Locomotive, Wagon } from './Wagon.tsx';

const MODEL: Record<Phase, Move> = { look: 'in', leaving: 'out', build: 'away', peek: 'in' };
const OURS: Record<Phase, Move> = { look: 'away', leaving: 'away', build: 'in', peek: 'out' };

export function Stage({ config, round, env, api }: StageProps<TrainConfig, TrainRound>) {
  const { t, n } = useLocale();
  const { train, shed, task, isMixed } = round;
  const table = useRef<HTMLDivElement>(null);
  const size = useStageSize(table);

  const hasPictures = config.wagons === 'pictures';
  const nameOf = (id: string) => t(hasPictures ? env.resource(id)?.name : NAMES[id as Load]);
  const sayName = (id: string) => {
    const resource = hasPictures ? env.resource(id) : undefined;
    void (resource ? api.sayResource(resource) : api.say(nameOf(id)));
  };
  const game = useTrain({ round, hasPictures, table, nameOf, sayName, env, api });
  const { phase, order, waiting, isWhole, isDriving, isBuilding } = game;

  // A wagon keeps its colour wherever it goes. Those that are only seen on the rails take the next ones.
  const everybody = [...shed, ...train.filter((id) => !shed.includes(id))];
  const wagon = (id: string) => <Wagon {...(hasPictures ? { resource: env.resource(id) } : { load: id as Load })} paint={everybody.indexOf(id)} />;
  const isCounted = task === 'backwards';

  const hasSign = isMixed || task !== 'same';
  const { letters, high } = planSign(size, env.scale, game.longestSign);
  const room = size.width > 0 ? planRoom(size, { wagons: train.length, shed: shed.length, scale: env.scale, sign: hasSign ? high : 0 }) : null;
  const style = room && ({ '--u': `${room.unit}px`, '--tall': TALL, '--gap': GAP, '--bed': BED, '--air': AIR, '--way': `${size.width}px`, '--edge': `${EDGE}px`, '--speed': env.speed } as CSSProperties);
  const loco = (isWaving: boolean) => <Locomotive friend={env.friend} isWaving={isWaving} onTouch={game.greet} />;

  return (
    <DragArea
      // Wagons can only be moved while the shed is open.
      env={{ ...env, paused: env.paused || phase !== 'build' || isWhole }}
      api={{ sfx: api.sfx, announce: () => {} }}
      onPick={sayName}
      onDrop={game.drop}
      placeFor={game.placeFor}
      help={t(S.howTo)}
      className="train-stage"
    >
      <div ref={table} className="train-table" style={style ?? undefined} data-calm={env.reducedMotion || undefined}>
        {room && (
          <>
            <Station rows={room.rows.length} isRolling={phase !== 'build' || isDriving}>
              {game.sign && !isWhole && (
                <p key={game.sign} className="train-sign" style={{ fontSize: letters }}>
                  {game.sign}
                </p>
              )}
              <Train layer="model" label={t(S.station)} rows={room.rows} move={MODEL[phase]} engine={loco(false)} isThere={() => true} numberOf={isCounted ? (place) => n(train.length - place) : undefined}>
                {(place) => (
                  <button type="button" className="train-touch" data-wagon={place} aria-label={t(S.wagon, { n: n(place + 1), name: nameOf(train[place]) })} onClick={() => game.touch('model', place, train[place])}>
                    {wagon(train[place])}
                  </button>
                )}
              </Train>
              <Train layer="ours" label={t(S.yours)} rows={room.rows} move={isDriving ? 'out' : OURS[phase]} engine={loco(isWhole)} isThere={(place) => game.standsAt(place) !== null} numberOf={isCounted ? (place) => n(place + 1) : undefined}>
                {(place) => {
                  const id = game.standsAt(place);
                  const isMine = game.filled.includes(place);
                  const isClue = game.step?.clue === place && !isWhole;
                  return (
                    <DropTarget
                      id={placeId(place)}
                      label={t(S.place, { n: n(place + 1) })}
                      accepts={game.accepts(place)}
                      className="train-place"
                      data-wagon={place}
                      data-next={(place === waiting && !env.reveal) || undefined}
                      data-strong={(env.hint > 1 && place === waiting) || undefined}
                      data-clue={isClue || undefined}
                      onClick={() => id && game.touch('ours', place, id === 'covered' ? null : id)}
                    >
                      {id === null ? (
                        <span className="train-ghost">
                          <i />
                          <i />
                        </span>
                      ) : id === 'covered' ? (
                        <Covered />
                      ) : isMine ? (
                        <DragPiece id={order[place]} label={t(S.wagon, { n: n(place + 1), name: nameOf(id) })} disabled>
                          {wagon(id)}
                        </DragPiece>
                      ) : (
                        wagon(id)
                      )}
                    </DropTarget>
                  );
                }}
              </Train>
            </Station>
            <Shed
              room={room}
              ids={shed}
              isOpen={isBuilding}
              isGreen={phase === 'look' || phase === 'leaving'}
              isReady={!isWhole && !env.reveal && (phase === 'look' || phase === 'build')}
              isDone={isWhole}
              glowing={env.hint > 1 && !env.reveal && waiting !== undefined ? order[waiting] : undefined}
              onSignal={game.signal}
            >
              {(id) =>
                !game.filled.some((place) => order[place] === id) && (
                  <DragPiece id={id} label={nameOf(id)}>
                    {wagon(id)}
                  </DragPiece>
                )
              }
            </Shed>
          </>
        )}
      </div>
    </DragArea>
  );
}

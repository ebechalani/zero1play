import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { Drawing, Icon } from '@zero1/art';
import { createRng, forLevel, type Difficulty } from '@zero1/core';
import { CharacterView, Picture, type ContentEditorProps } from '@zero1/engine-sdk';
import { definePlural, defineStrings, LEVEL_NAMES, LEVELS, useLocale } from '@zero1/i18n';
import { Badge, Button, Field, IconButton, NumberField, Segmented } from '@zero1/ui';
import { ERASER, FLAG, ROCK, STAR } from './drawings.ts';
import { controlOf, isPossible, MAP_LIMITS, type DrawnMap, type RobotConfig } from './logic.ts';
import { MapPicture } from './MapPicture.tsx';
import './robot-grid.css';
import { DIRECTIONS, inventMap, same, solve, type Cell, type Control } from './world.ts';

const S = defineStrings('robot-grid.editor', {
  level: { en: 'Level', fr: 'Niveau', ar: 'المستوى' },
  maps: { en: 'Maps of this level', fr: 'Cartes de ce niveau', ar: 'خرائط هذا المستوى' },
  invented: {
    en: 'No map of your own for this level: the game invents new ones every time.',
    fr: 'Aucune carte personnelle pour ce niveau : le jeu en invente de nouvelles à chaque partie.',
    ar: 'لا توجد خريطة من رسمك لهذا المستوى: تبتكر اللعبة خرائط جديدة في كل مرة.',
  },
  add: { en: 'Draw a map', fr: 'Dessiner une carte', ar: 'رسم خريطة' },
  invent: { en: 'Invent a map', fr: 'Inventer une carte', ar: 'ابتكار خريطة' },
  duplicate: { en: 'Duplicate the map', fr: 'Dupliquer la carte', ar: 'نسخ الخريطة' },
  remove: { en: 'Remove the map', fr: 'Supprimer la carte', ar: 'حذف الخريطة' },
  map: { en: 'Map {n}', fr: 'Carte {n}', ar: 'الخريطة {n}' },
  cols: { en: 'Columns', fr: 'Colonnes', ar: 'الأعمدة' },
  rows: { en: 'Rows', fr: 'Lignes', ar: 'الصفوف' },
  tool: { en: 'Tool', fr: 'Outil', ar: 'الأداة' },
  robot: { en: 'Robot', fr: 'Robot', ar: 'الروبوت' },
  goal: { en: 'Goal', fr: 'But', ar: 'الهدف' },
  rock: { en: 'Obstacle', fr: 'Obstacle', ar: 'عائق' },
  item: { en: 'Pick-up', fr: 'Objet', ar: 'غرض' },
  erase: { en: 'Eraser', fr: 'Gomme', ar: 'ممحاة' },
  paint: { en: 'Touch the tiles, or paint over them.', fr: 'Touchez les cases ou peignez dessus.', ar: 'المس المربعات أو ارسم فوقها.' },
  paintRobot: { en: 'Touch a tile. Touch the robot again to turn it.', fr: 'Touchez une case. Touchez encore le robot pour le faire tourner.', ar: 'المس مربعًا. المس الروبوت مرة أخرى لتديره.' },
  impossible: { en: 'The robot cannot reach everything', fr: 'Le robot ne peut pas tout atteindre', ar: 'لا يستطيع الروبوت الوصول إلى كل شيء' },
  wheel: { en: 'No wheel with so few places leads there', fr: 'Aucune roue avec si peu de places n’y mène', ar: 'لا توجد عجلة بهذا العدد القليل من الأماكن توصل إلى الهدف' },
  tile: { en: 'Column {x}, row {y}', fr: 'Colonne {x}, ligne {y}', ar: 'العمود {x}، الصف {y}' },
  tileWith: { en: 'Column {x}, row {y}: {what}', fr: 'Colonne {x}, ligne {y} : {what}', ar: 'العمود {x}، الصف {y}: {what}' },
});
const STEPS = definePlural('robot-grid.editor.steps', {
  en: { one: 'Can be solved in {count} step', other: 'Can be solved in {count} steps' },
  fr: { one: 'Réalisable en {count} étape', other: 'Réalisable en {count} étapes' },
  ar: { one: 'يمكن حلها في خطوة واحدة', two: 'يمكن حلها في خطوتين', few: 'يمكن حلها في {count} خطوات', many: 'يمكن حلها في {count} خطوة', other: 'يمكن حلها في {count} خطوة' },
});

const TOOLS = ['robot', 'goal', 'rock', 'item', 'erase'] as const;
type Tool = (typeof TOOLS)[number];
/** As many as the configuration accepts. */
const MAX = { maps: 40, walls: 40, items: 5 } as const;

const cellsOf = ({ cols, rows }: Pick<DrawnMap, 'cols' | 'rows'>): Cell[] => Array.from({ length: cols * rows }, (_, i) => ({ x: i % cols, y: Math.floor(i / cols) }));

/** Which tool would have made what is on this tile. */
function whatIsOn({ start, goal, walls, items }: DrawnMap, cell: Cell): Exclude<Tool, 'erase'> | null {
  const here = (other: Cell) => same(other, cell);
  return here(start) ? 'robot' : here(goal) ? 'goal' : walls.some(here) ? 'rock' : items.some(here) ? 'item' : null;
}

/** What a tool does to a tile. The robot and the goal always have a place of their own. */
function paint(map: DrawnMap, tool: Tool, cell: Cell): DrawnMap {
  const there = whatIsOn(map, cell);
  if (there === 'robot' || there === 'goal' || there === tool) return map;
  const rest = { ...map, walls: map.walls.filter((wall) => !same(wall, cell)), items: map.items.filter((item) => !same(item, cell)) };
  switch (tool) {
    case 'robot':
      return { ...rest, start: { ...cell, dir: map.start.dir } };
    case 'goal':
      return { ...rest, goal: cell };
    case 'rock':
      return map.walls.length < MAX.walls ? { ...rest, walls: [...rest.walls, cell] } : map;
    case 'item':
      return map.items.length < MAX.items ? { ...rest, items: [...rest.items, cell] } : map;
    case 'erase':
      return there ? rest : map;
  }
}

const turned = (map: DrawnMap): DrawnMap => ({ ...map, start: { ...map.start, dir: DIRECTIONS[(DIRECTIONS.indexOf(map.start.dir) + 1) % 4] } });

/** Another size keeps everything that still fits. The robot and the goal move inside if they have to. */
function resize(map: DrawnMap, cols: number, rows: number): DrawnMap {
  const inside = ({ x, y }: Cell): Cell => ({ x: Math.min(x, cols - 1), y: Math.min(y, rows - 1) });
  const start = { ...map.start, ...inside(map.start) };
  const wish = inside(map.goal);
  const goal = same(wish, start) ? cellsOf({ cols, rows }).findLast((cell) => !same(cell, start))! : wish;
  const stays = (cell: Cell) => cell.x < cols && cell.y < rows && !same(cell, start) && !same(cell, goal);
  return { ...map, cols, rows, start, goal, walls: map.walls.filter(stays), items: map.items.filter(stays) };
}

/** Solving takes a moment, and most maps stay as they are. */
const known = new WeakMap<DrawnMap, Partial<Record<Control, number | null>>>();
/** In how many steps the robot can do it, or null. */
function stepsOf(map: DrawnMap, control: Control): number | null {
  const steps = known.get(map) ?? {};
  known.set(map, steps);
  if (steps[control] === undefined) steps[control] = solve(map, control)?.length ?? null;
  return steps[control];
}

/** Maps that a teacher draws, one level at a time. */
export function Editor({ config, onChange, library, difficulty }: ContentEditorProps<RobotConfig>) {
  const { t, tn, n } = useLocale();
  const name = useId();
  const [level, setLevel] = useState<Difficulty>(difficulty);
  const [tool, setTool] = useState<Tool>('rock');
  /** Counted within the level. */
  const [chosen, setChosen] = useState(0);
  const show = (level: Difficulty) => {
    setLevel(level);
    setChosen(0);
  };
  // Somebody looks at another level of the game: here as well.
  const [seen, setSeen] = useState(difficulty);
  if (seen !== difficulty) {
    setSeen(difficulty);
    show(difficulty);
  }

  const { maps } = config;
  const { cols, rows, walls, items, repeat } = forLevel(config.levels, level);
  const control = controlOf(config, level);
  /** A wheel has few places, so it cannot do every map that the robot can. */
  const isLostOn = (map: DrawnMap) => stepsOf(map, control) === null || (config.mode === 'loop' && !isPossible(config, level, map));
  const own = maps.flatMap((map, index) => (map.level === level ? { map, index } : []));
  const at = Math.min(chosen, own.length - 1);
  const current = own[at];
  const isTurning = control === 'turns';
  const steps = current && stepsOf(current.map, control);
  const resource = (id: string) => library.resource(id);

  const change = (map: DrawnMap, kind?: string) => onChange({ ...config, maps: maps.map((each, index) => (index === current?.index ? map : each)) }, kind);
  const add = (map: DrawnMap) => {
    onChange({ ...config, maps: [...maps, map] });
    setChosen(own.length);
  };
  const draw = () => {
    const y = Math.floor(rows / 2);
    add({ level, cols, rows, start: { x: 0, y, dir: 'right' }, goal: { x: cols - 1, y }, walls: [], items: [] });
  };
  const invent = () => add({ ...inventMap(createRng(Date.now()), { cols, rows, control, items, walls: Math.min(walls, Math.floor((cols * rows) / 2)), repeating: repeat }), level });
  const remove = () => {
    onChange({ ...config, maps: maps.filter((_, index) => index !== current?.index) });
    setChosen(Math.max(0, at - 1));
  };

  const picture = (id: string | null | undefined, fallback: string) => (id ? <Picture resource={resource(id)} still alt="" /> : <Drawing svg={fallback} />);
  const pictures: Record<Tool, ReactNode> = {
    robot: <CharacterView id={config.robotId ?? 'one'} still />,
    goal: picture(config.goalId, FLAG),
    rock: picture(config.wallIds[0], ROCK),
    item: picture(config.itemId, STAR),
    erase: <Drawing svg={ERASER} />,
  };
  const isFull = maps.length >= MAX.maps;

  return (
    <div className="rg-editor">
      <Segmented label={t(S.level)} value={String(level)} onChange={(value) => show(Number(value) as Difficulty)} options={LEVELS.map((each) => ({ value: String(each), label: t(LEVEL_NAMES[each]) }))} />
      <Field group label={t(S.maps)} help={own.length === 0 ? t(S.invented) : undefined}>
        <div className="rg-editor-maps">
          {/* Numbered over all levels, as in the messages of `validate`. */}
          {own.map(({ map, index }, i) => {
            const isLost = isLostOn(map);
            const label = t(S.map, { n: n(index + 1) });
            return (
              <button key={index} type="button" aria-label={isLost ? `${label}. ${t(stepsOf(map, control) === null ? S.impossible : S.wheel)}` : label} aria-pressed={i === at} onClick={() => setChosen(i)}>
                <MapPicture map={map} look={config} resource={resource} turns={isTurning} tile={`${84 / Math.max(map.cols, map.rows)}px`} />
                <span data-lost={isLost || undefined}>
                  {isLost && <Icon name="warning" />}
                  {n(index + 1)}
                </span>
              </button>
            );
          })}
        </div>
      </Field>
      <div className="rg-editor-row">
        <Button icon="plus" size="sm" disabled={isFull} onClick={draw}>{t(S.add)}</Button>
        <Button icon="magic" size="sm" disabled={isFull} onClick={invent}>{t(S.invent)}</Button>
        {current && (
          <span className="rg-editor-chosen">
            <IconButton icon="duplicate" label={t(S.duplicate)} size="sm" disabled={isFull} onClick={() => add({ ...current.map })} />
            <IconButton icon="trash" label={t(S.remove)} size="sm" onClick={remove} />
          </span>
        )}
      </div>
      {current && (
        <div className="rg-editor-work">
          <div className="rg-editor-row rg-editor-size">
            <NumberField label={t(S.cols)} value={current.map.cols} min={MAP_LIMITS.cols[0]} max={MAP_LIMITS.cols[1]} onChange={(value) => change(resize(current.map, value, current.map.rows))} />
            <NumberField label={t(S.rows)} value={current.map.rows} min={MAP_LIMITS.rows[0]} max={MAP_LIMITS.rows[1]} onChange={(value) => change(resize(current.map, current.map.cols, value))} />
          </div>
          <Field group label={t(S.tool)} help={t(tool === 'robot' && isTurning ? S.paintRobot : S.paint)} className="rg-editor-tools">
            <div>
              {TOOLS.map((each) => (
                <label key={each}>
                  <input type="radio" name={name} checked={tool === each} onChange={() => setTool(each)} />
                  <span>{pictures[each]}</span>
                  {t(S[each])}
                </label>
              ))}
            </div>
          </Field>
          <Canvas map={current.map} tool={tool} label={t(S.map, { n: n(current.index + 1) })} config={config} turns={isTurning} library={library} onChange={change} />
          <p className="rg-editor-result" role="status">
            {steps == null || isLostOn(current.map) ? <Badge tone="orange" icon="warning">{t(steps == null ? S.impossible : S.wheel)}</Badge> : <Badge tone="leaf" icon="check">{tn(STEPS, steps)}</Badge>}
          </p>
        </div>
      )}
    </div>
  );
}

interface CanvasProps {
  map: DrawnMap;
  tool: Tool;
  label: string;
  config: RobotConfig;
  turns: boolean;
  library: ContentEditorProps['library'];
  onChange(map: DrawnMap, kind?: string): void;
}

/** What one finger does from the moment it comes down. Undo takes back a whole stroke. */
interface Stroke {
  kind: string;
  tool: Tool;
  /** The map before the stroke, and now. */
  before: DrawnMap;
  map: DrawnMap;
  last: Cell;
  hasMoved: boolean;
}

/** The tiles that a quick finger went over since it was seen last. */
function between(from: Cell, to: Cell): Cell[] {
  const count = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y));
  return Array.from({ length: count }, (_, i) => ({ x: Math.round(from.x + ((to.x - from.x) * (i + 1)) / count), y: Math.round(from.y + ((to.y - from.y) * (i + 1)) / count) }));
}

const STEP: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** The map to paint on, with a finger, a mouse, or the arrow keys and Enter. */
function Canvas({ map, tool, label, config, turns, library, onChange }: CanvasProps) {
  const { t, n } = useLocale();
  const area = useRef<HTMLDivElement>(null);
  const stroke = useRef<Stroke | null>(null);
  /** The tile that has the focus, or had it last. */
  const [cursor, setCursor] = useState<Cell>(map.start);
  const inside = (value: number, count: number) => Math.min(count - 1, Math.max(0, Math.floor(value)));

  const cellAt = ({ clientX, clientY }: PointerEvent): Cell => {
    const box = area.current!.getBoundingClientRect();
    return { x: inside(((clientX - box.left) / box.width) * map.cols, map.cols), y: inside(((clientY - box.top) / box.height) * map.rows, map.rows) };
  };
  /** The same tool on the same thing takes it away again. */
  const toolFor = (cell: Cell): Tool => ((tool === 'rock' || tool === 'item') && whatIsOn(map, cell) === tool ? 'erase' : tool);
  const press = (cell: Cell) => {
    const next = tool === 'robot' && turns && same(cell, map.start) ? turned(map) : paint(map, toolFor(cell), cell);
    if (next !== map) onChange(next);
  };

  const down = (event: PointerEvent) => {
    if (event.button !== 0 || stroke.current) return;
    area.current!.setPointerCapture(event.pointerId);
    const cell = cellAt(event);
    stroke.current = { kind: `stroke:${event.timeStamp}`, tool: toolFor(cell), before: map, map, last: cell, hasMoved: false };
    // The robot turns when the finger leaves, because it may only be on its way to another tile.
    if (tool !== 'robot' || !same(cell, map.start)) follow([cell]);
  };
  const follow = (cells: Cell[]) => {
    const now = stroke.current!;
    // The robot and the goal are carried over everything. Only the tile where they stay is cleared for them.
    const isCarried = now.tool === 'robot' || now.tool === 'goal';
    const next = isCarried ? paint(now.before, now.tool, cells.at(-1)!) : cells.reduce((map, cell) => paint(map, now.tool, cell), now.map);
    if (next !== now.map) onChange(next, now.kind);
    now.map = next;
  };
  const move = (event: PointerEvent) => {
    const now = stroke.current;
    if (!now) return;
    const cell = cellAt(event);
    if (same(cell, now.last)) return;
    follow(between(now.last, cell));
    now.last = cell;
    now.hasMoved = true;
  };
  const up = () => {
    const now = stroke.current;
    stroke.current = null;
    if (now && !now.hasMoved && now.tool === 'robot' && same(now.last, now.before.start)) press(now.last);
  };
  const key = (event: KeyboardEvent) => {
    const step = STEP[event.key];
    if (!step) return;
    event.preventDefault();
    const [x, y] = [inside(cursor.x + step[0], map.cols), inside(cursor.y + step[1], map.rows)];
    area.current!.querySelectorAll('button')[y * map.cols + x]?.focus();
  };

  return (
    <div
      ref={area}
      className="rg-canvas"
      role="group"
      aria-label={label}
      style={{ '--ratio': map.cols / map.rows } as CSSProperties}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={key}
    >
      <MapPicture map={map} look={config} resource={(id) => library.resource(id)} turns={turns} tile={`calc(100cqw / ${map.cols})`}>
        {cellsOf(map).map((cell) => {
          const what = whatIsOn(map, cell);
          const place = { x: n(cell.x + 1), y: n(cell.y + 1) };
          return (
            <button
              key={`${cell.x},${cell.y}`}
              type="button"
              tabIndex={cell.x === inside(cursor.x, map.cols) && cell.y === inside(cursor.y, map.rows) ? 0 : -1}
              aria-label={what ? t(S.tileWith, { ...place, what: t(S[what]) }) : t(S.tile, place)}
              style={{ '--x': cell.x, '--y': cell.y } as CSSProperties}
              onFocus={() => setCursor(cell)}
              // Fingers paint. This is for keys and screen readers.
              onClick={(event) => event.detail === 0 && press(cell)}
            />
          );
        })}
      </MapPicture>
    </div>
  );
}

import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { createRng } from '@zero1/core';
import { Drawing } from '@zero1/art';
import { Picture, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { beginStroke, type Stroke, type Surface } from './brushes.ts';
import { toolSvg } from './drawings.ts';
import { floodFill } from './fill.ts';
import { INKS, channelsOf } from './inks.ts';
import { Invitation, MirrorLines } from './Guides.tsx';
import { pictureOfPaint } from './keep.ts';
import type { Point } from './line.ts';
import type { CanvasRound, PaintConfig, PaperKind, ToolId } from './logic.ts';
import { noteOf } from './notes.ts';
import type { ColorId } from './palette.ts';
import { beginShape, beginStamp } from './placing.ts';
import { SHAPE_IDS, SHAPE_NAMES, type ShapeId } from './shapes.ts';
import { pixelsFor, Sheet } from './sheet.ts';
import { useStamps } from './stamps.tsx';
import { S } from './strings.ts';
import { turnsFor } from './symmetry.ts';
import { Table, type Command, type Thing } from './Table.tsx';
import { colorThings, trayKindFor } from './tray.ts';
import { useFinish } from './useFinish.ts';
import { usePainter } from './usePainter.ts';

/** Thickness of a line, as a share of the sheet. The smallest hands get one that covers a lot. */
const WIDTHS = { thin: 0.018, medium: 0.04, thick: 0.078 };
type Width = keyof typeof WIDTHS;
const NEXT: Record<Width, Width> = { thin: 'medium', medium: 'thick', thick: 'thin' };
const DOTS: Record<Width, number> = { thin: 5, medium: 9, thick: 14 };
/** How large a stamp is, and a shape that is only tapped, for each thickness. */
const STAMP = { thin: 0.17, medium: 0.26, thick: 0.38 };
const TAP = { thin: 0.05, medium: 0.09, thick: 0.14 };

/** Free painting and painting in a mirror. */
export function Painting({ round, env, api }: StageProps<PaintConfig, CanvasRound>) {
  const { t } = useLocale();
  const { colors, parts } = round;
  const [color, setColor] = useState<ColorId>(colors[0]);
  const [tool, setTool] = useState<ToolId>(round.tools.includes('crayon') && env.difficulty > 1 ? 'crayon' : round.tools[0]);
  const [shape, setShape] = useState<ShapeId>('circle');
  const [width, setWidth] = useState<Width>(env.difficulty === 1 ? 'thick' : 'medium');
  const box = useStamps(round.stampIds, colors.length, env);
  const [stampId, setStamp] = useState(box.stamps[0].id);
  /** -1 is white, -2 the night, everything else a scene. */
  const papers = [-1, ...round.sceneIds.keys(), -2];
  const [paper, setPaper] = useState(round.paper === 'scene' ? 0 : round.paper === 'night' ? -2 : -1);
  const paperKind: PaperKind = paper >= 0 ? 'scene' : paper === -1 ? 'white' : 'night';

  /* ---------- The sheet ---------- */

  const place = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  const cursor = useRef<HTMLSpanElement>(null);
  const sheet = useRef<Sheet>(null);
  const size = useRef({ width: 1, height: 1 });
  const strokes = useRef(0);
  const [state, setState] = useState({ isBlank: true, canUndo: false });
  /** Was anything touched? Then nobody has to be invited any more. */
  const [hasBegun, setBegun] = useState(false);
  /** A sheet with something on it keeps its shape, also when the tablet is turned. */
  const [shapeOfSheet, setShapeOfSheet] = useState<number>();
  const look = () => setState({ isBlank: sheet.current!.isBlank, canUndo: sheet.current!.canUndo });

  const onSize = ({ width, height }: { width: number; height: number }) => {
    if (width === 0) return;
    size.current = { width, height };
    sheet.current ??= new Sheet(canvas.current!);
    const pixels = pixelsFor(width, height, devicePixelRatio || 1);
    sheet.current.fit(pixels.width, pixels.height);
  };

  const finish = useFinish({ env, api }, !state.isBlank, (framed) => pictureOfPaint(framed, { paper: paperKind, isRound: parts === 8 }));
  const isOff = env.paused || finish.isFramed;

  /** Pixels of the canvas for a share of the sheet. */
  const pixels = (share: number) => share * Math.sqrt(sheet.current!.canvas.width * sheet.current!.canvas.height);

  const begin = (at: Point): Stroke | null => {
    const { ctx, middle, mark, canvas: paint } = sheet.current!;
    const surface: Surface = { ctx, middle, mark, turns: turnsFor(parts) };
    const seed = createRng(round.seed + (strokes.current += 1)).int(1, 1e9);
    if (!hasBegun) {
      setBegun(true);
      setShapeOfSheet(size.current.width / size.current.height);
    }
    if (tool === 'fill') return fill(at);
    if (tool === 'shapes' || tool === 'stamps') {
      const layer = preview.current!;
      if (layer.width !== paint.width || layer.height !== paint.height) [layer.width, layer.height] = [paint.width, paint.height];
      const over = layer.getContext('2d')!;
      if (tool === 'shapes') return beginShape(surface, over, shape, color, pixels(TAP[width]));
      const picture = box.pictureOf(stampId);
      return picture ? beginStamp(surface, over, picture, pixels(STAMP[width])) : null;
    }
    if (tool !== 'eraser') api.note(noteOf(colors, color), { instrument: 'marimba', volume: 0.35, seconds: 0.3 });
    return beginStroke(surface, { tool, color, width: pixels(WIDTHS[width]), seed });
  };

  /** Pours colour into an area, and into those that the mirror shows. */
  const fill = (at: Point): Stroke => ({
    add() {
      const { ctx, canvas, middle, mark } = sheet.current!;
      const all = ctx.getImageData(0, 0, canvas.width, canvas.height);
      for (const [a, b, c, d] of turnsFor(parts)) {
        const [x, y] = [at.x - middle.x, at.y - middle.y];
        const filled = floodFill(all, middle.x + a * x + c * y, middle.y + b * x + d * y, channelsOf(color));
        if (!filled) continue;
        mark({ x: filled.x, y: filled.y }, 0);
        mark({ x: filled.x + filled.width, y: filled.y + filled.height }, 0);
      }
      ctx.putImageData(all, 0, 0);
    },
    hold() {},
    end() {},
  });

  const painter = usePainter({
    sheet, cursor, isOff, begin,
    isTap: tool === 'fill',
    onEnd() {
      if (sheet.current!.commit(tool !== 'eraser') && ['fill', 'shapes', 'stamps'].includes(tool)) api.sfx('drop');
      look();
    },
    onKeyBrush: (isDown) => api.announce(t(isDown ? S.down : S.up)),
  });

  /* ---------- What lies around it ---------- */

  const takeTool = (id: ToolId) => {
    api.sfx('pick');
    // Once more, and it is another shape.
    if (id === 'shapes' && tool === 'shapes') setShape(SHAPE_IDS[(SHAPE_IDS.indexOf(shape) + 1) % SHAPE_IDS.length]);
    setTool(id);
  };
  const takeColor = (id: ColorId) => {
    setColor(id);
    api.note(noteOf(colors, id), { instrument: 'marimba', seconds: 0.4 });
    // Whoever takes a colour wants to paint with it.
    if (tool === 'eraser' || tool === 'rainbow') setTool(round.tools.find((one) => one === 'crayon' || one === 'paint') ?? round.tools[0]);
  };
  const isStamping = tool === 'stamps';
  const tools = round.tools.map((id): Thing => ({
    id,
    label: id === 'shapes' ? t(S.shapes, { shape: t(SHAPE_NAMES[shape]) }) : t(S[id]),
    look: toolSvg(id, color, shape),
    isTaken: id === tool,
    onTake: () => takeTool(id),
  }));
  const tray = isStamping
    ? box.stamps.map(({ id, label, look }): Thing => ({
        id, label, look,
        isTaken: id === stampId,
        onTake() {
          setStamp(id);
          api.sfx('pick');
        },
      }))
    : colorThings(colors, tool === 'eraser' || tool === 'rainbow' ? null : color, env.difficulty, t, takeColor);

  const commands: Command[] = [
    ...(env.difficulty === 1
      ? []
      : [{
          id: 'width', label: t(S[width]),
          look: { art: <span className="pt-dots">{(['thin', 'medium', 'thick'] as const).map((id) => <i key={id} data-on={id === width || undefined} style={{ width: `${DOTS[id] * 2}%`, background: id === width ? INKS[color].base : undefined }} />)}</span> },
          onPress: () => {
            setWidth(NEXT[width]);
            api.sfx('tap');
          },
        }]),
    ...(round.sceneIds.length > 0 || env.difficulty > 1
      ? [{
          id: 'paper', label: t(S.paper), look: 'image' as const,
          onPress: () => {
            setPaper(papers[(papers.indexOf(paper) + 1) % papers.length]);
            api.sfx('flip');
          },
        }]
      : []),
    {
      id: 'undo', label: t(S.undo), look: 'undo', isOff: !state.canUndo || isOff,
      onPress() {
        if (painter.isBusy) return;
        sheet.current!.undo();
        api.sfx('whoosh');
        look();
      },
    },
    {
      id: 'fresh', label: t(S.fresh), look: 'file', isOff: state.isBlank || isOff,
      onPress() {
        if (painter.isBusy) return;
        api.sfx('flip');
        sheet.current!.clear();
        look();
      },
    },
  ];

  return (
    <Table
      env={env}
      tray={tray}
      trayKind={isStamping ? 'stamps' : trayKindFor(env.difficulty)}
      trayLabel={t(isStamping ? S.stamps : S.colors)}
      tools={tools}
      toolsLabel={t(S.toolbox)}
      commands={commands}
      isMade={!state.isBlank}
      finish={finish}
      aspect={parts > 2 ? 1 : shapeOfSheet}
      isRound={parts === 8}
      paper={paperKind}
      scene={paper >= 0 && <Picture resource={env.resource(round.sceneIds[paper])} alt="" className="pt-scene" />}
    >
      <div ref={place} className="pt-canvases" role="application" tabIndex={isOff ? -1 : 0} aria-label={t(S.sheet)} data-busy={painter.isBusy || undefined}
        onPointerDown={painter.onPointerDown} onPointerMove={painter.onPointerMove} onPointerUp={painter.onPointerUp} onPointerCancel={painter.onPointerCancel}
        onKeyDown={painter.onKeyDown} onKeyUp={painter.onKeyUp} onBlur={painter.onBlur}
      >
        <canvas ref={canvas} />
        <canvas ref={preview} width={1} height={1} />
        <span ref={cursor} className="pt-cursor" aria-hidden>
          <Drawing svg={toolSvg(tool, color, shape)} />
        </span>
      </div>
      {/* After the canvases: what comes earlier would not find them yet. */}
      <Measure place={place} onSize={onSize} />
      {parts !== 1 && <MirrorLines parts={parts} />}
      {!hasBegun && <Invitation way={parts} color={color} isDark={paperKind === 'night'} />}
    </Table>
  );
}

/** Tells the size of the sheet as soon as it is known, before anything is painted. */
function Measure({ place, onSize }: { place: RefObject<HTMLDivElement | null>; onSize(size: { width: number; height: number }): void }) {
  const size = useStageSize(place);
  useLayoutEffect(() => onSize(size));
  return null;
}

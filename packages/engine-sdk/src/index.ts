/* The contract between the player and the engines. */
export * from './types.ts';

/* Pictures and characters from the library. */
export { LibraryProvider, useFileUrl, useLibrary, type FileUrl } from './library/context.tsx';
export { Picture, type PictureProps } from './library/Picture.tsx';
export { SceneBackdrop, useScene, type Scene, type SceneBackdropProps } from './library/SceneBackdrop.tsx';
export { CharacterView, type CharacterViewProps } from './library/CharacterView.tsx';

/* Pieces: what children touch. */
export { Tile, type PieceState, type TileProps } from './pieces/Tile.tsx';
export { NumberTile, PictureTile, WordTile, type PictureTileProps } from './pieces/tiles.tsx';
export { Caption, type CaptionProps } from './pieces/Caption.tsx';
export type { Paint } from './pieces/paint.ts';
export { useMarks, type Marks } from './pieces/useMarks.ts';
export { useChoices, type Choices, type ChoicesOptions } from './pieces/useChoices.ts';

/* Room for them, on every screen. */
export { useStageSize, type Size } from './shared/useStageSize.ts';
export { fitGrid, planStage, type FitOptions, type Grid, type Pieces, type StagePlan, type StageRoom } from './layout/fitGrid.ts';
export { FitPieces, PieceGap, PieceGrid, type FitPiecesProps, type PieceGridProps } from './layout/PieceGrid.tsx';
export { StageLayout, type StageHalf, type StageLayoutProps } from './layout/StageLayout.tsx';

/* Moving pieces with fingers, taps and keys. */
export { DragArea, type DragAreaProps } from './drag/DragArea.tsx';
export { DragPiece, type DragPieceProps } from './drag/DragPiece.tsx';
export { DropTarget, useIsAsking, useTargetView, type DropTargetProps } from './drag/DropTarget.tsx';
export { DropZone, type DropZoneProps } from './pieces/DropZone.tsx';
export type { Drop, TargetView } from './drag/controller.ts';

/* Connecting things with ropes. */
export { ConnectorLayer, type ConnectorLayerProps, type RopeLink } from './connect/ConnectorLayer.tsx';
export { RopeBoard, type RopeBoardProps, type RopeEnd, type RopeSide } from './connect/RopeBoard.tsx';

/* Small things that every game needs. */
export { UNKNOWN } from './strings.ts';
export { useReducedMotion } from './shared/motion.ts';
export { FitText } from './shared/FitText.tsx';
export { useLetters } from './shared/letters.ts';
export { ANSWER_TIME, heard, showPace, useEnding, useShownSteps } from './shared/ending.ts';
export { holdClock } from './shared/clock.ts';
export { useLater } from './shared/later.ts';
export { canvasPicture, svgPicture } from './shared/keeping.ts';
export { STEP, useGameLoop, type GameLoop } from './shared/loop.ts';
export { isKeyClick, usePress } from './shared/press.ts';

/* Paper. */
export { useWorksheet, WorksheetProvider, type WorksheetFacts } from './worksheet/context.tsx';
export { ExercisePages, WorksheetPage, type ExercisePagesProps, type WorksheetPageProps } from './worksheet/WorksheetPage.tsx';
export { AnswerBox, CutCards, CutLine, JoinColumns, PictureBox, TickCircle, WritingLine } from './worksheet/parts.tsx';
export type { AnswerBoxProps, CutCardsProps, JoinColumnsProps, PictureBoxProps, WritingLineProps } from './worksheet/parts.tsx';

/* Writing: a keyboard and digits to touch, and the real keyboard. */
export * from './pads/index.ts';

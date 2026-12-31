/* What the studio needs from the app around it. */
export * from './host.tsx';

/* The library: looking for pictures and choosing them. */
export { EVERYTHING, type Search, type ShelfId } from './library/find.ts';
export { useLibrarySearch, type LibrarySearch } from './library/useLibrarySearch.ts';
export { ResourceBrowser, type ResourceBrowserProps } from './library/ResourceBrowser.tsx';
export { ResourceDetails, CollectMenu } from './library/ResourceDetails.tsx';
export { ResourcePicker, useResourcePicker, type PickRequest, type ResourcePickerProps } from './library/ResourcePicker.tsx';

/* Choosing a kind of game. */
export { KindsOfGames, type KindsOfGamesProps, type Look } from './kinds/KindsOfGames.tsx';
export { GROUPS } from './kinds/strings.ts';
export { useKindsIn } from './kinds/useKindsIn.ts';

/* Choosing and ordering activities. */
export { ActivityPicker, type ActivityGroup, type ActivityPickerProps } from './ActivityPicker.tsx';
export { moved, SortableList, type SortableListProps } from './SortableList.tsx';

/* Editing without fear. */
export { useHistory, type History } from './history.ts';
export { useAutosave, type Autosave, type SaveState } from './autosave.ts';
export { arrivals, useIsArriving } from './arrivals.ts';

/* The studio itself. */
export { ActivityEditor, type ActivityEditorProps, type EditorPanel, type EditorState } from './editor/ActivityEditor.tsx';
export { StoryEditor, type StoryEditorProps, type StoryEditorState } from './story/StoryEditor.tsx';
export { useTemplates } from './editor/Games.tsx';
export { sampleOf } from './editor/samples.ts';
export { GapFields, notesFrom, useSaveGaps, type Gap, type GapField } from './editor/Gaps.tsx';
export { fitRequest } from './magic.ts';

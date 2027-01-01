export type { EngineRegistry } from './registry.ts';
export {
  activityFiles,
  createActivity,
  duplicateActivity,
  freezeActivity,
  sharedAges,
  slotToFill,
  usedResourceIds,
  type CreateActivityInput,
} from './activity.ts';
export { readConfig, type ReadConfig } from './config.ts';
export { suggestTitle } from './titles.ts';
export { ActivityUnplayable, checkActivity, hasLevels, isFree, isPrintable, planActivity, type PlannedActivity, type PlanOptions } from './play.ts';
export { applyTheme, fittingTheme, themeSwapsPictures } from './theme.ts';
export { applyNotes } from './notes.ts';
export { runMagic, type MagicGap, type MagicInput, type MagicMissing, type MagicResult } from './magic.ts';
export {
  ideasToActivities,
  ideasToSequence,
  LEARNING_STAGES,
  learningStage,
  type IdeaContext,
  type LearningStage,
  type Lesson,
} from './lesson.ts';
export { parseTeacherRequest, type TeacherRequest } from './request.ts';
export { ideasForRequest, matchResources, themeForRequest, unknownTopicWords } from './match.ts';
export type { ThemeHint } from './vocabulary.ts';

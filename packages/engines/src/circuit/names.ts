// The names of the tasks. The boards themselves are only needed on the screen and on paper.

/** From easy to hard. */
export const TASKS = {
  1: ['gap', 'thing', 'corner', 'source'],
  2: ['switch', 'bell', 'row', 'side', 'flip', 'arrow'],
  3: ['both', 'either', 'fan', 'main', 'own', 'stays', 'equal', 'soft'],
} as const;
export const TASK_IDS = [...TASKS[1], ...TASKS[2], ...TASKS[3]] as const;
export type TaskId = (typeof TASK_IDS)[number];

/** What lies on the shelf for free building. */
export const FREE_KINDS = ['wire', 'corner', 'tee', 'battery', 'lamp', 'switch', 'push', 'motor', 'buzzer', 'led', 'resistor', 'spoon', 'stick'] as const;
export type FreeKind = (typeof FREE_KINDS)[number];

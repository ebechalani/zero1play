import { applyTheme, type Activity, type Difficulty, type EngineRegistry, type TeacherRequest, type Theme } from '@zero1/core';

const LEVELS: readonly Difficulty[] = [1, 2, 3];

/** Settings with these names hold the smallest and the biggest number of a game. */
const setNumber = (activity: Activity, engines: EngineRegistry, settingId: string, valueFor: (level: Difficulty) => number): Activity => {
  const spec = engines[activity.engine.id]?.settings.find(({ id }) => id === settingId);
  if (spec?.type !== 'number') return activity;
  const config = LEVELS.reduce((now, level) => spec.set(now, Math.min(spec.max, Math.max(spec.min, valueFor(level))), level), activity.config);
  return { ...activity, config };
};

/** Gives an activity what the teacher's sentence asked for, besides its pictures: numbers, age, level, language and scene. */
export function fitRequest(activity: Activity, request: Pick<TeacherRequest, 'range' | 'age' | 'difficulty' | 'lang'>, theme: Theme | null, engines: EngineRegistry): Activity {
  let next = activity;
  if (request.range) {
    const [from, to] = request.range;
    next = setNumber(next, engines, 'max', (level) => (level === 1 ? from + Math.ceil((to - from) / 2) : to));
    next = setNumber(next, engines, 'min', () => from);
  }
  if (request.age) next = { ...next, ageRange: request.age };
  if (request.difficulty) next = { ...next, difficulty: request.difficulty };
  if (request.lang) next = { ...next, languages: [request.lang] };
  // Only the scene: the pictures are what the teacher asked for.
  if (theme) next = { ...next, scene: applyTheme(next, theme, engines).scene };
  return next;
}

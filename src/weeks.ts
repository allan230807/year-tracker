import { add, weekKey, wd, type State } from "./core.ts";

export function updateGoal(state: State, key: string, text: string) {
  const value = text.trim();
  if (value === state.weeklyGoals?.[key]) return;
  if (state.completedWeeks) delete state.completedWeeks[key];
  if (value) (state.weeklyGoals ??= {})[key] = value;
  else if (state.weeklyGoals) delete state.weeklyGoals[key];
}
export function toggleGoal(state: State, key: string, today: string) {
  if (key > today || !state.weeklyGoals?.[key]) return;
  if (state.completedWeeks?.[key]) delete state.completedWeeks[key];
  else (state.completedWeeks ??= {})[key] = true;
}
export const weekEnd = (key: string, start: number) =>
  add(key, 6 - ((wd(key) + 7 - start) % 7));

export function weeklyResults(state: State, dates: string[]) {
  const start = state.settings.week;
  const keys = [...new Set(dates.map((d) => weekKey(d, start)))];
  const weeks = keys.map((key) => {
    const text = state.weeklyGoals?.[key] ?? "";
    return {
      key,
      end: weekEnd(key, start),
      text,
      complete: !!text && !!state.completedWeeks?.[key],
    };
  });
  return {
    weeks,
    defined: weeks.filter((w) => w.text).length,
    completed: weeks.filter((w) => w.complete).length,
  };
}

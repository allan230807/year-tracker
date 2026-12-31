import {
  add,
  date,
  iso,
  seq,
  wd,
  type Item,
  type State,
  type Task,
} from "./core.ts";

export function shiftMonth(d: string, n: number) {
  const anchor = date(d);
  const wanted = anchor.getDate();
  anchor.setMonth(anchor.getMonth() + n, 1);
  const last = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
  anchor.setDate(Math.min(wanted, last.getDate()));
  return iso(anchor);
}
export function monthDays(d: string, start: number) {
  const first = d.slice(0, 8) + "01";
  const offset = (wd(first) + 7 - start) % 7;
  const days = date(add(shiftMonth(first, 1), -1)).getDate();
  return seq(7 * Math.ceil((days + offset) / 7)).map((i) =>
    add(first, i - offset),
  );
}
export const isExamBlock = (t: Task, x: Item) =>
  t.note === x.id &&
  (t.examBlock || (t.fixed && t.goal === 2 && t.title === x.title));
export function calendarFor(state: State) {
  const exams = state.items
    .filter((x) => x.kind === "exam")
    .sort((a, b) => (a.day || "9999").localeCompare(b.day || "9999"));
  const events = new Map<string, Item[]>();
  const pending: Item[] = [];
  for (const exam of exams) {
    if (!exam.day || exam.status === "Sin fecha") pending.push(exam);
    else events.set(exam.day, [...(events.get(exam.day) ?? []), exam]);
  }
  const activities = state.tasks.filter(
    (t) => !t.note || !exams.some((x) => isExamBlock(t, x)),
  );
  return { events, pending, exams, activities };
}

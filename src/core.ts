import type { Book } from "./books.ts";
export const START = "2027-01-01";
export const pad = (n: number) => ("0" + n).slice(-2);
export const iso = (d = new Date()) =>
  d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
export const date = (s: string) => new Date(s + "T12:00:00");
export function add(s: string, n: number) {
  const d = date(s);
  d.setDate(d.getDate() + n);
  return iso(d);
}
export const beforeStart = (day: string) => day < START;
export const energyAt = (x: number, left: number, width: number) =>
  Math.round(Math.max(0, Math.min(1, (x - left) / width)) * 100);
export const weekKey = (day: string, start: number) => {
  const first = add(day, -((wd(day) + 7 - start) % 7));
  return first < START && add(first, 6) >= START ? START : first;
};
export const wd = (s: string) => (date(s).getDay() + 6) % 7;
const formats = new Map<string, Intl.DateTimeFormat>();
export const fmt = (
  s: string,
  opts: Intl.DateTimeFormatOptions = {
    weekday: "short",
    day: "numeric",
    month: "short",
  },
) => {
  const k = JSON.stringify(opts);
  if (!formats.has(k)) formats.set(k, new Intl.DateTimeFormat("es-ES", opts));
  return formats.get(k)!.format(date(s)).replaceAll(".", "");
};
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
export const uid = () => crypto.randomUUID();
export const fold = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
export type Task = {
  id: string;
  title: string;
  day: string;
  time: string;
  min: number;
  done: boolean;
  fixed: boolean;
  goal: number;
  branch?: number;
  priority?: boolean;
  until?: string;
  note?: string;
  examBlock?: boolean;
  effort?: number;
  implicit?: boolean;
};
export type Habit = {
  id: string;
  title: string;
  days: number[];
  goal: number;
  start: string;
  min: number;
  end?: string;
  branch?: number;
  why?: string;
};
export type Day = {
  energy?: number;
  /** Older records stored the first reading separately. */
  energyAM?: number;
  water?: number;
  sleep?: number;
  mood?: number;
  filled?: number[];
  checks?: string[];
  readingCheck?: string;
  workout?: number;
  rest?: boolean;
  light?: boolean;
  initialPlan?: number;
  zeroHours?: boolean;
};
export const morningEnergy = (day?: Day) => day?.energyAM ?? day?.energy;
export type Item = {
  id: string;
  kind: string;
  title: string;
  day: string;
  goal: number;
  body: string;
  status: string;
  value: number;
  n: number;
  url: string;
  ref: string;
  branch: number;
  extra: string;
  final?: number;
  semester?: number;
  code?: string;
  source?: string;
  preparation?: string[];
  reviewed?: boolean;
  attachment?: string;
  filename?: string;
};
export type Evidence = {
  done: boolean;
  day: string;
  title: string;
  body: string;
};
export type Campus = {
  semesters: { number: number; name: string; status: string }[];
  schedule: {
    weekday: number;
    start: string;
    end: string;
    course: string;
    room: string;
    teacher: string;
  }[];
  sources: { title: string; filename: string; attachment: string }[];
  title: string;
  url: string;
  archive?: unknown;
};
export type State = {
  books?: Book[];
  weeklyGoals?: Record<string, string>;
  completedWeeks?: Record<string, true>;
  campus?: Campus;
  timer?: { start: number; goal: number; title: string; day: string };
  revision?: number;
  tasks: Task[];
  habits: Habit[];
  days: Record<string, Day>;
  items: Item[];
  steps: Record<string, Evidence>;
  settings: {
    treeHours?: Record<number, number>;
    name: string;
    color: string;
    glass: number;
    water: number;
    reduce: boolean;
    exam: boolean;
    private: boolean;
    contrast: boolean;
    week: number;
    auto: boolean;
  };
};
export const names = [
  "Independencia",
  "Emprendimiento",
  "Universidad",
  "Formación",
];
export const days = [
  "lunes",
  "martes",
  "miercoles",
  "jueves",
  "viernes",
  "sabado",
  "domingo",
];
export const minOf = (s: string) =>
  Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
export const clock = (v: number) => pad(Math.floor(v / 60)) + ":" + pad(v % 60);
export const byTime = (a: Task, b: Task) =>
  (a.time || "99").localeCompare(b.time || "99");
export function parse(text: string, base: string, now = base): Task {
  let title = text.trim(),
    day = base,
    time = "",
    min = 30;
  const take = (r: RegExp) => {
    let m = r.exec(fold(title));
    if (m) {
      title = (
        title.slice(0, m.index) +
        " " +
        title.slice(m.index + m[0].length)
      ).trim();
    }
    return m;
  };
  const fixed = !!take(/(?:^|\s)!(?:fijo|fija)?(?=\s|$)/);
  const priority = !!take(/(?:^|\s)#prioridad\b/);
  const dur = take(/\b(\d{1,3})\s*(?:minutos?|min|mins)\b/);
  if (dur) min = Number(dur[1]);
  const hour =
    take(/\b(?:a\s+las?\s+)?(\d{1,2})(?::(\d{2}))?\s*([ap])\.?\s*m\b\.?/i) ??
    take(/\b(?:a\s+las?\s+)?(\d{1,2}):(\d{2})(?!\d)/) ??
    take(/\ba\s+las?\s+(\d{1,2})\b/);
  if (hour) {
    let h = Number(hour[1]),
      m = Number(hour[2] || 0);
    if (h > 23 || m > 59 || (hour[3] && (h < 1 || h > 12)))
      throw Error("Revisa la hora");
    if (hour[3]) h = (h % 12) + (hour[3] === "p" ? 12 : 0);
    else if (take(/\b(?:de|por) la (?:tarde|noche)\b/) && h < 12) h += 12;
    else if (take(/\b(?:de|por) la manana\b/) && h === 12) h = 0;
    time = clock(h * 60 + m);
  }
  const rel = take(
    /\b(pasado\s+manana|manana|hoy|(?:el )?(?:proximo )?(?:lunes|martes|miercoles|jueves|viernes|sabado|domingo))\b/,
  );
  if (rel) {
    const w = rel[1].split(" ").at(-1)!;
    day = add(
      now,
      rel[1].startsWith("pasado")
        ? 2
        : w === "manana"
          ? 1
          : w === "hoy"
            ? 0
            : (days.indexOf(w) - wd(now) + 7) % 7 || 7,
    );
  } else {
    const dt = take(/\b(?:el )?(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\b/);
    if (dt) {
      let y = dt[3] || base.slice(0, 4),
        md = "-" + pad(+dt[2]) + "-" + pad(+dt[1]);
      day = y + md;
      if (!dt[3] && day < base) day = +y + 1 + md;
      if (iso(date(day)) !== day) throw Error("Revisa la fecha");
    }
  }
  title = title.replace(/\s+/g, " ").replace(/^,|,$/g, "").trim();
  if (!title || min < 1)
    throw Error("Escribe la actividad y una duración válida");
  return {
    id: uid(),
    title: cap(title),
    day,
    time,
    min,
    implicit: !dur,
    done: false,
    fixed:
      fixed ||
      /^(cita|clase|trabajo|parcial|examen|reunion|entrevista|vuelo|consulta)\b/.test(
        fold(title),
      ),
    goal: -1,
    priority,
  };
}
export function collision(t: Task, others: Task[]) {
  const a = minOf(t.time);
  return (
    !!t.time &&
    others.some(
      (x) =>
        x.day === t.day &&
        x.time &&
        x.id !== t.id &&
        a < minOf(x.time) + x.min &&
        minOf(x.time) < a + t.min,
    )
  );
}
// Keep the original hour if possible. Never cross an explicit deadline.
export function lighten(tasks: Task[], base: string, level: number) {
  const pending = tasks
    .filter(
      (t) =>
        t.day === base && !t.fixed && !t.done && (!t.until || t.until > base),
    )
    .sort(
      (a, b) =>
        Number(!!b.priority) - Number(!!a.priority) ||
        (a.effort || 2) - (b.effort || 2) ||
        byTime(a, b),
    );
  const targets = level <= 20 ? pending : level <= 40 ? pending.slice(1) : [];
  let moved: Task[] = [],
    skipped = 0;
  for (const t of targets) {
    let chosen: Task | undefined;
    const offsets = [1, 2]
      .filter((n) => !t.until || add(base, n) <= t.until)
      .sort((a, b) => load(a) - load(b));
    function load(n: number) {
      return tasks
        .filter((x) => x.day === add(base, n))
        .reduce((s, x) => s + x.min, 0);
    }
    for (const delta of [
      0,
      ...seq(56).flatMap((i) => [(i + 1) * 15, -(i + 1) * 15]),
    ]) {
      for (const n of offsets) {
        const start = minOf(t.time) + delta;
        if (
          t.time &&
          ((delta !== 0 && (start < 480 || start + t.min > 1320)) ||
            start + t.min > 1440)
        )
          continue;
        const candidate = {
          ...t,
          day: add(base, n),
          time: t.time ? clock(start) : "",
        };
        if (!collision(candidate, tasks)) {
          chosen = candidate;
          break;
        }
      }
      if (chosen) break;
    }
    if (chosen) {
      moved.push({ ...t });
      Object.assign(t, chosen);
    } else skipped++;
  }
  return { moved, skipped };
}
export const due = (s: State, day: string) =>
  s.habits.filter(
    (h) =>
      (day >= START || beforeStart(iso())) &&
      h.days.includes(wd(day)) &&
      h.start <= day &&
      (!h.end || day < h.end) &&
      !(s.settings.exam && [3, 4].includes(h.goal) && day >= iso()),
  );
export const done = (s: State, day: string, h: Habit) =>
  s.days[day]?.checks?.includes(h.id) ?? false;
export const cash = (x: number) =>
  "US$ " + x.toLocaleString("es-VE", { maximumFractionDigits: 2 });
export const money = (s: State, month: string) =>
  s.items
    .filter(
      (i) =>
        i.kind === "money" &&
        i.day.startsWith(month) &&
        ["Cobrado", "Mensualidad", "Renovación"].includes(i.status),
    )
    .reduce((a, i) => a + i.value, 0);
// Only explicit session records measure work. A calendar duration is just a reservation.
export const mins = (s: State, day: string, goal = -1) =>
  s.items
    .filter(
      (i) =>
        i.kind === "session" &&
        i.day >= START &&
        i.day === day &&
        (goal === -1 ? [1, 2, 3].includes(i.goal) : i.goal === goal),
    )
    .reduce((a, t) => a + t.value, 0);
export const hours = (minutes: number) => +(minutes / 60).toFixed(2);
export const duration = (m: number) =>
  Math.floor(m / 60) + " h" + (m % 60 ? " " + Math.round(m % 60) + " min" : "");
export function planned(s: State, d: string) {
  return s.tasks.filter((t) => t.day === d).reduce((n, t) => n + t.min, 0);
}
export function academicStats(items: Item[]) {
  const withGrades = items.filter(
    (x) =>
      x.kind === "course" &&
      x.final != null &&
      x.value > 0 &&
      ["Aprobada", "Reprobada"].includes(x.status),
  );
  const credits = withGrades.reduce((v, x) => v + x.value, 0);
  const passed = withGrades
    .filter((x) => x.status === "Aprobada")
    .reduce((v, x) => v + x.value, 0);
  const avg = credits
    ? withGrades.reduce((v, x) => v + x.value * x.final!, 0) / credits
    : null;
  return { avg, gpa: avg == null ? null : avg / 5, credits, passed };
}
export function forecast(state: State, day: string, level: number | null) {
  if (
    level == null ||
    level > 40 ||
    !state.settings.auto ||
    morningEnergy(state.days[day]) != null
  )
    return [];
  const trial = state.tasks.map((t) => ({ ...t }));
  const ids = new Set(lighten(trial, day, level).moved.map((t) => t.id));
  return trial.filter((t) => ids.has(t.id));
}
export function incomeGoal(state: State, year = "2027") {
  const totals = seq(12).map((i) => money(state, year + "-" + pad(i + 1)));
  return totals.some((n, i) => n >= 1000 && totals[i - 1] >= 1000)
    ? 2
    : totals.some((n) => n >= 1000)
      ? 1
      : 0;
}
export function capacity(state: State, now: string, level: number) {
  const band = (x: number) =>
    x <= 20 ? 0 : x <= 40 ? 1 : x <= 60 ? 2 : x <= 80 ? 3 : 4;
  const days = seq(90)
    .map((i) => add(now, -i - 1))
    .filter((d) => {
      const a = morningEnergy(state.days[d]);
      return a != null && band(a) === band(level) && mins(state, d) > 0;
    });
  const sorted = days.map((d) => mins(state, d)).sort((a, b) => a - b);
  const mid = Math.floor(days.length / 2);
  return {
    count: days.length,
    median:
      days.length < 3
        ? null
        : Math.round(
            (sorted[mid] + sorted[Math.floor((days.length - 1) / 2)]) / 2,
          ),
  };
}

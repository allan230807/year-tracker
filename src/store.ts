import { validBook } from "./books.ts";
import { produce } from "immer";
import { useSyncExternalStore, type ReactNode } from "react";
import {
  START,
  beforeStart,
  iso,
  type State,
  type Task,
  type Day,
  lighten,
  morningEnergy,
  fmt,
  planned,
} from "./core.ts";
import { seed } from "./seed.ts";

type Popup = { title: string; node: ReactNode };
export let locked = false,
  cloud = false;
export let s: State = seed(),
  today = iso(),
  page = "Hoy",
  focus = today,
  star = 0,
  branch = -1,
  tab = "",
  message = "",
  modal: Popup | null = null,
  problem = "",
  saving = false,
  ready = false,
  undo: undefined | (() => void);
// Preview edits never become pending writes, even after an undo or a reconnect.
export const preview = today < START;
export const firstDay = preview ? today : START;
let tick = 0,
  version = 0,
  dirty = false,
  timer = 0;
const subscriptions = new Set<() => void>();
const subscribe = (cb: () => void) => {
  subscriptions.add(cb);
  return () => {
    subscriptions.delete(cb);
  };
};
export const useTick = () => useSyncExternalStore(subscribe, () => tick);
export function refresh() {
  tick++;
  subscriptions.forEach((f) => f());
}
export function go(p: string, i = 0, b = -1, t = "") {
  modal = null;
  page = p;
  star = i;
  branch = b;
  tab = t;
  focus = today;
  window.scrollTo(0, 0);
  refresh();
}
export function jump(d: string) {
  go("Semana");
  focus = d;
  refresh();
}
export function setFocus(d: string) {
  focus = d;
  refresh();
}
export function pop(title: string, node: ReactNode) {
  if (!undo) message = "";
  modal = { title, node };
  refresh();
}
export function close() {
  modal = null;
  refresh();
}
export function say(text = "", action?: () => void) {
  message = text;
  undo = action;
  clearTimeout(timer);
  if (text) timer = window.setTimeout(() => say(), action ? 12000 : 4200);
  refresh();
}
export function day(d = today) {
  return d < firstDay ? {} : s.days[d] || {};
}
type DailyFields = Partial<Omit<Day, "energyAM">>;
export function setDay(values: DailyFields, key = today, msg = "") {
  if (key < firstDay) return say("El seguimiento empieza el 1 de enero");
  const { energy: level, ...fields } = values;
  const previous = morningEnergy(day(key));
  const first = level != null && previous == null && key === today;
  if (level != null && (!Number.isFinite(level) || level < 0 || level > 100))
    return say("Indica un valor entre 0 y 100");
  let moved: Task[] = [],
    skipped = 0;
  const adjust = first && s.settings.auto && level <= 40;
  change(
    (d) => {
      const rec = (d.days[key] ??= {});
      Object.assign(rec, fields);
      if (
        fields.checks &&
        rec.readingCheck &&
        !fields.checks.includes(rec.readingCheck)
      )
        delete rec.readingCheck;
      if (level != null && level !== previous) {
        // Retain legacy records untouched until their owner explicitly corrects them.
        if (rec.energyAM != null) rec.energyAM = level;
        else rec.energy = level;
      }
      if (adjust) {
        const prev = planned(s, key);
        ({ moved, skipped } = lighten(d.tasks, key, level));
        if (moved.length) rec.initialPlan ??= prev;
      }
    },
    adjust
      ? () =>
          moved.length
            ? (moved.length === 1
                ? "1 tarea reprogramada"
                : moved.length + " tareas reprogramadas") +
              " · " +
              [
                ...new Set(
                  moved.map((a) =>
                    fmt(s.tasks.find((t) => t.id === a.id)!.day),
                  ),
                ),
              ].join(" y ") +
              (skipped ? " · " + skipped + " sin hueco" : "")
            : skipped
              ? "Sin huecos disponibles"
              : "Plan ligero · Sin tareas para mover"
      : msg,
  );
}
export function updateTask(t: Task, msg = "") {
  change((d) => {
    const i = d.tasks.findIndex((x) => x.id === t.id);
    if (i >= 0) d.tasks[i] = t;
    else d.tasks.push(t);
  }, msg);
}
export function energy(level: number) {
  if (morningEnergy(day()) != null) return;
  setDay({ energy: level }, today, "Energía registrada");
}
export function change(
  fn: (draft: State) => unknown,
  msg: string | (() => string) = "",
) {
  if (preview !== beforeStart(iso())) return location.reload();
  const before = s;
  const updated = produce(s, (d) => {
    fn(d);
  });
  if (updated === before) return;
  if (
    updated.tasks !== before.tasks &&
    updated.tasks.some((t) => t.day < firstDay && !before.tasks.includes(t))
  ) {
    say("El seguimiento empieza el 1 de enero");
    return;
  }
  if (
    cloud &&
    new Blob([JSON.stringify(updated)]).size > 4 * 1024 * 1024 - 100
  ) {
    say("Se superan los 4 MiB. Usa un enlace o reduce los adjuntos.");
    return;
  }
  s = updated;
  dirty = !preview;
  if (msg)
    say(typeof msg === "function" ? msg() : msg, () => {
      s = before;
      dirty = !preview;
      say("Cambio deshecho");
      void flush();
    });
  else say();
  void flush();
}
export const api = async (path: string, options: RequestInit = {}) => {
  const r = await fetch("/api/" + path, {
    ...options,
    headers: {
      "x-norte": "1",
      "Content-Type": "application/json",
      ...(ready && path === "state" && !options.method
        ? { "x-norte-version": String(version) }
        : {}),
    },
  });
  if (r.status === 401) {
    locked = true;
    refresh();
  }
  if (!r.ok) throw Error(String(r.status));
  return r.json();
};
export function valid(v: any): v is State {
  const string = (x: unknown) => typeof x === "string";
  const text = (x: any): x is string => string(x) && x.length > 0;
  const record = (x: any) => x && typeof x === "object" && !Array.isArray(x);
  const daily = (x: any) =>
    text(x) &&
    /^\d{4}-\d\d-\d\d$/.test(x) &&
    iso(new Date(x + "T12:00:00")) === x;
  const good = (x: any) =>
    record(x) && text(x.id) && text(x.title) && Number.isInteger(x.goal);
  const list = (xs: any, ok: (x: any) => boolean) =>
    Array.isArray(xs) &&
    xs.every(ok) &&
    new Set(xs.map((x) => x.id)).size === xs.length;
  return (
    record(v) &&
    (v.books === undefined || list(v.books, validBook)) &&
    list(
      v.tasks,
      (t) =>
        good(t) && daily(t.day) && string(t.time) && Number.isFinite(t.min),
    ) &&
    list(
      v.items,
      (i) =>
        good(i) &&
        (daily(i.day) ||
          (i.kind === "exam" && i.status === "Sin fecha" && !i.day)) &&
        string(i.body) &&
        text(i.kind) &&
        string(i.url) &&
        string(i.status) &&
        Number.isFinite(i.value) &&
        Number.isFinite(i.n) &&
        (!i.attachment ||
          (string(i.attachment) && i.attachment.startsWith("data:"))),
    ) &&
    list(
      v.habits,
      (h) =>
        good(h) &&
        daily(h.start) &&
        Array.isArray(h.days) &&
        Number.isFinite(h.min),
    ) &&
    text(v.settings?.name) &&
    [0, 6].includes(v.settings.week) &&
    v.settings.glass > 0 &&
    v.settings.water > 0 &&
    record(v.steps) &&
    Object.values(v.steps).every((a: any) => record(a) && text(a.title)) &&
    (v.weeklyGoals == null ||
      (record(v.weeklyGoals) &&
        Object.entries(v.weeklyGoals).every(
          ([k, g]) => daily(k) && text(g),
        ))) &&
    (v.completedWeeks == null ||
      (record(v.completedWeeks) &&
        Object.entries(v.completedWeeks).every(
          ([k, value]) =>
            daily(k) && value === true && text(v.weeklyGoals?.[k]),
        ))) &&
    record(v.days) &&
    Object.entries(v.days).every(
      ([d, a]: [string, any]) =>
        daily(d) &&
        record(a) &&
        (a.readingCheck === undefined ||
          (text(a.readingCheck) &&
            Array.isArray(a.checks) &&
            a.checks.includes(a.readingCheck))) &&
        (a.zeroHours === undefined || typeof a.zeroHours === "boolean") &&
        (!a.checks || Array.isArray(a.checks)),
    )
  );
}
export async function flush() {
  if (preview || saving || !dirty) return;
  saving = true;
  refresh();
  try {
    while (dirty) {
      dirty = false;
      const v = await api("state", {
        method: "PUT",
        body: JSON.stringify({ state: s, version }),
      });
      version = v.version;
      problem = "";
    }
  } catch (e) {
    dirty = true;
    problem = String(e).includes("409")
      ? "Otra pestaña guardó cambios. Exporta tu copia y recarga."
      : String(e).includes("413")
        ? "Almacenamiento lleno. Exporta una copia y reduce los adjuntos."
        : "No se pudo guardar. Revisa la conexión.";
  } finally {
    saving = false;
    refresh();
  }
}
export async function load() {
  try {
    const r = await api("state");
    cloud = !!r.cloud;
    if (saving || dirty || modal) return;
    if (!ready || r.version > version) {
      if (!r.state && r.version === 0) {
        dirty = !preview;
        void flush();
      } else if (valid(r.state)) {
        s = r.state;
        if (preview) {
          // Discard old trial readings only in this in-memory sandbox.
          s = { ...s, days: {}, tasks: s.tasks.filter((t) => t.day >= START) };
        }
        if (s.timer && s.timer.day < START) s = { ...s, timer: undefined };
        version = r.version;
      } else throw Error();
      ready = true;
      problem = "";
      say();
    }
  } catch {
    if (!ready) {
      problem = "No se pudo abrir la base de datos";
      refresh();
    }
  }
}
export async function unlock(key: string) {
  const r = await fetch("/api/login", {
    method: "POST",
    headers: { "x-norte": "1", "x-norte-key": key.trim() },
  });
  if (!r.ok) return false;
  locked = false;
  cloud = true;
  problem = "";
  if (dirty) await flush();
  else await load();
  refresh();
  return true;
}
export async function logout() {
  if (saving || dirty) {
    say("Espera a que se guarden todos los cambios");
    return;
  }
  await api("logout", { method: "POST" });
  location.reload();
}
export function download() {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(s, null, 2)], { type: "application/json" }),
  );
  a.download = "Norte-" + today + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
window.addEventListener("beforeunload", (e) => {
  if (dirty || saving) e.preventDefault();
});
function checkDate() {
  const now = iso();
  if (preview !== beforeStart(now)) {
    location.reload();
    return;
  }
  if (today !== now) {
    if (focus === today) focus = now;
    today = now;
    refresh();
  }
}
if (preview) {
  const until = new Date(START + "T00:00:00").getTime() - Date.now();
  if (until > 0 && until < 2 ** 31) window.setTimeout(checkDate, until + 50);
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) checkDate();
});
window.addEventListener("focus", () => {
  checkDate();
  if (ready && !modal) void load();
});
setInterval(() => {
  checkDate();
  refresh();
}, 60000);

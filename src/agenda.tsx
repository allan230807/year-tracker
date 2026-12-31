import { openItem } from "./records";
import { type Item } from "./core";
import { useSwipe } from "./swipe";
import { calendarFor, monthDays, shiftMonth } from "./calendar";
import { Tabs } from "./ui";
import {
  GraduationCap,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
} from "lucide-react";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUp,
  ArrowUpRight,
  Plus,
  LockKeyhole,
  CalendarPlus,
  Check,
  Star,
} from "lucide-react";
import {
  today,
  focus,
  setFocus,
  s,
  day,
  change,
  say,
  pop,
  close,
  jump,
  updateTask,
} from "./store";
import {
  type Task,
  uid,
  parse,
  fmt,
  cap,
  names,
  collision,
  add,
  wd,
  date,
  seq,
  byTime,
  due,
} from "./core";
import { Card, Delete, Field, GoalSelect, Heading, Tick, dayLabel } from "./ui";
export const tasks = (d: string) =>
  calendarFor(s)
    .activities.filter((t) => t.day === d)
    .sort(byTime);
export function editTask(t: Partial<Task> = {}) {
  const v: Task = {
    id: uid(),
    title: "",
    time: "",
    day: today,
    goal: -1,
    branch: -1,
    done: false,
    fixed: false,
    min: 30,
    implicit: true,
    effort: 2,
    ...t,
  };
  pop(
    t.id ? "Editar actividad" : "Agendar actividad",
    <TaskEditor source={v} />,
  );
}
export function TaskEditor({ source }: { source: Task }) {
  const [t, set] = useState(source);
  const patch = (v: Partial<Task>) => set({ ...t, ...v });
  const orig = s.tasks.find((x) => x.id === source.id);
  const linked = s.items.find((x) => x.id === t.note);
  const [weeks, W] = useState(1);
  const repeats = seq(weeks).map((i) => ({
    ...t,
    day: t.day ? add(t.day, i * 7) : t.day,
  }));
  const conflict = repeats.some((v) => collision(v, s.tasks));
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!t.title.trim()) return;
        if (weeks > 1)
          change((d) => {
            for (const r of repeats)
              d.tasks.push({
                ...r,
                until: undefined,
                id: uid(),
                title: t.title.trim(),
              });
          }, weeks + " semanas agendadas");
        else
          updateTask(
            { ...t, title: t.title.trim() },
            "Agenda actualizada · " + dayLabel(t.day),
          );
        close();
      }}
    >
      <Field label="Actividad">
        <input
          required
          autoFocus
          value={t.title}
          onChange={(e) => patch({ title: e.target.value })}
        />
      </Field>
      <div className="two">
        <Field label="Fecha">
          <input
            type="date"
            required
            value={t.day}
            onChange={(e) => patch({ day: e.target.value })}
          />
        </Field>
        <Field label="Hora opcional">
          <input
            type="time"
            value={t.time}
            onChange={(e) => patch({ time: e.target.value })}
          />
        </Field>
      </div>
      <div className="row">
        {[0, 1, 2].map((i) => (
          <button
            key={i}
            type="button"
            className="pill"
            onClick={() => patch({ day: add(today, i) })}
          >
            {dayLabel(add(today, i))}
          </button>
        ))}
      </div>
      {conflict && (
        <small className="warn">
          Coincide con otra actividad. Puedes ajustar la hora antes de guardar.
        </small>
      )}
      <div className="two">
        <Field label={"Duración prevista en minutos"}>
          <input
            type="number"
            required
            min={1}
            max={1440}
            value={t.min || ""}
            onChange={(e) => patch({ min: +e.target.value, implicit: false })}
          />
        </Field>
        <Field label="Exigencia">
          <select
            value={t.effort || 2}
            onChange={(e) => patch({ effort: +e.target.value })}
          >
            <option value="1">Ligera</option>
            <option value="2">Media</option>
            <option value="3">Alta</option>
          </select>
        </Field>
      </div>
      <GoalSelect
        extra
        value={t.goal}
        b={t.branch}
        on={(goal, branch) => patch({ goal, branch })}
      />
      {!orig && !t.done && (
        <Field label="Repetición semanal">
          <select value={weeks} onChange={(e) => W(+e.target.value)}>
            {seq(52).map((i) => (
              <option key={i} value={i + 1}>
                {i
                  ? i +
                    1 +
                    " semanas · hasta " +
                    (t.day ? fmt(add(t.day, i * 7)) : "—")
                  : "Solo esta vez"}
              </option>
            ))}
          </select>
        </Field>
      )}
      {weeks === 1 ? (
        <Field label="Fecha límite para moverla">
          <input
            type="date"
            min={t.day}
            value={t.until || ""}
            onChange={(e) => patch({ until: e.target.value })}
          />
        </Field>
      ) : (
        <small>
          Cada semana se guarda como actividad independiente. Activa la fecha
          fija para proteger clases.
        </small>
      )}
      {(["priority", "fixed", "done"] as const).map((key, i) => (
        <label className="row" key={key}>
          <input
            type="checkbox"
            disabled={key === "done" && weeks > 1}
            checked={!!t[key]}
            onChange={(e) => patch({ [key]: e.target.checked })}
          />
          {
            [
              "Prioridad",
              "Hora o fecha fija · proteger al bajar energía",
              "Completada",
            ][i]
          }
        </label>
      ))}
      {linked && (
        <blockquote>
          <b>{linked.title}</b>
          <p>{linked.body}</p>
        </blockquote>
      )}
      <div className="row spread">
        {orig && (
          <Delete
            run={() =>
              change((d) => {
                d.tasks = d.tasks.filter((x) => x.id !== t.id);
              }, "Actividad eliminada")
            }
          />
        )}
        <button className="solid">Guardar actividad</button>
      </div>
    </form>
  );
}
export function Capture({ base = today }: { base?: string }) {
  const [text, set] = useState(""),
    [receipt, show] = useState<Task | null>(null);
  useEffect(() => {
    if (receipt) {
      const timer = setTimeout(() => show(null), 4200);
      return () => clearTimeout(timer);
    }
  }, [receipt]);
  let preview: Task | undefined,
    err = "";
  try {
    if (text.trim()) preview = parse(text, base, today);
  } catch (e) {
    err = (e as Error).message;
  }
  return (
    <div className="captureWrap">
      <form
        className="glass capture"
        onSubmit={(e) => {
          e.preventDefault();
          if (preview) {
            updateTask(
              preview,
              "Añadida · " +
                dayLabel(preview.day) +
                (preview.time ? " · " + preview.time : ""),
            );
            show(preview);
            set("");
          }
        }}
      >
        <button
          aria-label="Actividad con detalles"
          type="button"
          onClick={() => editTask(preview || { day: base })}
        >
          <CalendarPlus />
        </button>
        <input
          id="capture"
          value={text}
          onChange={(e) => {
            show(null);
            set(e.target.value);
          }}
          placeholder="Añadir a la agenda"
          aria-label="Agregar a la agenda"
          autoComplete="off"
        />
        {!text && <kbd>⌘ K</kbd>}
        <button className="send" aria-label="Agregar tarea" disabled={!preview}>
          <ArrowUp />
        </button>
      </form>
      {text && (
        <div className="hint">
          {preview ? (
            <>
              <span>
                {preview.title} · {dayLabel(preview.day)}{" "}
                {preview.time || "sin hora"}
                {!preview.implicit && " · " + preview.min + " min"}{" "}
                {preview.fixed ? "· Fija" : ""}
                {collision(preview, s.tasks)
                  ? " · Coincide con otra actividad"
                  : ""}
              </span>
              <button onClick={() => editTask(preview)}>Detalles ↗</button>
            </>
          ) : (
            err
          )}
        </div>
      )}
      {!text && receipt && s.tasks.some((t) => t.id === receipt.id) && (
        <button
          className="receipt"
          onClick={() => jump(s.tasks.find((t) => t.id === receipt.id)!.day)}
        >
          <Check size={14} />
          {receipt.title} · Abrir agenda <ArrowUpRight size={14} />
        </button>
      )}
    </div>
  );
}
export function TaskLine({
  t,
  compact = false,
  readOnly = false,
}: {
  t: Task;
  compact?: boolean;
  readOnly?: boolean;
}) {
  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, filter: "blur(5px)", scale: 0.95 }}
      className={
        "task " + (compact ? "compact " : "") + (t.done ? "completed" : "")
      }
    >
      {!readOnly && (
        <Tick
          checked={t.done}
          label={"Completar " + t.title}
          click={() =>
            updateTask(
              { ...t, done: !t.done },
              t.done ? "Tarea abierta" : "Tarea completada",
            )
          }
        />
      )}
      <button className="taskbody" onClick={() => editTask(t)}>
        <time>
          {t.done ? "✓ " : ""}
          {t.time || (t.fixed ? "Fija" : "Libre")}
        </time>
        <span>
          {t.title} {t.fixed && <LockKeyhole size={12} />}{" "}
          {t.priority && <Star size={12} fill="currentColor" />}
          <small>
            {[
              names[t.goal],
              !t.implicit && "Reserva · " + t.min + " min",
              collision(t, s.tasks) ? "Cruce horario" : "",
            ]
              .filter(Boolean)
              .join(" · ")}
          </small>
        </span>
      </button>
    </motion.div>
  );
}
export function Agenda({
  moves = [],
  d = today,
}: {
  moves?: Task[];
  d?: string;
}) {
  const calendar = calendarFor(s);
  const exams = calendar.events.get(d) ?? [];
  const next = calendar.exams.find(
    (x) => x.day > d && !["Sin fecha", "Calificada"].includes(x.status),
  );
  const [past, set] = useState(false);
  const list = tasks(d);
  const open = list.filter((t) => !t.done && !moves.some((x) => x.id === t.id)),
    done = list.filter((t) => t.done);
  const overdue = calendar.activities.filter((t) => !t.done && t.day < today);
  const [showLate, late] = useState(false);
  return (
    <Card cls="dashCard">
      <Heading title="Mi agenda">
        <button className="light" onClick={() => jump(d)}>
          Calendario <ArrowUpRight size={15} />
        </button>
      </Heading>
      <div className="inside">
        {exams.map((x) => (
          <ExamLine x={x} key={x.id} />
        ))}
        <AnimatePresence initial={false}>
          {open.map((t) => (
            <TaskLine key={t.id} t={t} />
          ))}
        </AnimatePresence>
        <AnimatePresence initial={false}>
          {moves.map((t) => (
            <motion.div
              layout
              key={t.id}
              className="relocated"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 18 }}
            >
              <span>{t.title}</span>
              <b>
                ↗ {dayLabel(t.day)} {t.time}
              </b>
            </motion.div>
          ))}
        </AnimatePresence>
        {!open.length && !moves.length && !exams.length && (
          <div className="emptyAgenda">
            <div className="calendarTile">
              <span>{fmt(d, { month: "short" })}</span>
              <b>{+d.slice(-2)}</b>
            </div>
            <b>{list.length ? "Todo listo" : "Sin actividades"}</b>
            <button className="pill" onClick={() => editTask({ day: d })}>
              <Plus size={16} /> Agendar actividad
            </button>
          </div>
        )}
        {!!done.length && (
          <button className="light full" onClick={() => set(!past)}>
            {past ? "Ocultar" : "Ver"} completadas · {done.length}
          </button>
        )}
        {past && done.map((t) => <TaskLine key={t.id} t={t} />)}
        {next && d === today && (
          <button className="nextExam" onClick={() => jump(next.day)}>
            <GraduationCap size={18} />
            <span>
              <small>
                Próxima evaluación · {fmt(next.day)}
                {next.status === "Fecha tentativa" ? " · Tentativa" : ""}
              </small>
              {next.title}
            </span>
          </button>
        )}
        {d === today && !!overdue.length && (
          <button className="light full" onClick={() => late(!showLate)}>
            Pendientes anteriores · {overdue.length}
          </button>
        )}
        {d === today &&
          showLate &&
          overdue.map((t) => <TaskLine key={t.id} t={t} />)}
      </div>
    </Card>
  );
}
function move(id: string, d: string) {
  const t = s.tasks.find((x) => x.id === id);
  if (!t || t.fixed || t.day === d) return;
  if (t.until && d > t.until)
    return say("La tarea tiene una fecha límite anterior");
  const next = { ...t, day: d };
  if (collision(next, s.tasks)) {
    editTask(next);
    return;
  }
  updateTask(next, "Movida al " + fmt(d));
}
function ExamLine({ x }: { x: Item }) {
  return (
    <button className="examLine" onClick={() => openItem("exam", x)}>
      <GraduationCap size={18} />
      <span>
        {x.title}
        <small>
          {x.status}{" "}
          {x.value > 0 ? " · " + Number(x.value.toFixed(2)) + " %" : ""}
        </small>
      </span>
    </button>
  );
}
export function Week() {
  const [view, V] = useState("Mes");
  const monthly = view === "Mes",
    start = add(focus, -((wd(focus) + 7 - s.settings.week) % 7));
  const dates = seq(7).map((i) => add(start, i));
  const days = monthDays(focus, s.settings.week);
  const { events, exams, pending, activities } = calendarFor(s);
  const listed = exams.filter(
    (x) => x.day && !["Sin fecha", "Calificada"].includes(x.status),
  );
  const scheduled = activities
    .filter((t) =>
      monthly ? t.day.startsWith(focus.slice(0, 7)) : dates.includes(t.day),
    )
    .sort((a, b) => a.day.localeCompare(b.day) || byTime(a, b));
  const select = (d: string) => setFocus(d);
  const shift = (n: number) =>
    select(monthly ? shiftMonth(focus, n) : add(focus, 7 * n));
  const swipe = useSwipe(shift);
  const label = monthly
    ? cap(fmt(focus, { month: "long", year: "numeric" }))
    : fmt(start, { day: "numeric", month: "short" }) +
      " – " +
      fmt(dates[6], { day: "numeric", month: "short", year: "numeric" });
  const dots = (d: string) => {
    const tests = events.get(d) ?? [],
      items = activities.filter((x) => x.day === d);
    return (
      <span className="eventDots">
        {tests.length > 0 && (
          <i
            className={
              tests.some((x) => x.status !== "Fecha tentativa")
                ? "testDot"
                : "maybeDot"
            }
          />
        )}
        {items.slice(0, 2).map((t) => (
          <i key={t.id} className={t.done ? "doneDot" : ""} />
        ))}
      </span>
    );
  };
  return (
    <div className="stack planner">
      <div className="row spread">
        <Tabs options={["Mes", "Semana"]} selected={view} on={V} />
        <button className="pill" onClick={() => select(today)}>
          Hoy
        </button>
      </div>
      <div className="glass monthCard" {...swipe}>
        <div className="row spread monthHead">
          <button
            className="round"
            aria-label={monthly ? "Mes anterior" : "Semana anterior"}
            onClick={() => shift(-1)}
          >
            <ChevronLeft />
          </button>
          <label className="monthTitle">
            <CalendarDays size={17} />
            {label}
            <input
              type="date"
              value={focus}
              aria-label="Ir a fecha"
              onChange={(e) => e.target.value && select(e.target.value)}
            />
          </label>
          <button
            className="round"
            aria-label={monthly ? "Mes siguiente" : "Semana siguiente"}
            onClick={() => shift(1)}
          >
            <ChevronRight />
          </button>
        </div>
        {monthly ? (
          <div key={label} className="monthGrid">
            {days.slice(0, 7).map((d) => (
              <small key={d}>{fmt(d, { weekday: "short" })}</small>
            ))}
            {days.map((d) => {
              const tests = events.get(d) ?? [],
                items = activities.filter((t) => t.day === d).sort(byTime);
              const titles = [
                ...tests.map((x) => x.title + " · " + x.status),
                ...items.map((t) => (t.time ? t.time + " " : "") + t.title),
              ];
              return (
                <button
                  key={d}
                  aria-pressed={focus === d}
                  aria-label={[fmt(d), ...titles].join(", ")}
                  className={
                    "monthCell" +
                    (focus === d ? " chosen" : "") +
                    (today === d ? " current" : "") +
                    (d.slice(0, 7) !== focus.slice(0, 7) ? " other" : "")
                  }
                  onClick={() => select(d)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    move(e.dataTransfer.getData("text/plain"), d);
                  }}
                >
                  <b>{date(d).getDate()}</b>
                  {dots(d)}
                  <span className="cellPreview">
                    {titles.slice(0, 2).map((v, i) => (
                      <span
                        className={i < tests.length ? "testTitle" : ""}
                        key={i}
                      >
                        {v}
                      </span>
                    ))}
                    {titles.length > 2 && <small>+{titles.length - 2}</small>}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="week" key={start}>
            {dates.map((d) => (
              <div
                className={"glass column " + (d === focus ? "selected" : "")}
                key={d}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  move(e.dataTransfer.getData("text/plain"), d);
                }}
              >
                <button className="wdate" onClick={() => setFocus(d)}>
                  <small>{fmt(d, { weekday: "short" })}</small>
                  <b className={d === today ? "orb" : ""}>
                    {date(d).getDate()}
                  </b>
                  {dots(d)}
                </button>
                <div className="jobs">
                  {events.get(d)?.map((x) => (
                    <ExamLine key={x.id} x={x} />
                  ))}
                  {tasks(d).map((t) => (
                    <div
                      key={t.id}
                      draggable={!t.fixed}
                      onDragStart={(e) =>
                        e.dataTransfer.setData("text/plain", t.id)
                      }
                    >
                      <TaskLine compact t={t} />
                    </div>
                  ))}
                  <button
                    className="round"
                    aria-label={"Añadir " + fmt(d)}
                    onClick={() => editTask({ day: d })}
                  >
                    <Plus />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="calendarKey">
          <span>
            <i />
            Actividad
          </span>
          <span>
            <i className="testDot" />
            Evaluación
          </span>
          <span>
            <i className="maybeDot" />
            Tentativa
          </span>
        </div>
      </div>
      <Card cls="planDay">
        <Heading title={cap(fmt(focus))}>
          <button className="pill" onClick={() => editTask({ day: focus })}>
            <Plus size={16} /> Actividad
          </button>
        </Heading>
        <Capture base={focus} />
        {events.get(focus)?.map((x) => (
          <ExamLine x={x} key={x.id} />
        ))}
        <p>
          {tasks(focus).length} actividades · {due(s, focus).length} hábitos ·{" "}
          {day(focus).energy ?? day(focus).energyAM ?? "—"} % de energía
        </p>
        <div className={monthly ? "" : "mobileOnly"}>
          {tasks(focus).map((t) => (
            <TaskLine t={t} key={t.id} />
          ))}
        </div>
        <div className="row wrap">
          {due(s, focus).map((h) => (
            <small key={h.id} className="badge">
              {day(focus).checks?.includes(h.id) ? "✓ " : ""}
              {h.title}
            </small>
          ))}
        </div>
      </Card>
      {scheduled.length > 0 && (
        <details className="glass scheduleSummary">
          <summary>
            Actividades {monthly ? "del mes" : "de la semana"} ·{" "}
            {scheduled.length}
          </summary>
          {scheduled.map((t) => (
            <div className="row" key={t.id}>
              <button
                className="jumpExam"
                onClick={() => {
                  select(t.day);
                  window.scrollTo(0, 0);
                }}
              >
                {fmt(t.day, { day: "numeric", month: "short" })}
              </button>
              <TaskLine t={t} />
            </div>
          ))}
        </details>
      )}
      <Card cls="examList">
        <Heading title="Evaluaciones">
          <button
            className="pill"
            onClick={() => openItem("exam", { day: focus })}
          >
            <Plus size={15} /> Añadir
          </button>
        </Heading>
        {listed.map((x) => (
          <div key={x.id} className="row">
            <button
              className="jumpExam"
              aria-label={"Ir al " + fmt(x.day)}
              onClick={() => {
                select(x.day);
                window.scrollTo({
                  top: 0,
                  behavior: s.settings.reduce ? "instant" : "smooth",
                });
              }}
            >
              {fmt(x.day, { day: "numeric", month: "short" })}
            </button>
            <ExamLine x={x} />
          </div>
        ))}
        {!!pending.length && <h3>Sin fecha · {pending.length}</h3>}
        {pending.map((x) => (
          <ExamLine x={x} key={x.id} />
        ))}
        {!listed.length && !pending.length && (
          <small>Sin evaluaciones pendientes.</small>
        )}
      </Card>
    </div>
  );
}

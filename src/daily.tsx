import { readingHabit } from "./books";
import { motion, AnimatePresence } from "motion/react";
import { Heart } from "lucide-react";
import { useState, useEffect, useRef, useMemo, type PointerEvent } from "react";

import {
  ArrowUpRight,
  PencilLine,
  BookOpen,
  Braces,
  PersonStanding,
  MessagesSquare,
  NotebookPen,
  Activity,
  Plus,
  Smile,
  Check,
  Play,
  Pause,
} from "lucide-react";
import {
  firstDay,
  day,
  s,
  today,
  change,
  go,
  pop,
  close,
  energy,
  setDay,
} from "./store";
import {
  energyAt,
  morningEnergy,
  type Habit,
  type Task,
  duration,
  add,
  seq,
  uid,
  due,
  done,
  wd,
  fmt,
  names,
  pad,
} from "./core";
import { Card, Heading, Field, Tick, Blank, GoalSelect, Delete } from "./ui";
import { tasks, editTask } from "./agenda";
const week = ["L", "M", "X", "J", "V", "S", "D"];
const habitIcons: Record<string, typeof Activity> = {
  Estirarme: PersonStanding,
  Leer: BookOpen,
  Orar: Heart,
  "Conversación en inglés": MessagesSquare,
  "Practicar SQL": Braces,
  "Repasar apuntes": NotebookPen,
};
export function Energy({
  level,
  set,
  moves,
}: {
  level: number | null;
  set: (x: number | null) => void;
  moves: Task[];
}) {
  const drag = useRef<{ id: number; left: number; width: number } | null>(null);
  const [draft, show] = useState<number | null>(null);
  const actual = morningEnergy(day()),
    recorded = actual != null,
    v = actual ?? draft,
    value = v ?? 0;
  const current = useMemo(
    () =>
      tasks(today)
        .filter((t) => !t.done && !moves.some((m) => m.id === t.id))
        .sort((a, b) => Number(!!b.priority) - Number(!!a.priority))[0],
    [s, today, moves],
  );
  useEffect(() => {
    if (recorded) {
      drag.current = null;
      show(null);
      set(null);
    }
  }, [recorded, set]);
  function slide(n: number) {
    show(n);
    // Only ask the agenda to recompute when we cross a scheduling threshold.
    set(n <= 20 ? 20 : n <= 40 ? 40 : 100);
  }
  function release(n?: number) {
    drag.current = null;
    show(null);
    set(null);
    if (n != null) energy(n);
  }
  function read(e: PointerEvent) {
    const { left, width } = drag.current!;
    return energyAt(e.clientX, left, width);
  }
  const label =
    v == null
      ? "Desliza para ajustar"
      : v <= 20
        ? "Recuperación"
        : v <= 40
          ? "Día ligero"
          : v <= 60
            ? "Ritmo moderado"
            : v <= 80
              ? "En foco"
              : "Máxima energía";
  return (
    <Card cls={recorded ? "energy recorded" : "energy"}>
      <Heading title="Energía al despertar">
        <button
          aria-label={
            recorded
              ? "Corregir energía · " + actual + " %"
              : "Registrar energía en Bienestar"
          }
          className="power"
          onClick={() => vitals()}
        >
          {v ?? "—"}
          <span> %</span> {recorded && <PencilLine size={15} />}
        </button>
      </Heading>
      <div
        className={
          "scale liquidRange" +
          (level != null ? " sliding" : v == null ? " unset" : "")
        }
        onPointerDown={(e) => {
          if (recorded || !e.isPrimary || e.button !== 0 || drag.current)
            return;
          e.preventDefault();
          const { left, width } = e.currentTarget.getBoundingClientRect();
          drag.current = { id: e.pointerId, left, width };
          e.currentTarget.setPointerCapture(e.pointerId);
          slide(read(e));
        }}
        onPointerMove={(e) => {
          if (drag.current?.id === e.pointerId) slide(read(e));
        }}
        onPointerUp={(e) => {
          if (drag.current?.id === e.pointerId) release(read(e));
        }}
        onLostPointerCapture={(e) => {
          if (drag.current?.id === e.pointerId) release();
        }}
        onPointerCancel={(e) => {
          if (drag.current?.id === e.pointerId) release();
        }}
      >
        <div
          className="rail"
          role={recorded ? "meter" : undefined}
          aria-label={recorded ? "Energía al despertar" : undefined}
          aria-valuenow={actual}
          aria-valuemin={recorded ? 0 : undefined}
          aria-valuemax={recorded ? 100 : undefined}
        >
          <i
            style={{
              transform: "translate3d(" + (value - 100) + "%,0,0)",
              backgroundColor: "hsl(" + (347 - value * 1.27) + " 78% 74%)",
            }}
          />
          <span className="graduations" />
        </div>
        {!recorded && (
          <input
            type="range"
            aria-label="Nivel de energía"
            aria-valuetext={value + " %, " + label}
            value={value}
            min={0}
            max={100}
            onChange={(e) => slide(+e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") release();
              if (e.key === "Enter") release(+e.currentTarget.value);
            }}
            onBlur={() => {
              if (draft != null && !drag.current) release(draft);
            }}
          />
        )}
      </div>
      <button
        className="focus"
        onClick={() => editTask(current || { priority: true })}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={label}
            initial={{ y: 9, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -9, opacity: 0 }}
          >
            {label}
          </motion.span>
        </AnimatePresence>{" "}
        ·{" "}
        {moves.length
          ? moves.length + " para después"
          : current?.title || "Elegir una prioridad"}{" "}
        <ArrowUpRight size={15} />
      </button>
    </Card>
  );
}
export function HabitsToday({ d = today }: { d?: string }) {
  const hs = due(s, d),
    pending = hs.filter((h) => !done(s, d, h));
  return (
    <Card cls="dailyTile habitTile">
      <Heading title="Hábitos">
        <button className="light" onClick={() => go("Hábitos")}>
          {hs.length - pending.length}/{hs.length}
          <ArrowUpRight size={16} />
        </button>
      </Heading>
      <div className="inside habitGrid">
        <AnimatePresence initial={false}>
          {pending.map((h) => {
            const Icon = habitIcons[h.title] || Activity;
            return (
              <motion.div
                key={h.id}
                layout="position"
                className="habit"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{
                  opacity: 0,
                  filter: "blur(5px)",
                  x: 28,
                  height: 0,
                  minHeight: 0,
                  marginBottom: 0,
                  paddingBlock: 0,
                }}
                transition={{ duration: 0.32, ease: [0.25, 0.75, 0.24, 1] }}
              >
                <button
                  aria-label={
                    readingHabit(h) ? "Abrir Lecturas" : "Editar " + h.title
                  }
                  onClick={() =>
                    readingHabit(h) ? go("Lecturas") : habitForm(h)
                  }
                >
                  <span className="icon">
                    <Icon size={18} />
                  </span>
                  {h.title === "Conversación en inglés"
                    ? "Inglés"
                    : h.title === "Repasar apuntes"
                      ? "Repaso"
                      : h.title === "Practicar SQL"
                        ? "SQL"
                        : h.title}
                </button>
                {d <= today && (
                  <Tick
                    checked={false}
                    label={"Marcar " + h.title}
                    click={() =>
                      setDay(
                        { checks: [...(day(d).checks || []), h.id] },
                        d,
                        h.title + " · Listo",
                      )
                    }
                  />
                )}
              </motion.div>
            );
          })}
          {!pending.length && (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <Blank>
                {hs.length
                  ? "Completaste todos tus hábitos"
                  : "Sin hábitos este día"}
              </Blank>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Card>
  );
}
function habitForm(
  h: Habit = {
    title: "",
    id: uid(),
    goal: -1,
    min: 0,
    days: seq(7),
    start: today,
  },
) {
  pop(h.title ? "Editar hábito" : "Nuevo hábito", <HabitForm base={h} />);
}
function HabitForm({ base }: { base: Habit }) {
  const [h, set] = useState(base);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!h.days.length || !h.title.trim()) return;
        change((d) => {
          const i = d.habits.findIndex((v) => v.id === h.id);
          if (i < 0) d.habits.push(h);
          else d.habits[i] = h;
        }, "Hábito guardado");
        close();
      }}
    >
      <Field label="Nombre">
        <input
          required
          value={h.title}
          onChange={(e) => set({ ...h, title: e.target.value })}
        />
      </Field>
      <Field label="Motivo o resultado">
        <input
          value={h.why || ""}
          onChange={(e) => set({ ...h, why: e.target.value })}
        />
      </Field>
      <GoalSelect
        value={h.goal}
        b={h.branch}
        extra
        on={(goal, branch) => set({ ...h, goal, branch })}
      />

      <div className="row spread">
        {week.map((x, i) => (
          <button
            type="button"
            className={"round " + (h.days.includes(i) ? "active" : "")}
            key={i}
            onClick={() =>
              set({
                ...h,
                days: h.days.includes(i)
                  ? h.days.filter((n) => n !== i)
                  : [...h.days, i],
              })
            }
          >
            {x}
          </button>
        ))}
      </div>
      <div className="two">
        <Field label="Inicio">
          <input
            type="date"
            required
            value={h.start}
            onChange={(e) => set({ ...h, start: e.target.value })}
          />
        </Field>
        <Field label="Pausar desde">
          <input
            type="date"
            value={h.end || ""}
            onChange={(e) => set({ ...h, end: e.target.value })}
          />
        </Field>
      </div>
      <div className="row spread">
        {base.title && (
          <Delete
            run={() =>
              change((d) => {
                d.habits = d.habits.filter((x) => x.id !== h.id);
              }, "Hábito eliminado")
            }
          />
        )}
        <button className="solid" disabled={!h.days.length}>
          Guardar hábito
        </button>
      </div>
    </form>
  );
}
export function Habits() {
  const [weekOff, set] = useState(0);
  const d0 = add(today, -((wd(today) + 7 - s.settings.week) % 7) + weekOff * 7);
  return (
    <Card>
      <Heading title="Rutinas">
        <button className="pill" onClick={() => habitForm()}>
          <Plus size={16} /> Nuevo hábito
        </button>
      </Heading>
      <div className="row wrap">
        <button className="pill" onClick={() => set(weekOff - 1)}>
          ←
        </button>
        {fmt(d0)} — {fmt(add(d0, 6))}
        <button className="pill" onClick={() => set(weekOff + 1)}>
          →
        </button>
      </div>
      {s.habits.map((h) => (
        <div key={h.id} className="row wrap spread habitRow">
          <button className="left" onClick={() => habitForm(h)}>
            {h.title}
            <small>
              {names[h.goal] || (h.goal === 4 ? "Micrometa" : "Personal")} ·{" "}
              {h.why} {h.end && " · Pausa desde " + fmt(h.end)}
            </small>
          </button>
          <div className="row">
            {week.map((_, j) => {
              const d = add(d0, j),
                x = week[wd(d)],
                ok = done(s, d, h);
              return (
                <button
                  className={"round " + (ok ? "active" : "")}
                  disabled={
                    d < firstDay || d > today || (!ok && !due(s, d).includes(h))
                  }
                  key={j}
                  title={fmt(d)}
                  onClick={() =>
                    setDay(
                      {
                        checks: ok
                          ? day(d).checks!.filter((v) => v !== h.id)
                          : [...(day(d).checks || []), h.id],
                      },
                      d,
                    )
                  }
                >
                  {ok ? <Check size={15} /> : x}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </Card>
  );
}
const moods = ["Muy bajo", "Bajo", "Normal", "Bien", "Muy bien"];
export function Vitals({ d }: { d: string }) {
  const original = morningEnergy(day(d));
  const [info, set] = useState(() => {
      const { water, workout, mood, rest } = day(d);
      return { water, workout, mood, rest, energy: original };
    }),
    [sleep, sl] = useState(() => {
      const value = day(d).sleep;
      return value == null ? "" : clockSleep(value);
    });
  function clockSleep(v: number) {
    return pad(Math.floor(v / 60)) + ":" + pad(v % 60);
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setDay(
          {
            ...info,
            filled: info.water === day(d).water ? day(d).filled : undefined,
            sleep: sleep
              ? +sleep.slice(0, 2) * 60 + +sleep.slice(3)
              : undefined,
          },
          d,
          "Bienestar actualizado",
        );
        close();
      }}
    >
      <Field label="Horas y minutos dormidos">
        <div className="two">
          <input
            aria-label="Horas de sueño"
            type="number"
            min="0"
            max="23"
            placeholder="Horas"
            value={sleep ? +sleep.slice(0, 2) : ""}
            onChange={(e) =>
              sl(
                e.target.value === ""
                  ? ""
                  : pad(+e.target.value) + ":" + (sleep.slice(3) || "00"),
              )
            }
          />
          <input
            aria-label="Minutos de sueño"
            type="number"
            min="0"
            max="59"
            placeholder="Minutos"
            value={sleep ? +sleep.slice(3) : ""}
            onChange={(e) =>
              sl((sleep.slice(0, 2) || "00") + ":" + pad(+e.target.value))
            }
          />
        </div>
      </Field>
      {(
        [
          ["water", "Agua · ml", 20000],
          ["energy", "Energía al despertar · %", 100],
          ["workout", "Ejercicio · min", 1440],
        ] as const
      ).map(([k, label, max]) => (
        <Field key={k} label={label}>
          <input
            type="number"
            min={0}
            max={max}
            required={k === "energy" && original != null}
            value={info[k] ?? ""}
            onChange={(e) =>
              set({
                ...info,
                [k]: e.target.value === "" ? undefined : +e.target.value,
              })
            }
          />
        </Field>
      ))}
      <Field label="Ánimo">
        <select
          value={info.mood || 0}
          onChange={(e) => set({ ...info, mood: +e.target.value || undefined })}
        >
          <option value={0}>Sin registrar</option>
          {moods.map((x, i) => (
            <option key={x} value={i + 1}>
              {x}
            </option>
          ))}
        </select>
      </Field>
      <label className="row">
        <input
          type="checkbox"
          checked={!!info.rest}
          onChange={(e) => set({ ...info, rest: e.target.checked })}
        />
        Descanso planificado
      </label>
      <small>
        {d === today && original == null && s.settings.auto
          ? "Si registras 40 % o menos, se ajustarán las tareas flexibles de hoy."
          : "Corregir este registro no mueve las tareas."}
      </small>
      <button className="solid">Guardar registro</button>
    </form>
  );
}
export function vitals(d = today) {
  pop("Bienestar · " + fmt(d), <Vitals d={d} />);
}
function SleepWeek({ base }: { base: string }) {
  return (
    <div className="stack">
      <div className="sleepweek">
        {seq(7).map((i) => {
          const d = add(base, i - 6),
            v = day(d).sleep;
          return (
            <button
              key={d}
              disabled={d < firstDay}
              title={fmt(d)}
              onClick={() => vitals(d)}
            >
              <small>
                {v == null ? "—" : Math.floor(v / 60) + ":" + pad(v % 60)}
              </small>
              <span>
                <motion.i
                  initial={{ height: 0 }}
                  animate={{
                    height:
                      ((v || 0) /
                        Math.max(
                          540,
                          ...seq(7).map(
                            (k) => day(add(base, k - 6)).sleep || 0,
                          ),
                        )) *
                        100 +
                      "%",
                  }}
                  transition={{ duration: 0.52, delay: i * 0.045 }}
                />
              </span>
              <small>
                {week[wd(d)]} {Number(d.slice(-2))}
              </small>
            </button>
          );
        })}
      </div>
      <button className="solid" onClick={() => vitals(base)}>
        Registrar sueño · {fmt(base)}
      </button>
    </div>
  );
}
export function Health({
  d = today,
  grouped = false,
}: {
  d?: string;
  grouped?: boolean;
}) {
  const { water = 0, sleep, mood, filled } = day(d),
    { glass, water: target } = s.settings;
  const cups = Math.ceil(target / glass);
  const ordered = [
    ...new Set([...(filled || []).filter((i) => i < cups), ...seq(cups)]),
  ];
  const slots = ordered.slice(0, Math.ceil(water / glass));
  function toggle(i: number) {
    const has = slots.includes(i);
    const next = has ? slots.filter((a) => a !== i) : [...slots, i];
    const amount = has ? Math.max(0, water - glass) : water + glass;
    setDay({ water: amount, filled: next }, d, amount + " ml de agua");
  }
  return (
    <div className={grouped ? "rituals" : "wellStack"}>
      <Card cls="dailyTile waterTile">
        <Heading title="Agua">
          <small>
            {water} / {target} ml
          </small>
        </Heading>
        <div className="glasses">
          {seq(Math.min(cups, 80)).map((i) => {
            const idx = slots.indexOf(i),
              full = idx !== -1;
            return (
              <motion.button
                whileTap={{ scale: 0.82, y: 3 }}
                key={i}
                onClick={() => toggle(i)}
                aria-pressed={full}
                aria-label={
                  "Vaso " + (i + 1) + " · " + (full ? "Vaciar" : "Llenar")
                }
              >
                <span>
                  <motion.i
                    initial={false}
                    animate={{
                      height: full
                        ? Math.min(1, water / glass - idx) * 91 + "%"
                        : "0%",
                    }}
                    transition={{ type: "spring", stiffness: 175, damping: 16 }}
                  />
                </span>
              </motion.button>
            );
          })}
        </div>
        <small>
          {slots.length} de {cups} vasos · {glass} ml
        </small>
      </Card>
      <Card cls="dailyTile sleepTile">
        <button
          className="row spread full"
          onClick={() => pop("Sueño · últimos 7 días", <SleepWeek base={d} />)}
        >
          <span className="inline tileHeading">Sueño</span>
          <strong>
            {sleep == null ? "Registrar" : duration(sleep)}{" "}
            <ArrowUpRight size={15} />
          </strong>
        </button>
        <button
          className="sleepTrend"
          aria-label="Ver sueño de los últimos siete días"
          onClick={() => pop("Sueño · últimos 7 días", <SleepWeek base={d} />)}
        >
          {seq(7).map((i) => {
            const key = add(d, i - 6),
              hours = day(key).sleep;
            return (
              <span
                key={key}
                title={
                  fmt(key) + (hours == null ? "" : " · " + duration(hours))
                }
              >
                <i
                  style={{
                    height: hours ? Math.min(100, hours / 7.2) + "%" : "2px",
                  }}
                />
                <small>{week[wd(key)]}</small>
              </span>
            );
          })}
        </button>
        <button className="row spread full" onClick={() => vitals(d)}>
          <span className="inline">
            <Smile size={18} />
            Ánimo
          </span>
          <strong>{mood ? moods[mood - 1] : "Registrar"} ↗</strong>
        </button>
      </Card>
      {grouped && <HabitsToday d={d} />}
    </div>
  );
}
export function Workout() {
  const [length, len] = useState(10),
    [left, set] = useState(600),
    [running, run] = useState(false);
  useEffect(() => {
    if (!running) return;
    const end = Date.now() + left * 1000;
    const id = setInterval(() => {
      const v = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      set(v);
      if (v === 0) run(false);
    }, 400);
    return () => clearInterval(id);
  }, [running]);
  return (
    <Card>
      <Heading title="Entrenar en casa">
        <small>Hoy · {day().workout || 0} min</small>
      </Heading>
      <div className="row wrap">
        {[10, 20, 30].map((n) => (
          <button
            key={n}
            className={"pill " + (length === n ? "active" : "")}
            onClick={() => {
              len(n);
              set(n * 60);
              run(false);
            }}
          >
            {n} min
          </button>
        ))}
        <b>
          {pad(Math.floor(left / 60))}:{pad(left % 60)}
        </b>
        <button
          className="round"
          aria-label="Iniciar o pausar"
          onClick={() => run(!running)}
        >
          {running ? <Pause /> : <Play />}
        </button>
        <button
          className="pill"
          onClick={() => {
            setDay(
              { workout: (day().workout || 0) + length },
              today,
              "Sesión registrada",
            );
            run(false);
            set(length * 60);
          }}
        >
          Registrar {length} min
        </button>
      </div>
    </Card>
  );
}

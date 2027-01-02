import { useState, type ReactNode } from "react";
import { motion } from "motion/react";
import {
  Banknote,
  Rocket,
  GraduationCap,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Trash2,
  ExternalLink,
} from "lucide-react";
import { s, today, go, close } from "./store";
import { type Item, add, names, cash, money, fmt, incomeGoal } from "./core";
import { branches } from "./seed";
export const icons = [Banknote, Rocket, GraduationCap, BookOpen];
export const colors = ["#ff9c9d", "#c1adff", "#90bcff", "#f7deba"];
export const link = (x: string) =>
  /^https?:\/\//i.test(x) ? (
    <a
      href={x}
      target="_blank"
      rel="noreferrer"
      onClick={(e) => e.stopPropagation()}
    >
      <ExternalLink size={16} /> Abrir enlace
    </a>
  ) : null;
export function Card({
  children,
  cls = "",
}: {
  children: ReactNode;
  cls?: string;
}) {
  return <section className={"glass " + cls}>{children}</section>;
}
export function Heading({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="row spread">
      <h2>{title}</h2>
      {children}
    </div>
  );
}
export function Blank({ children }: { children: ReactNode }) {
  return <div className="blank">{children}</div>;
}
export function Tick({
  checked,
  click,
  label,
}: {
  checked: boolean;
  click: () => void;
  label: string;
}) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.8 }}
      className={"tick " + (checked ? "checked" : "")}
      aria-label={label}
      aria-pressed={checked}
      onClick={click}
    >
      {checked && (
        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}>
          <Check size={15} strokeWidth={3} />
        </motion.span>
      )}
    </motion.button>
  );
}
export function Arrows({
  on,
  children,
}: {
  on: (n: number) => void;
  children: ReactNode;
}) {
  return (
    <div className="row">
      <button className="round" aria-label="Anterior" onClick={() => on(-1)}>
        <ChevronLeft />
      </button>
      {children}
      <button className="round" aria-label="Siguiente" onClick={() => on(1)}>
        <ChevronRight />
      </button>
    </div>
  );
}
export function Tabs({
  options,
  selected,
  on,
}: {
  options: string[];
  selected: string;
  on: (x: string) => void;
}) {
  return (
    <div className="tabs">
      {options.map((x) => (
        <button
          key={x}
          className={x === selected ? "active" : ""}
          aria-pressed={x === selected}
          onClick={(e) => {
            const button = e.currentTarget;
            const strip = button.parentElement!;
            if (strip.scrollWidth > strip.clientWidth) {
              const point =
                button.getBoundingClientRect().left -
                strip.getBoundingClientRect().left;
              strip.scrollBy({
                left: point + (button.offsetWidth - strip.clientWidth) / 2,
                behavior:
                  s.settings.reduce ||
                  matchMedia("(prefers-reduced-motion: reduce)").matches
                    ? "instant"
                    : "smooth",
              });
            }
            on(x);
          }}
        >
          {x}
        </button>
      ))}
    </div>
  );
}
export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label>
      <small>{label}</small>
      {children}
    </label>
  );
}
export function GoalSelect({
  value,
  b,
  on,
  extra,
}: {
  value: number;
  b?: number;
  on: (goal: number, branch: number) => void;
  extra?: boolean;
}) {
  return (
    <div className="two">
      <Field label="Vincular a">
        <select value={value} onChange={(e) => on(+e.target.value, -1)}>
          <option value="-1">Personal</option>
          {[...names, ...(extra ? ["Micrometa"] : [])].map((n, i) => (
            <option key={i} value={i}>
              {n}
            </option>
          ))}
        </select>
      </Field>
      {branches[value] && (
        <Field label="Rama">
          <select value={b ?? -1} onChange={(e) => on(value, +e.target.value)}>
            <option value="-1">General</option>
            {branches[value].map((n, i) => (
              <option value={i} key={i}>
                {n}
              </option>
            ))}
          </select>
        </Field>
      )}
    </div>
  );
}
export function Delete({
  run,
  label = "Eliminar",
}: {
  run: () => void;
  label?: string;
}) {
  const [ask, set] = useState(false);
  return (
    <button
      type="button"
      className="danger"
      onClick={() => {
        if (ask) {
          run();
          close();
        } else set(true);
      }}
    >
      <Trash2 size={16} />
      {ask ? "Confirmar" : label}
    </button>
  );
}
export const sum = (items: Item[]) => items.reduce((a, i) => a + i.value, 0);
export function summary() {
  const items = s.items,
    renew = new Set(
      items
        .filter(
          (x) => x.kind === "money" && x.status === "Renovación" && x.value > 0,
        )
        .map((i) => i.ref || i.title),
    ).size;
  const courses = items.filter((x) => x.kind === "course");
  const count = Object.entries(s.steps).filter(
    ([k, v]) => k.startsWith("3.") && v.done,
  ).length;
  return [
    s.settings.private
      ? "••••"
      : cash(money(s, today.slice(0, 7))) +
        " / 1.000 · " +
        incomeGoal(s) +
        "/2",
    renew
      ? renew + " con renovación"
      : items.filter((i) => i.kind === "lead" && i.status === "Propuesta")
          .length + " propuestas",
    courses.filter((i) => i.status === "Aprobada").length +
      " / " +
      courses.length +
      " aprobadas",
    count + " / 25 hitos",
  ];
}
export function StarsMini() {
  const values = summary();
  return (
    <div className="four">
      {icons.map((Icon, i) => (
        <motion.button
          key={i}
          className="glass mini"
          whileTap={{ scale: 0.96 }}
          onClick={() => (i === 2 ? go("Universidad") : go("Estrellas", i))}
        >
          <Icon />
          <span>
            <strong>{names[i]}</strong>
            <small>{values[i]}</small>
          </span>
        </motion.button>
      ))}
    </div>
  );
}
export function dayLabel(d: string) {
  return d === today
    ? "Hoy"
    : d === add(today, 1)
      ? "Mañana"
      : d === add(today, 2)
        ? "Pasado mañana"
        : fmt(d);
}

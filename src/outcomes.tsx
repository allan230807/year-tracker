import { useState } from "react";
import { ArrowUpRight, Check, Minus, Circle } from "lucide-react";
import { motion } from "motion/react";
import { fmt } from "./core";
import { s, go, setFocus, today } from "./store";
import { weeklyResults } from "./weeks";
import { Card, Heading } from "./ui";
import "./outcomes.css";

const label = (key: string) => fmt(key, { day: "numeric", month: "short" });
export function WeeklyChart({ dates }: { dates: string[] }) {
  const { weeks, defined, completed } = weeklyResults(s, dates);
  const [selected, pick] = useState("");
  const current =
    weeks.find((w) => w.key === selected) ?? weeks[weeks.length - 1];
  const ratio = defined ? completed / defined : 0;
  if (!current) return null;
  return (
    <Card cls="graph weeklyChart">
      <Heading title="Metas semanales" />
      <div className="weekOverview">
        <div
          className="weeklyRing"
          role="img"
          aria-label={
            defined
              ? completed + " de " + defined + " metas completadas"
              : "Sin metas definidas"
          }
        >
          <svg viewBox="0 0 110 110" aria-hidden="true">
            <circle
              cx="55"
              cy="55"
              r="48"
              fill="none"
              stroke="#ffffff16"
              strokeWidth="9"
            />
            <motion.circle
              cx="55"
              cy="55"
              r="48"
              stroke="#b9ceff"
              strokeWidth="9"
              strokeLinecap="round"
              fill="none"
              transform="rotate(-90 55 55)"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: ratio, opacity: ratio ? 1 : 0 }}
              transition={{ duration: 0.65 }}
            />
          </svg>
          <b>{defined ? Math.round(100 * ratio) + " %" : "—"}</b>
        </div>
        <div>
          <strong>
            {defined
              ? "Completadas · " + completed + " de " + defined
              : "Sin metas definidas"}
          </strong>
          <small>
            {defined - completed}{" "}
            {defined - completed === 1 ? "pendiente" : "pendientes"} ·{" "}
            {weeks.length - defined} sin meta
          </small>
        </div>
      </div>
      <div className="weekStrip" role="group" aria-label="Semanas del período">
        {weeks.map((w) => {
          const status = w.complete
            ? "Completada"
            : w.text
              ? "Pendiente"
              : "Sin meta";
          return (
            <button
              key={w.key}
              aria-label={label(w.key) + " – " + label(w.end) + " · " + status}
              title={status}
              aria-pressed={w.key === current.key}
              onClick={() => pick(w.key)}
              className={w.complete ? "achieved" : w.text ? "pendingWeek" : ""}
            >
              {w.complete ? (
                <Check size={17} />
              ) : w.text ? (
                <Circle size={12} />
              ) : (
                <Minus size={15} />
              )}
            </button>
          );
        })}
      </div>
      <div className="weekBounds">
        <small>{label(weeks[0].key)}</small>
        <small>{label(weeks[weeks.length - 1].end)}</small>
      </div>
      <button
        className="weekPreview"
        onClick={() => {
          go("Hoy");
          if (current.end < today) setFocus(current.key);
        }}
      >
        <span>
          <small>
            {label(current.key)} – {label(current.end)} ·{" "}
            {current.complete
              ? "Completada"
              : current.text
                ? "Pendiente"
                : "Sin meta"}
          </small>
          {current.text || "Definir meta de la semana"}
        </span>
        <ArrowUpRight size={17} />
      </button>
    </Card>
  );
}

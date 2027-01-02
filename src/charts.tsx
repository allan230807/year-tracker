import { useState, useEffect, useRef, memo } from "react";
import { day, s, today, pop, go, jump } from "./store";
import {
  morningEnergy,
  add,
  seq,
  wd,
  fmt,
  mins,
  due,
  done,
  names,
  hours,
} from "./core";
import { Card, Heading, Tabs, Arrows } from "./ui";
import { vitals } from "./daily";
import { editTask, TaskLine, tasks } from "./agenda";
import { ArrowUpRight } from "lucide-react";
const metrics = [
  "Actividad",
  "Resultados",
  "Energía",
  "Ánimo",
  "Sueño",
  "Agua",
  "Ejercicio",
];
const units = ["h", "hitos", "%", "/ 5", "h", "ml", "min"];
export function metric(d: string, i: number, g = -1) {
  const v = day(d);
  if (i === 0) return hours(mins(s, d, g)) || undefined;
  if (i === 1)
    return (
      Object.entries(s.steps).filter(
        ([k, a]) => a.day === d && a.done && (g < 0 || k.startsWith(g + ".")),
      ).length || undefined
    );
  return [
    morningEnergy(v),
    v.mood,
    v.sleep != null ? +(v.sleep / 60).toFixed(1) : undefined,
    v.water,
    v.workout,
  ][i - 2];
}
export function detail(d: string) {
  pop(
    fmt(d, { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
    <div className="stack">
      <div className="row wrap">
        {metrics.map((k, i) => (
          <div key={k} className="badge">
            {k} · {metric(d, i) ?? "—"} {units[i]}
          </div>
        ))}
      </div>
      {Object.values(s.steps)
        .filter((x) => x.day === d && x.done)
        .map((x, i) => (
          <blockquote key={i}>
            ✦ {x.title}
            <p>{x.body}</p>
          </blockquote>
        ))}
      {tasks(d).map((t) => (
        <TaskLine key={t.id} t={t} readOnly />
      ))}
      {due(s, d).map((h) => (
        <span key={h.id}>
          {done(s, d, h) ? "✓" : "○"} {h.title}
        </span>
      ))}
      {s.items
        .filter(
          (x) =>
            x.day === d &&
            ["note", "review", "session", "workout"].includes(x.kind),
        )
        .map((i) => (
          <blockquote key={i.id}>
            {i.title}
            <p>{i.body}</p>
          </blockquote>
        ))}
      <div className="row wrap">
        <button className="pill" onClick={() => jump(d)}>
          Ver semana
        </button>
        <button className="pill" onClick={() => editTask({ day: d })}>
          + Agendar
        </button>
        {d <= today && (
          <button className="pill" onClick={() => vitals(d)}>
            Bienestar
          </button>
        )}
      </div>
    </div>,
  );
}
export function Heat({ full = false }: { full?: boolean }) {
  return <CalendarGrid full={full} model={s} asOf={today} />;
}
const CalendarGrid = memo(function Grid({
  full,
}: {
  full: boolean;
  model: typeof s;
  asOf: string;
}) {
  const [year, set] = useState(Math.max(2027, +today.slice(0, 4)));
  const [m, M] = useState(0),
    [g, G] = useState(-1);
  const start = year + "-01-01",
    first = add(start, -((wd(start) + 7 - s.settings.week) % 7));
  const scroll = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (scroll.current) {
      const n = scroll.current;
      n.scrollLeft =
        year === +today.slice(0, 4)
          ? Math.max(
              0,
              n.scrollWidth * (+today.slice(5, 7) / 12) - n.clientWidth * 0.72,
            )
          : 0;
    }
  }, [year]);
  const hover = useRef<HTMLElement>(null);
  const caption =
    m === 0 ? "Horas de estudio y negocio" : metrics[m] + " · " + units[m];
  const series = seq(7 * 54)
    .map((i) => add(first, i))
    .filter((d) => d <= year + "-12-31");
  const cols = Math.ceil(series.length / 7);
  const title = (d: string, v: number | undefined) =>
    fmt(d) +
    " · " +
    (d > today
      ? "Futuro"
      : v != null
        ? v + " " + units[m]
        : day(d).rest
          ? "Descanso"
          : "Sin registro");
  return (
    <Card cls="heat">
      <Heading title={"Actividad " + year}>
        {full ? (
          <Arrows on={(n) => set(year + n)}>{year}</Arrows>
        ) : (
          <button className="light" onClick={() => go("Año")}>
            Ver año <ArrowUpRight size={16} />
          </button>
        )}
      </Heading>
      {full && (
        <>
          <Tabs
            options={metrics}
            selected={metrics[m]}
            on={(x) => {
              M(metrics.indexOf(x));
              G(-1);
            }}
          />
          {m < 2 && (
            <select
              aria-label="Filtrar por estrella"
              value={g}
              onChange={(e) => G(+e.target.value)}
            >
              <option value={-1}>Todas las actividades</option>
              {names.map((x, i) => (
                <option key={x} value={i}>
                  {x}
                </option>
              ))}
            </select>
          )}
        </>
      )}
      <div className="heatscroll" ref={scroll}>
        <div
          className="heatgrid"
          style={{ gridTemplateColumns: "repeat(" + cols + ",1fr)" }}
        >
          {seq(12).map((i) => (
            <small
              key={i}
              style={{
                gridColumn:
                  ((series.findIndex(
                    (d) =>
                      d === year + "-" + String(i + 1).padStart(2, "0") + "-01",
                  ) /
                    7) |
                    0) +
                  1,
                gridRow: 1,
              }}
            >
              {fmt(year + "-" + String(i + 1).padStart(2, "0") + "-01", {
                month: "short",
              })}
            </small>
          ))}
          {series.map((d, i) => {
            if (d < start) return null;
            const v = metric(d, m, g),
              strength = Math.min(
                1,
                (v ?? 0) / [2, 3, 100, 5, 9, s.settings.water, 40][m],
              );
            return (
              <button
                type="button"
                key={d}
                aria-label={title(d, v)}
                title={title(d, v)}
                className={
                  (d === today ? "now " : "") +
                  (v == null && day(d).rest ? "rest" : "")
                }
                style={{
                  gridRow: (i % 7) + 2,
                  gridColumn: Math.floor(i / 7) + 1,
                  background:
                    v != null
                      ? "rgba(255,245,248," + (0.21 + 0.79 * strength) + ")"
                      : d > today
                        ? "#ffffff09"
                        : "#ffffff1c",
                }}
                onMouseEnter={(e) => {
                  if (hover.current)
                    hover.current.textContent = e.currentTarget.title;
                }}
                onMouseLeave={() => {
                  if (hover.current) hover.current.textContent = caption;
                }}
                onClick={() => detail(d)}
              />
            );
          })}
        </div>
      </div>
      <div className="row spread">
        <small ref={hover}>{caption}</small>
        <small className="row legend">
          Menos{" "}
          {seq(5).map((i) => (
            <i key={i} style={{ opacity: 0.12 + i * 0.21 }} />
          ))}{" "}
          Más
        </small>
      </div>
    </Card>
  );
});

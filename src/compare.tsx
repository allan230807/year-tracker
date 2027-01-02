import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { s, today, setDay } from "./store";
import { fmt, names, cap, seq } from "./core";
import { Card } from "./ui";
import { openItem } from "./records";
import { vitals } from "./daily";
import {
  association,
  compareDays,
  minimumPairs,
  type Measure,
  type Reading,
} from "./comparison";
import "./compare.css";
const series = [
  { key: "sleep", label: "Sueño", color: "#9fcaff" },
  { key: "energy", label: "Energía", color: "#ffa5ae" },
  { key: "work", label: "Dedicación", color: "#ffda95" },
] as const;
const relationships = [
  ["energy", "work", "Energía y dedicación"],
  ["sleep", "work", "Sueño y dedicación"],
  ["sleep", "energy", "Sueño y energía"],
] as const;
const hours = (h?: number) =>
  h == null
    ? "—"
    : h.toLocaleString("es-VE", { maximumFractionDigits: 2 }) + " h";
function read(row: Reading, k: Measure) {
  return k === "energy"
    ? row.energy == null
      ? "—"
      : row.energy + " %"
    : hours(row[k]);
}
function Timeline({
  rows,
  index,
  select,
}: {
  rows: Reading[];
  index: number;
  select: (n: number) => void;
}) {
  const last = rows.length - 1;
  const max = Math.max(
    8,
    Math.ceil(
      Math.max(...rows.map((r) => Math.max(r.sleep ?? 0, r.work ?? 0))) / 4,
    ) * 4,
  );
  const x = (i: number) => (last ? (i * 100) / last : 50);
  const y = (key: Measure, n: number) =>
    100 - (n * 100) / (key === "energy" ? 100 : max);
  const labels = seq(Math.min(4, rows.length)).map((i) =>
    last ? Math.round((last * i) / Math.min(3, last)) : 0,
  );
  return (
    <div className="timeline">
      {seq(5).map((i) => (
        <div className="guide" key={i} style={{ top: i * 25 + "%" }}>
          <span>{max - (i * max) / 4} h</span>
          <span>{100 - 25 * i}%</span>
        </div>
      ))}
      {labels.map((i) => (
        <small className="dayTick" key={i} style={{ left: x(i) + "%" }}>
          {fmt(rows[i].date, { day: "numeric", month: "numeric" })}
        </small>
      ))}
      <div className="dayCursor" style={{ left: x(index) + "%" }} />
      <svg preserveAspectRatio="none" viewBox="0 0 100 100" aria-hidden="true">
        {series.map(({ key, color }) => {
          const path = rows
            .map((row, i) => {
              const n = row[key];
              if (n == null) return "";
              return (
                (rows[i - 1]?.[key] == null ? "M" : "L") +
                x(i) +
                " " +
                y(key, n)
              );
            })
            .join(" ");
          return path.trim() ? (
            <path
              key={key}
              d={path}
              stroke={color}
              strokeWidth="2.3"
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
              fill="none"
            />
          ) : null;
        })}
      </svg>
      {series.map(({ key, color }) =>
        rows.map((row, i) => {
          const n = row[key];
          if (
            n == null ||
            (last > 30 &&
              i !== index &&
              rows[i - 1]?.[key] != null &&
              rows[i + 1]?.[key] != null)
          )
            return null;
          return (
            <i
              key={key + i}
              className={i === index ? "chosen" : ""}
              style={{ left: x(i) + "%", top: y(key, n) + "%", color }}
            />
          );
        }),
      )}
      {last > 0 && (
        <input
          type="range"
          min={0}
          max={last}
          value={index}
          onChange={(e) => select(Number(e.target.value))}
          aria-label="Día de la comparación"
          aria-valuetext={fmt(rows[index].date)}
        />
      )}
    </div>
  );
}
function Patterns({ rows }: { rows: Reading[] }) {
  return (
    <div className="patterns">
      {relationships.map(([a, b, name]) => {
        const { count, r } = association(rows, a, b);
        return (
          <div key={a + b}>
            <small>{name}</small>
            <strong>
              {r == null
                ? count < minimumPairs
                  ? count + " de " + minimumPairs + " días"
                  : "Sin variación"
                : "r = " +
                  (r > 0 ? "+" : "") +
                  r.toLocaleString("es-VE", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
            </strong>
            {count >= minimumPairs && (
              <small>{count} días con ambos datos</small>
            )}
          </div>
        );
      })}
    </div>
  );
}
export function Comparison({ dates }: { dates: string[] }) {
  const [goal, choose] = useState(-1),
    [picked, pick] = useState(today);
  const rows = useMemo(() => compareDays(s, dates, goal), [s, dates, goal]);
  const found = dates.indexOf(picked),
    i = found < 0 ? dates.length - 1 : found;
  const row = rows[i],
    d = row.date;
  const select = (n: number) => pick(dates[n]);
  const zero = s.days[d]?.zeroHours;
  return (
    <Card cls="comparison">
      <div className="row wrap spread">
        <h2>Sueño, energía y dedicación</h2>
        <select
          className="pick"
          aria-label="Meta de la comparación"
          value={goal}
          onChange={(e) => choose(+e.target.value)}
        >
          <option value={-1}>Las cuatro metas</option>
          {names.map((name, k) => (
            <option key={k} value={k}>
              {name}
            </option>
          ))}
        </select>
      </div>
      <div className="compareDay">
        <button
          className="round"
          disabled={!i}
          onClick={() => select(i - 1)}
          aria-label="Comparar día anterior"
        >
          <ChevronLeft />
        </button>
        <button onClick={() => vitals(d)}>{cap(fmt(d))} ↗</button>
        <button
          className="round"
          disabled={i === dates.length - 1}
          onClick={() => select(i + 1)}
          aria-label="Comparar día siguiente"
        >
          <ChevronRight />
        </button>
      </div>
      <div className="readouts" aria-live="polite">
        {series.map(({ key, label, color }) => (
          <div key={key}>
            <small style={{ color }}>● {label}</small>
            <strong>{read(row, key)}</strong>
          </div>
        ))}
      </div>
      <Timeline rows={rows} index={i} select={select} />
      <div className="row wrap spread compareActions">
        <button className="light" onClick={() => vitals(d)}>
          Sueño y energía ↗
        </button>
        {goal === -1 && (row.work == null || (zero && row.work === 0)) && (
          <button
            className="light"
            onClick={() =>
              setDay(
                { zeroHours: !zero },
                d,
                zero
                  ? "Registro de 0 h retirado"
                  : "Día sin dedicación registrado",
              )
            }
          >
            {zero ? "Quitar 0 h" : "Registrar 0 h"}
          </button>
        )}
        <button
          className="pill"
          onClick={() =>
            openItem("session", { day: d, goal: goal < 0 ? 2 : goal })
          }
        >
          <Plus size={15} /> Añadir tiempo
        </button>
      </div>
      <Patterns rows={rows} />
      <small className="compareHint">
        Elige el día sobre la gráfica. El guion indica que falta un registro. La
        dedicación suma las sesiones de tus metas.
      </small>
      <details>
        <summary>Cómo interpretar la comparación</summary>
        <p>
          Para cada fecha se cruzan las horas que dormiste la noche anterior, la
          energía al despertar y el tiempo dedicado ese día. Si descansaste y no
          trabajaste en tus metas, puedes registrar 0 h.
        </p>
        <p>
          Con {minimumPairs} días que tengan ambos datos, verás la correlación
          de Pearson (r). Cerca de +1, ambas medidas tienden a subir juntas.
          Cerca de −1, una tiende a bajar cuando la otra sube. Cerca de 0 hay
          poca relación lineal. Si una medida no cambia, no se puede calcular.
        </p>
        <p>
          El tiempo mide dedicación. Una asociación no demuestra que el sueño o
          la energía hayan causado el cambio en tu rendimiento.
        </p>
      </details>
    </Card>
  );
}

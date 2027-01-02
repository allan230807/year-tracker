import { compareDays } from "./comparison";
import { Comparison } from "./compare";
import { dailyPages } from "./books";
import { WeeklyChart } from "./outcomes";
import { useState, type ReactNode } from "react";
import {
  ComposedChart,
  Line,
  Bar,
  ReferenceLine,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { day, s, today, go } from "./store";
import {
  START,
  morningEnergy,
  add,
  seq,
  fmt,
  mins,
  money,
  due,
  done,
  names,
  hours,
  capacity,
} from "./core";
import { Card, Heading, Tabs, colors } from "./ui";
import { Workout, Health, vitals } from "./daily";
import { List } from "./records";
import { metric } from "./charts";
const tooltip = {
  contentStyle: {
    background: "#201f2b",
    border: "1px solid #ffffff25",
    borderRadius: 14,
  },
  itemStyle: { color: "white" },
  cursor: { fill: "#ffffff0a" },
};
type PlotKind = "area" | "line" | "bars" | "dots" | "step";
type PlotSpec = {
  kind: PlotKind;
  title: string;
  fields: string[];
  health?: boolean;
  limit?: number;
  color?: string;
  whole?: boolean;
  target?: number;
};
export function Graph({
  title,
  rows,
  fields,
  kind = "area",
  limit,
  color,
  whole,
  target,
  children,
}: Omit<PlotSpec, "kind"> & {
  kind?: PlotKind;
  rows: Record<string, any>[];
  children?: ReactNode;
}) {
  const pageLabels = fields.includes("Páginas") && rows.length <= 7;
  const palette = color ? [color, ...colors.slice(1)] : colors;
  const empty = !rows.some((row) =>
    fields.some(
      (k) => row[k] != null && (!fields.includes("Cobrado") || row[k] > 0),
    ),
  );
  return (
    <Card cls="graph">
      <Heading title={title} />
      {children ?? (
        <div className="row wrap">
          {fields.map((k, i) => (
            <small key={k} style={{ color: palette[i] }}>
              ● {k}
            </small>
          ))}
          {target && <small>Objetivo · {target} ml</small>}
        </div>
      )}
      <div className="plot">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={rows}
            margin={{
              top: pageLabels ? 26 : 14,
              right: 8,
              bottom: 0,
              left: -18,
            }}
          >
            <CartesianGrid stroke="#ffffff14" vertical={false} />
            <XAxis
              dataKey="label"
              stroke="#cbc6d0"
              fontSize="var(--caption)"
              tickLine={false}
              axisLine={false}
              minTickGap={13}
            />
            <YAxis
              domain={kind === "dots" ? [1, 5] : [0, limit ?? "auto"]}
              ticks={
                kind === "dots"
                  ? [1, 2, 3, 4, 5]
                  : limit === 100
                    ? [0, 25, 50, 75, 100]
                    : undefined
              }
              allowDecimals={!whole}
              fontSize="var(--caption)"
              axisLine={false}
              stroke="#cbc6d0"
              tickLine={false}
            />
            <Tooltip {...tooltip} />
            {target && (
              <ReferenceLine
                y={target}
                ifOverflow="extendDomain"
                strokeDasharray="5 4"
                stroke="#f7deba"
              />
            )}
            {fields.map((k, i) => {
              const stroke = palette[i];
              const dot = rows.length > 32 ? false : { r: 3 };
              const base = { dataKey: k, animationDuration: 540 };
              if (kind === "bars")
                return (
                  <Bar
                    key={k}
                    {...base}
                    label={
                      pageLabels
                        ? {
                            position: "top",
                            fill: "#ffe4c3",
                            fontSize: "var(--caption)",
                          }
                        : false
                    }
                    maxBarSize={38}
                    fill={stroke}
                    fillOpacity={0.86}
                    radius={[5, 5, 0, 0]}
                  />
                );
              if (kind === "area")
                return (
                  <Area
                    key={k}
                    {...base}
                    stroke={stroke}
                    strokeWidth={2.4}
                    fill={stroke}
                    fillOpacity={0.13}
                    dot={dot}
                    type="monotone"
                  />
                );
              return (
                <Line
                  key={k}
                  {...base}
                  stroke={stroke}
                  strokeWidth={kind === "dots" ? 0 : 2.5}
                  dot={
                    kind === "dots"
                      ? {
                          r: rows.length > 32 ? 3 : 5,
                          fill: stroke,
                          strokeWidth: 0,
                        }
                      : dot
                  }
                  type={kind === "step" ? "stepAfter" : "linear"}
                />
              );
            })}
          </ComposedChart>
        </ResponsiveContainer>
        {empty && <small className="emptyPlot">Aún sin actividad</small>}
      </div>
    </Card>
  );
}
export function FinanceGraph({ y }: { y: string }) {
  return (
    <Graph
      kind="bars"
      title={"Ingresos y gastos · " + y}
      fields={["Cobrado", "Gastos"]}
      rows={seq(12).map((i) => {
        const d = y + "-" + String(i + 1).padStart(2, "0");
        return {
          label: fmt(d + "-01", { month: "short" }),
          Cobrado: money(s, d),
          Gastos: s.items
            .filter(
              (x) =>
                x.day.startsWith(d) &&
                x.kind === "money" &&
                x.status === "Gasto",
            )
            .reduce((a, x) => a + x.value, 0),
        };
      })}
    />
  );
}

export function Balance({ health = false }: { health?: boolean }) {
  const [n, set] = useState(7);
  const dates = seq(n)
    .map((i) => add(today, i - n + 1))
    .filter((d) => d >= START || d === today);
  const totals = compareDays(s, dates);
  const pages = dailyPages(s.books);
  const read = dates.map((d) => pages.get(d) ?? 0);
  const pageTotal = read.reduce((a, b) => a + b, 0);
  const readingDays = read.filter(Boolean).length;
  let milestones = 0;
  const rows = dates.map((d, index) => {
    const hs = due(s, d),
      v = day(d);
    return {
      label: fmt(d, { month: "numeric", day: "numeric" }),
      Energía: morningEnergy(v),
      Hábitos: hs.length
        ? Math.round((hs.filter((h) => done(s, d, h)).length / hs.length) * 100)
        : undefined,
      Estudio: hours(mins(s, d, 2) + mins(s, d, 3)),
      Emprendimiento: hours(mins(s, d, 1)),
      Total:
        totals[index].work == null ? undefined : +totals[index].work.toFixed(2),
      Sueño: metric(d, 4),
      Agua: v.water,
      Ánimo: v.mood,
      Ejercicio: v.workout,
      Páginas: read[index],
      Logros: (milestones += metric(d, 1) ?? 0),
      Completadas: s.tasks.filter((t) => t.day === d && t.done).length,
      Notas: s.items.filter((t) => t.day === d && t.kind === "note").length,
    };
  });
  const time = [2, 3, 1, 0].map((g) => ({
    name: names[g],
    value: hours(dates.reduce((a, d) => a + mins(s, d, g), 0)),
  }));
  const recorded = rows.filter((r) => r.Energía != null),
    sleep = rows.filter((r) => r.Sueño != null);
  const avg = recorded.length
    ? Math.round(recorded.reduce((a, r) => a + r.Energía!, 0) / recorded.length)
    : null;
  const v = morningEnergy(day()),
    typical = v == null ? null : capacity(s, today, v);
  const charts: PlotSpec[] = [
    {
      title: "Dedicación · horas",
      fields: ["Total"],
      kind: "line",
      color: "#ffda95",
    },
    {
      title: "Estudio y negocio · horas",
      fields: ["Estudio", "Emprendimiento"],
      kind: "line",
    },
    {
      title: "Energía al despertar · %",
      fields: ["Energía"],
      kind: "line",
      limit: 100,
      health: true,
    },
    {
      title: "Sueño · horas",
      fields: ["Sueño"],
      kind: "area",
      color: "#9fcaff",
      health: true,
    },
    {
      title: "Agua · ml",
      fields: ["Agua"],
      kind: "bars",
      target: s.settings.water,
      color: "#8dd6f4",
      whole: true,
      health: true,
    },
    {
      title: "Ánimo · 1 a 5",
      fields: ["Ánimo"],
      kind: "dots",
      color: "#ffd099",
      whole: true,
      health: true,
    },
    {
      title: "Hábitos completados · %",
      fields: ["Hábitos"],
      kind: "area",
      color: "#c3aeff",
      limit: 100,
      health: true,
    },
    {
      title: "Ejercicio · min",
      fields: ["Ejercicio"],
      kind: "bars",
      whole: true,
      health: true,
    },
    {
      title: "Tareas completadas",
      fields: ["Completadas"],
      kind: "bars",
      whole: true,
      color: "#a6caff",
    },
    {
      title: "Logros acumulados del período",
      fields: ["Logros"],
      kind: "step",
      whole: true,
      color: "#f8cf90",
    },
    {
      title: "Segunda mente",
      fields: ["Notas"],
      kind: "bars",
      whole: true,
      color: "#bfa9ff",
    },
  ];
  return (
    <div className="stack">
      {health && (
        <div className="two">
          <Health />
          <div className="stack">
            <Workout />
            <button className="pill" onClick={() => vitals()}>
              Registro diario
            </button>
          </div>
        </div>
      )}
      <div className="row spread wrap">
        <Tabs
          options={["7 días", "30 días", "90 días"]}
          selected={n + " días"}
          on={(x) => set(parseInt(x))}
        />
        <button className="pill" onClick={() => go("Año")}>
          Mapa anual ↗
        </button>
      </div>
      {!health && <Comparison dates={dates} />}
      <div className="stats">
        {[
          [
            "Horas de dedicación",
            totals.some((x) => x.work != null)
              ? +totals.reduce((sum, x) => sum + (x.work ?? 0), 0).toFixed(2) +
                " h"
              : "—",
          ],
          ["Energía media", avg == null ? "—" : avg + " %"],
          [
            "Sueño medio",
            sleep.length
              ? (
                  sleep.reduce((a, r) => a + r.Sueño!, 0) / sleep.length
                ).toFixed(1) + " h"
              : "—",
          ],
          [
            "Días con energía baja",
            recorded.length
              ? recorded.filter((r) => r.Energía! <= 40).length +
                " / " +
                recorded.length
              : "—",
          ],
        ].map(([k, v]) => (
          <Card key={k}>
            <small>{k}</small>
            <h2>{v}</h2>
          </Card>
        ))}
      </div>
      {typical?.median != null && (
        <small>
          Con energía similar sueles dedicar {hours(typical.median)} h. Mediana
          de {typical.count} días activos en los últimos 90 días.
        </small>
      )}
      <div className="two">
        {!health && (
          <>
            <Graph
              title="Páginas leídas por día"
              kind="bars"
              whole
              fields={["Páginas"]}
              rows={rows}
              color="#ffcf9c"
            >
              <div className="row spread wrap readStats">
                <div>
                  <strong>{pageTotal}</strong>{" "}
                  <small>
                    {pageTotal === 1 ? "página" : "páginas"} · {readingDays}{" "}
                    {readingDays === 1 ? "día de lectura" : "días de lectura"}
                  </small>
                </div>
                <button className="light" onClick={() => go("Lecturas")}>
                  Lecturas ↗
                </button>
              </div>
            </Graph>
            <WeeklyChart dates={dates} />
          </>
        )}
        {charts
          .filter((chart) => !health || chart.health)
          .map((chart) => (
            <Graph key={chart.title} {...chart} rows={rows} />
          ))}
        {!health && (
          <Card>
            <Heading title="Distribución del tiempo" />
            <div className="donut">
              <div className="plot">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={
                        time.some((x) => x.value)
                          ? time
                          : [{ name: "Sin registros", value: 1 }]
                      }
                      dataKey="value"
                      innerRadius="60%"
                      outerRadius="93%"
                      stroke="none"
                      paddingAngle={3}
                    >
                      {time.map((r, i) => (
                        <Cell
                          key={r.name}
                          fill={
                            time.some((x) => x.value) ? colors[i] : "#ffffff18"
                          }
                        />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div>
                {time.map((x, i) => (
                  <p key={x.name}>
                    <small style={{ color: colors[i] }}>● {x.name}</small>{" "}
                    {x.value} h
                  </p>
                ))}
              </div>
            </div>
          </Card>
        )}
      </div>
      {!health && (
        <>
          {!s.settings.private && <FinanceGraph y={today.slice(0, 4)} />}
          <List kind="session" title="Sesiones registradas" />
        </>
      )}
    </div>
  );
}

import { compareDays } from "./comparison";
import { Comparison } from "./compare";
import { useState } from "react";
import {
  AreaChart,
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
export function Graph({
  title,
  rows,
  fields,
}: {
  title: string;
  rows: Record<string, any>[];
  fields: string[];
}) {
  const Chart = AreaChart;
  const empty =
    !rows.some((row) => fields.some((k) => row[k] != null)) ||
    (fields.includes("Cobrado") && !rows.some((r) => r.Cobrado || r.Gastos));
  return (
    <Card cls="graph">
      <Heading title={title} />
      <div className="row wrap">
        {fields.map((k, i) => (
          <small key={k} style={{ color: colors[i] }}>
            ● {k}
          </small>
        ))}
      </div>
      <div className="plot">
        <ResponsiveContainer width="100%" height="100%">
          <Chart
            data={rows}
            margin={{ top: 14, right: 8, bottom: 0, left: -18 }}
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
              fontSize="var(--caption)"
              axisLine={false}
              stroke="#cbc6d0"
              tickLine={false}
            />
            <Tooltip {...tooltip} />
            {fields.map((k, i) => (
              <Area
                key={k}
                dataKey={k}
                stroke={colors[i]}
                strokeWidth={2.6}
                animationDuration={630}
                fill={colors[i]}
                fillOpacity={0.12}
                dot={rows.length > 32 ? false : { r: 3 }}
                type="monotone"
              />
            ))}
          </Chart>
        </ResponsiveContainer>
        {empty && <small className="emptyPlot">Aún sin actividad</small>}
      </div>
    </Card>
  );
}
export function FinanceGraph({ y }: { y: string }) {
  return (
    <Graph
      title={"Ingresos · " + y}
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
      Logros: metric(d, 1),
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
  const charts = [
    ["Dedicación · horas", "Total"],
    ["Estudio y negocio · horas", "Estudio", "Emprendimiento"],
    ["Energía al despertar · %", "Energía"],
    ["Sueño · horas", "Sueño"],
    ["Agua · ml", "Agua"],
    ["Ánimo · 1 a 5", "Ánimo"],
    ["Hábitos completados · %", "Hábitos"],
    ["Ejercicio · min", "Ejercicio"],
    ["Tareas completadas", "Completadas"],
    ["Resultados de las estrellas", "Logros"],
    ["Segunda mente", "Notas"],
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
        {charts
          .filter((_, i) => !health || (i >= 2 && i <= 7))
          .map(([title, ...fields]) => (
            <Graph key={title} title={title} fields={fields} rows={rows} />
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

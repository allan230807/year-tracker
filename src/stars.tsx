import { GardenWidget } from "./garden";
import { useState } from "react";
import { motion } from "motion/react";
import { CalendarPlus } from "lucide-react";
import { s, star, branch, today, change, pop, close, go, tab } from "./store";
import {
  names,
  type Evidence,
  seq,
  cash,
  money,
  add,
  mins,
  incomeGoal,
} from "./core";
import { branches, steps, centers } from "./seed";
import { Field, Card, Tabs, Tick, Arrows, sum, summary } from "./ui";
import { editTask } from "./agenda";
import { List, Pipeline, openItem } from "./records";
import { lazy } from "react";
const FinanceGraph = lazy(() =>
  import("./plots").then((m) => ({ default: m.FinanceGraph })),
);
const stepKey = (b: number, i: number) => [star, b, i].join(".");
function getStep(b: number, i: number): Evidence {
  return (
    s.steps[stepKey(b, i)] || {
      title: steps[star][b][i],
      done: false,
      body: "",
      day: "",
    }
  );
}
function EvidenceForm({ b, i }: { b: number; i: number }) {
  const [x, set] = useState(getStep(b, i));
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        change((d) => {
          d.steps[stepKey(b, i)] = { ...x, day: x.done ? x.day || today : "" };
        }, "Submeta guardada");
        close();
      }}
    >
      <Field label="Resultado esperado">
        <input
          required
          value={x.title}
          onChange={(e) => set({ ...x, title: e.target.value })}
        />
      </Field>
      <Field label="Indicador, evidencia y próxima acción">
        <textarea
          rows={5}
          value={x.body}
          onChange={(e) => set({ ...x, body: e.target.value })}
        />
      </Field>
      <label className="row">
        <input
          type="checkbox"
          checked={x.done}
          onChange={(e) => set({ ...x, done: e.target.checked })}
        />{" "}
        Lograda
      </label>
      {x.done && (
        <input
          type="date"
          max={today}
          value={x.day || today}
          onChange={(e) => set({ ...x, day: e.target.value })}
        />
      )}
      <button className="solid">Guardar</button>
    </form>
  );
}
function Tree() {
  const [b, B] = useState(branch >= 0 ? branch : 0),
    [inside, D] = useState(false);
  const group = branches[star],
    list = seq(5).map((i) => getStep(b, i)),
    count = list.filter((r) => r.done).length,
    next = list.find((r) => !r.done);
  const inspect = (i: number) =>
    pop("Submeta · " + group[b], <EvidenceForm b={b} i={i} />);
  const coords = seq(5).map((i) => {
    const a = (i * 2 * Math.PI) / 5;
    return [50 + 36 * Math.sin(a), 52 - 37 * Math.cos(a)];
  });
  return (
    <div className="mapLayout">
      <div className="sky">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          {coords.map(([x, y], i) => (
            <line
              key={i}
              x1={50}
              y1={52}
              x2={x}
              y2={y}
              strokeWidth={i === b ? 0.45 : 0.23}
              stroke="#ffffff99"
            />
          ))}
        </svg>
        <motion.div
          className="coreNode"
          key={inside ? "branch" : "core"}
          initial={{ scale: 0.7 }}
          animate={{ scale: 1 }}
        >
          {inside ? group[b] : centers[star]}
          <small>{inside ? count + " / 5" : summary()[star]}</small>
        </motion.div>
        {coords.map(([x, y], i) => (
          <motion.button
            key={(inside ? "sub" : "root") + i}
            className={
              "node " +
              (inside ? (list[i].done ? "lit" : "") : i === b ? "lit" : "")
            }
            style={{ left: x + "%", top: y + "%" }}
            initial={{ opacity: 0, scale: 0.65 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.04, type: "spring", damping: 22 }}
            onClick={() => (inside ? inspect(i) : B(i))}
          >
            <span>{inside ? list[i].title : group[i]}</span>
            {!inside && (
              <small>
                {seq(5).filter((j) => getStep(i, j).done).length} / 5
              </small>
            )}
          </motion.button>
        ))}
      </div>
      <Card cls="inspector">
        <div className="row spread">
          <h2>{group[b]}</h2>
          <button className="light" onClick={() => D(!inside)}>
            {inside ? "← Volver" : "Explorar rama ↗"}
          </button>
        </div>
        <small>{count} de 5 submetas</small>
        <progress value={count} max={5} />
        {list.map((x, i) => (
          <div key={i} className="row step">
            <Tick
              checked={x.done}
              label={x.title}
              click={() =>
                change(
                  (d) => {
                    d.steps[stepKey(b, i)] = {
                      ...x,
                      done: !x.done,
                      day: x.done ? "" : today,
                    };
                  },
                  x.done ? "Submeta reabierta" : "Submeta lograda",
                )
              }
            />
            <button className="left grow" onClick={() => inspect(i)}>
              {x.title}
              {x.body && <small className="clamp">{x.body}</small>}
            </button>
            <button
              aria-label={"Agendar " + x.title}
              onClick={() =>
                editTask({ goal: star, branch: b, title: x.title })
              }
            >
              <CalendarPlus size={17} />
            </button>
          </div>
        ))}
        <div className="row wrap">
          {s.habits
            .filter((h) => h.goal === star && h.branch === b)
            .map((h) => (
              <button
                className="badge"
                key={h.id}
                onClick={() => go("Hábitos")}
              >
                {h.title} ↗
              </button>
            ))}
        </div>
        <p>
          <small>{next ? "PRÓXIMA ACCIÓN" : "RAMA COMPLETA"}</small>
          {next?.title || "Revisar resultados"}
        </p>
        <div className="row wrap">
          {next && (
            <button
              className="solid"
              onClick={() =>
                editTask({
                  goal: star,
                  branch: b,
                  title: next.title,
                  priority: true,
                })
              }
            >
              Agendar
            </button>
          )}
          <button
            className="pill"
            onClick={() => openItem("note", { goal: star, branch: b })}
          >
            + Nota
          </button>
        </div>
        {s.items
          .filter((x) => x.goal === star && x.branch === b && x.kind === "note")
          .map((x) => (
            <button
              key={x.id}
              className="light full"
              onClick={() => openItem("note", x)}
            >
              {x.title} ↗
            </button>
          ))}
      </Card>
    </div>
  );
}
export function Stats({ data }: { data: Record<string, string | number> }) {
  return (
    <div className="stats">
      {Object.entries(data).map(([k, v]) => (
        <Card key={k}>
          <small>{k}</small>
          <h2>{v}</h2>
        </Card>
      ))}
    </div>
  );
}
function Finance() {
  const [month, M] = useState(today.slice(0, 7));
  const rows = s.items.filter(
    (x) => x.kind === "money" && x.day.startsWith(month),
  );
  const annual = seq(12).map((i) =>
    money(s, month.slice(0, 4) + "-" + String(i + 1).padStart(2, "0")),
  );
  const total = money(s, month),
    expenses = sum(rows.filter((i) => i.status === "Gasto"));
  const hours = rows.reduce((a, x) => a + x.n, 0),
    achieved = incomeGoal(s, month.slice(0, 4)) === 2;
  const show = (x: number) => (s.settings.private ? "•••" : cash(x));
  return (
    <>
      <div className="row spread wrap">
        <input
          className="pick"
          type="month"
          value={month}
          onChange={(e) => e.target.value && M(e.target.value)}
        />
        <b>
          {achieved
            ? "✓ Meta anual lograda"
            : total >= 1000
              ? "Un mes logrado"
              : "Dos meses seguidos de US$1.000"}
        </b>
      </div>
      <Stats
        data={{
          Cobrado: show(total),
          Neto: show(total - expenses),
          "Por cobrar": show(sum(rows.filter((i) => i.status === "Facturado"))),
          Acordado: show(sum(rows.filter((i) => i.status === "Acordado"))),
          "Acumulado anual": show(annual.reduce((a, b) => a + b, 0)),
          Gastos: show(expenses),
          "Bruto / hora": hours ? show(total / hours) : "—",
          Horas: hours,
        }}
      />
      {!s.settings.private && <FinanceGraph y={month.slice(0, 4)} />}
      <List title="Historial de movimientos" kind="money" />
    </>
  );
}
function Business() {
  const leads = s.items.filter((i) => i.kind === "lead");
  const clients = leads.filter((i) =>
    ["Cliente", "Renovación"].includes(i.status),
  );
  const renew = s.items.filter(
    (x) => x.kind === "money" && x.status === "Renovación" && x.value > 0,
  );
  return (
    <>
      <Stats
        data={{
          Prospectos: leads.length,
          "Clientes activos": clients.length,
          "Mensualidad activa": s.settings.private ? "•••" : cash(sum(clients)),
          Renovaciones: renew.length,
        }}
      />
      <Pipeline kind="lead" />
      <List kind="lead" title="Directorio" />
      <List
        kind="money"
        goal={1}
        title="Pagos · compartidos con Independencia"
      />
    </>
  );
}
import { University } from "./campus";
export function Stars() {
  const options = [
    "Mapa",
    ...[
      ["Finanzas", "Candidaturas"],
      ["Clientes", "Experimentos"],
      ["Semestre", "Recuerdos"],
      ["Academia", "Beneficios"],
    ][star],
    "Sesiones",
  ];
  const [view, V] = useState(tab || "Mapa");
  const y = "2027";
  const training = s.items.filter((i) => i.kind === "training");
  return (
    <div className="stack">
      <div className="row wrap spread">
        <Tabs options={options} selected={view} on={V} />
        <Arrows on={(n) => go("Estrellas", (star + 4 + n) % 4)}>
          Estrella {star + 1} de 4
        </Arrows>
      </div>
      {view === "Mapa" ? (
        <>
          <GardenWidget goal={star} />
          <Tree />
        </>
      ) : view === "Finanzas" ? (
        <Finance />
      ) : view === "Candidaturas" ? (
        <>
          <Pipeline kind="job" />
          <List title="Seguimiento de empleo" kind="job" />
        </>
      ) : view === "Clientes" ? (
        <Business />
      ) : view === "Experimentos" ? (
        <List kind="experiment" title="Laboratorio de negocios" />
      ) : view === "Semestre" ? (
        <University />
      ) : view === "Recuerdos" ? (
        <List
          kind="note"
          title="Vida universitaria"
          goal={2}
          stage="Recuerdo"
        />
      ) : view === "Academia" ? (
        <>
          <Stats
            data={{
              "Pruebas de dominio":
                seq(5).filter((b) => seq(5).every((i) => getStep(b, i).done))
                  .length + " / 5",
              Acreditadas:
                new Set(
                  training
                    .filter((i) => i.status === "Acreditada")
                    .map((i) => i.title.trim().toLowerCase()),
                ).size + " / 4",
              Horas:
                (
                  seq(366)
                    .map((i) => add(y + "-01-01", i))
                    .filter((d) => d.startsWith(y) && d <= today)
                    .reduce((v, d) => v + mins(s, d, 3), 0) / 60
                ).toFixed(1) + " / 180",
              Coste: cash(sum(training)),
            }}
          />
          <List kind="training" title="Cursos y certificaciones" />
        </>
      ) : view === "Beneficios" ? (
        <List kind="benefit" title="Beneficios estudiantiles" />
      ) : (
        <List title="Sesiones adicionales" kind="session" goal={star} />
      )}
      <div className="row wrap">
        {names.map((name, i) => (
          <button
            key={i}
            className={"pill " + (star === i ? "active" : "")}
            onClick={() => {
              go("Estrellas", i);
              V("Mapa");
            }}
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}

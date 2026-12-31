import { useEffect, useState, lazy, Suspense } from "react";
import { Play, Square, Plus } from "lucide-react";
import { s, today, change, go } from "./store";
import { add, seq, mins, fmt, hours, names, pad } from "./core";
import { item } from "./seed";
import { openItem } from "./records";
import { Card, Heading } from "./ui";
const Plot = lazy(() => import("./plots").then((m) => ({ default: m.Graph })));
function Stopwatch({ start }: { start: number }) {
  const [now, N] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => N(Date.now()), 500);
    return () => clearInterval(id);
  }, []);
  const secs = Math.max(0, Math.floor((now - start) / 1000));
  return (
    <strong aria-label="Cronómetro" className="chrono">
      {Math.floor(secs / 3600)}:{pad(Math.floor(secs / 60) % 60)}:
      {pad(secs % 60)}
    </strong>
  );
}
export function Focus() {
  const [selected, G] = useState(2),
    [topic, T] = useState("");
  const timer = s.timer,
    goal = timer?.goal ?? selected;
  const rows = seq(7).map((i) => {
    const day = add(today, i - 6);
    return {
      label: fmt(day, { weekday: "short" }),
      Horas: hours(mins(s, day)),
    };
  });
  function stop() {
    if (!timer) return;
    const end = Date.now();
    change((d) => {
      let begin = timer.start;
      while (begin < end) {
        const day = new Date(begin),
          next = new Date(begin);
        next.setHours(24, 0, 0, 0);
        const limit = Math.min(end, next.valueOf()),
          elapsed = Math.floor((limit - begin) / 1000);
        if (elapsed > 0)
          d.items.unshift({
            ...item("session", timer.title, timer.goal),
            day: [
              day.getFullYear(),
              pad(day.getMonth() + 1),
              pad(day.getDate()),
            ].join("-"),
            value: elapsed / 60,
          });
        begin = limit;
      }
      delete d.timer;
    }, "Sesión terminada");
    T("");
  }
  return (
    <div className="two focusBlock">
      <Card cls="timer">
        <Heading title="Dedicación">
          <button className="light" onClick={() => go("Gráficos")}>
            Gráficos ↗
          </button>
        </Heading>
        <div className="row spread">
          <h2>
            {hours(mins(s, today, goal)).toLocaleString("es-ES")} h{" "}
            <small>hoy · {names[goal]}</small>
          </h2>
          {timer && <Stopwatch start={timer.start} />}
        </div>
        <select
          disabled={!!timer}
          aria-label="Área de dedicación"
          value={goal}
          onChange={(e) => G(+e.target.value)}
        >
          {[2, 1, 3, 0].map((g) => (
            <option key={g} value={g}>
              {names[g]}
            </option>
          ))}
        </select>
        <input
          placeholder="Tema o proyecto"
          aria-label="Tema o proyecto"
          value={timer?.title ?? topic}
          disabled={!!timer}
          onChange={(e) => T(e.target.value)}
        />
        <div className="row wrap">
          {timer ? (
            <button className="solid" onClick={stop}>
              <Square size={14} />
              Terminar
            </button>
          ) : (
            <button
              className="solid"
              onClick={() =>
                change((d) => {
                  d.timer = {
                    goal,
                    title: topic.trim() || names[goal],
                    start: Date.now(),
                    day: today,
                  };
                }, "Cronómetro en marcha")
              }
            >
              <Play size={15} />
              Iniciar sesión
            </button>
          )}
          <button
            className="pill"
            onClick={() =>
              openItem("session", { goal, title: topic.trim() || names[goal] })
            }
          >
            <Plus size={15} />
            Añadir tiempo
          </button>
        </div>
      </Card>
      <Suspense fallback={<Card>Horas de los últimos 7 días</Card>}>
        <Plot
          title="Estudio y negocio · 7 días"
          fields={["Horas"]}
          rows={rows}
        />
      </Suspense>
    </div>
  );
}

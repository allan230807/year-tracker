import { useEffect, useState, type CSSProperties } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Plus,
  Settings2,
} from "lucide-react";
import { change, close, go, pop, s, star, today } from "./store";
import { duration, names } from "./core";
import { growth, trees, stages } from "./growth";
import { openItem } from "./records";
import { useSwipe } from "./swipe";
import { Field } from "./ui";

type Plant = ReturnType<typeof growth>;
const tint = (g: Plant) => ({ "--leaf": g.tree.tint }) as CSSProperties;
const time = (g: Plant) => duration(Math.round(g.minutes));
function PlantArt({ g, mini = false }: { g: Plant; mini?: boolean }) {
  return (
    <span className="plantArt" aria-hidden="true">
      <span className="lunar" />
      <img
        src={"/assets/" + g.tree.art + g.stage + ".webp"}
        draggable={false}
        alt=""
        style={{
          width:
            (mini ? 87 + 13 * g.ratio : 78 + 22 * Math.sqrt(g.ratio)) + "%",
        }}
      />
    </span>
  );
}
function GrowthBar({ g }: { g: Plant }) {
  return (
    <span
      className="plantMeter"
      role="progressbar"
      aria-label="Crecimiento"
      aria-valuenow={g.percent}
    >
      <span style={{ width: g.percent + "%" }} />
    </span>
  );
}
export function GardenWidget({ goal }: { goal?: number }) {
  const [index, I] = useState(0);
  useEffect(() => {
    if (goal != null) return;
    const timer = setInterval(() => I((i) => (i + 1) % trees.length), 40000);
    return () => clearInterval(timer);
  }, [goal]);
  const g = growth(s, goal ?? trees[index].goal, today);
  return (
    <button
      className="glass bonsaiWidget"
      style={tint(g)}
      onClick={() => go("Mi jardín", g.tree.goal)}
    >
      <AnimatePresence initial={false} mode="wait">
        <motion.span
          key={g.tree.art}
          className="widgetInner"
          initial={{ opacity: 0, x: 8 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -8 }}
          transition={{ duration: 0.32 }}
        >
          <span className="plantLabel">
            <small>
              Mi jardín <ArrowUpRight size={14} />
            </small>
            <strong>{g.tree.name}</strong>
            <span>
              {time(g)} · {stages[g.stage]}
            </span>
            <GrowthBar g={g} />
          </span>
          <PlantArt g={g} mini />
        </motion.span>
      </AnimatePresence>
    </button>
  );
}
function EditTarget({ g }: { g: Plant }) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const hours = Number(new FormData(e.currentTarget).get("hours"));
        change((d) => {
          (d.settings.treeHours ??= {})[g.tree.goal] = hours;
        }, "Objetivo del bonsái actualizado");
        close();
      }}
    >
      <Field label={"Horas para completar el crecimiento de " + g.tree.name}>
        <input
          defaultValue={g.target}
          required
          type="number"
          inputMode="numeric"
          min={1}
          max={8760}
          name="hours"
        />
      </Field>
      <small>
        Este ajuste solo cambia la escala del árbol. Conservas todas las horas
        registradas.
      </small>
      <button className="solid">Guardar objetivo</button>
    </form>
  );
}
export function Garden() {
  const [index, I] = useState(
    Math.max(
      0,
      trees.findIndex((t) => t.goal === star),
    ),
  );
  const shift = (n: number) => I((i) => (i + n + trees.length) % trees.length);
  const swipe = useSwipe(shift);
  const g = growth(s, trees[index].goal, today),
    { tree } = g;
  return (
    <div className="stack garden" style={tint(g)}>
      <div className="glass gallery">
        <div className="specimen" {...swipe}>
          <div className="row spread">
            <span className="plate">Nº 0{index + 1} / 04</span>
            <span>{tree.latin}</span>
          </div>
          <div className="plantStage">
            <button
              className="round"
              aria-label="Bonsái anterior"
              onClick={() => shift(-1)}
            >
              <ChevronLeft />
            </button>
            <motion.div
              className="plantFrame"
              key={tree.art + g.stage}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
            >
              <PlantArt g={g} />
            </motion.div>
            <button
              className="round"
              aria-label="Bonsái siguiente"
              onClick={() => shift(1)}
            >
              <ChevronRight />
            </button>
          </div>
          <div className="treeChoices">
            {trees.map((t, i) => (
              <button
                key={i}
                aria-label={t.name}
                aria-pressed={index === i}
                onClick={() => I(i)}
              >
                <img
                  alt=""
                  src={
                    "/assets/" +
                    t.art +
                    growth(s, t.goal, today).stage +
                    ".webp"
                  }
                />
              </button>
            ))}
          </div>
        </div>
        <div className="plantInfo">
          <small>{tree.species} · 2027</small>
          <h2>{tree.name}</h2>
          <div className="row spread">
            <b>{stages[g.stage]}</b>
            <b>{g.percent.toLocaleString("es-ES")} %</b>
          </div>
          <GrowthBar g={g} />
          <div className="row spread">
            <span>
              {time(g)} de {g.target} h
            </span>
            <button
              className="round"
              aria-label="Ajustar objetivo anual"
              onClick={() => pop("Objetivo anual", <EditTarget g={g} />)}
            >
              <Settings2 size={17} />
            </button>
          </div>
          <p>
            {tree.goal === 2
              ? "Tu arce crece con cada sesión de estudio registrada en Universidad."
              : "Cada sesión de " +
                names[tree.goal] +
                " alimenta este árbol."}{" "}
            {tree.weight > 0 && (
              <>
                Cada {tree.bonus} aporta el equivalente a {tree.weight} h de
                crecimiento, hasta el 35 %. <br />
                Bonificaciones obtenidas · {g.results}
              </>
            )}
          </p>
          <div className="row wrap">
            <button
              className="solid"
              onClick={() =>
                openItem("session", {
                  goal: tree.goal,
                  title: names[tree.goal],
                })
              }
            >
              <Plus size={16} /> Añadir tiempo
            </button>
            <button
              className="pill"
              onClick={() =>
                tree.goal === 2 ? go("Universidad") : go("Estrellas", tree.goal)
              }
            >
              Ver meta <ArrowUpRight size={15} />
            </button>
          </div>
        </div>
      </div>
      <div className="row spread wrap">
        <small>Ramificación al 25 % · Madurez al 75 %</small>
        <button className="pill" onClick={() => go("Hoy")}>
          Volver a Hoy
        </button>
      </div>
    </div>
  );
}

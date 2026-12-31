import { useEffect, useState, useRef, type CSSProperties } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Plus,
  Settings2,
} from "lucide-react";
import { change, close, go, pop, s, star, today } from "./store";
import { duration, names } from "./core";
import { Breeze } from "./breeze";
import "./foliage.css";
import {
  growth,
  trees,
  stages,
  artSrc,
  milestones,
  plantWidth,
} from "./growth";
import { openItem } from "./records";
import { useSwipe } from "./swipe";
import { Field } from "./ui";

type Plant = ReturnType<typeof growth>;
const tint = (g: Plant) => ({ "--leaf": g.tree.tint }) as CSSProperties;
const time = (g: Plant) => duration(Math.round(g.minutes));
function PlantArt({
  g,
  mini = false,
  stage = g.stage,
}: {
  g: Plant;
  mini?: boolean;
  stage?: number;
}) {
  const image = useRef<HTMLImageElement>(null);
  const [gust, stir] = useState(0);
  const reduced = useReducedMotion() || s.settings.reduce;
  const percent = stage === g.stage ? g.ratio : milestones[stage] / 100;
  const size = plantWidth(g.tree.art, stage, percent);
  const lift = [26, 22, 18, 16, 14, 12, 10, 9, 8, 7, 6, 4, 3][stage];
  const description = g.tree.species + " · " + stages[stage];
  const art = (
    <span
      className="plantArt"
      style={{ "--lift": lift + "%" } as CSSProperties}
    >
      <span className="lunar" />
      <span className="treeImage" style={{ width: size + "%" }}>
        <img
          alt={mini ? "" : description}
          key={stage}
          ref={image}
          src={artSrc(g.tree.art, stage)}
          draggable={false}
        />
        {!reduced && (
          <Breeze
            art={g.tree.art}
            image={image}
            stage={stage}
            mini={mini}
            gust={gust}
          />
        )}
      </span>
    </span>
  );
  if (mini || reduced) return art;
  return (
    <button
      className="gust"
      onClick={() => stir((n) => n + 1)}
      aria-label={"Soplar sobre el bonsái · " + description}
    >
      {art}
    </button>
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
  const quiet = useReducedMotion() || s.settings.reduce;
  const [index, I] = useState(
    Math.max(
      0,
      trees.findIndex((t) => t.goal === star),
    ),
  );
  const [sample, preview] = useState<number | null>(null);
  const select = (i: number) => {
    preview(null);
    I(i);
  };
  const shift = (n: number) =>
    select((index + n + trees.length) % trees.length);
  const swipe = useSwipe(shift);
  const g = growth(s, trees[index].goal, today),
    { tree } = g;
  const stage = sample ?? g.stage;
  const isPreview = stage !== g.stage;
  return (
    <div className="stack garden" style={tint(g)}>
      <div className="glass gallery">
        <div className="specimen">
          <div {...swipe}>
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
                key={tree.art}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
              >
                <PlantArt g={g} stage={stage} />
              </motion.div>
              <button
                className="round"
                aria-label="Bonsái siguiente"
                onClick={() => shift(1)}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
          <div className="treeChoices">
            {trees.map((t, i) => (
              <button
                key={i}
                aria-label={t.name}
                aria-pressed={index === i}
                onClick={() => select(i)}
              >
                <img
                  alt=""
                  src={artSrc(t.art, growth(s, t.goal, today).stage)}
                />
              </button>
            ))}
          </div>
          <div className="stageExplorer">
            <div className="row spread">
              <span aria-live="polite">
                {isPreview ? "Vista previa" : "Etapa actual"} · {stage + 1}/
                {stages.length}
              </span>
              {isPreview ? (
                <button onClick={() => preview(null)}>Mi árbol ↩</button>
              ) : (
                <small>
                  {g.toNext
                    ? "Faltan " +
                      (g.toNext < 60 ? g.toNext + " min" : duration(g.toNext))
                    : "Meta alcanzada"}
                </small>
              )}
            </div>
            <div className="stageRail">
              {stages.map((name, i) => (
                <span
                  key={name}
                  className={
                    i === stage ? "cursor" : i <= g.stage ? "reached" : ""
                  }
                />
              ))}
              <input
                type="range"
                aria-label="Explorar etapas del bonsái"
                min={0}
                max={stages.length - 1}
                value={stage}
                aria-valuetext={
                  stages[stage] + ", " + (stage + 1) + " de " + stages.length
                }
                onChange={(e) =>
                  preview(
                    +e.currentTarget.value === g.stage
                      ? null
                      : +e.currentTarget.value,
                  )
                }
              />
            </div>
            <div className="row spread">
              <strong>{stages[stage]}</strong>
              <small>
                Desde el {milestones[stage].toLocaleString("es-ES")} %
              </small>
            </div>
          </div>
        </div>
        <div className="plantInfo">
          <small>{tree.species} · 2027</small>
          <h2>{tree.name}</h2>
          <div className="row spread">
            <b>Mi progreso · {stages[g.stage]}</b>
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
        <small>
          Explora las etapas sin cambiar tu progreso.
          {!quiet && " Toca el árbol para crear una ráfaga."}
        </small>
        <button className="pill" onClick={() => go("Hoy")}>
          Volver a Hoy
        </button>
      </div>
    </div>
  );
}

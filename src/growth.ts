import type { State } from "./core.ts";
export const trees = [
  {
    goal: 2,
    name: "Uni",
    species: "Arce japonés",
    latin: "Acer palmatum",
    art: "arce",
    tint: "#ff8f8a",
    hours: 320,
    bonus: "",
    weight: 0,
  },
  {
    goal: 3,
    name: "Formación",
    species: "Cerezo japonés",
    latin: "Prunus serrulata",
    art: "sakura",
    tint: "#ffc1d7",
    hours: 150,
    bonus: "curso completado o acreditado",
    weight: 10,
  },
  {
    goal: 1,
    name: "Emprendimiento",
    species: "Pino negro",
    latin: "Pinus thunbergii",
    art: "pino",
    tint: "#a2c4da",
    hours: 200,
    bonus: "cliente activo o renovado",
    weight: 12,
  },
  {
    goal: 0,
    name: "Independencia",
    species: "Ginkgo dorado",
    latin: "Ginkgo biloba",
    art: "ginkgo",
    tint: "#ffce86",
    hours: 200,
    bonus: "mes con ingresos cobrados",
    weight: 5,
  },
];
export const stages = ["Brote", "Ramificación", "Madurez"];
export function growth(s: State, goal: number, now: string) {
  const tree = trees.find((t) => t.goal === goal)!;
  const until = now < "2027-12-31" ? now : "2027-12-31";
  const records = s.items.filter(
    (x) => x.day >= "2026-12-31" && x.day <= until,
  );
  const minutes = records
    .filter((x) => x.kind === "session" && x.goal === goal)
    .reduce((sum, x) => sum + Math.max(x.value, 0), 0);
  const results =
    goal === 3
      ? s.items.filter(
          (x) =>
            x.kind === "training" &&
            x.day <= until &&
            ["Completada", "Acreditada"].includes(x.status),
        ).length
      : goal === 1
        ? s.items.filter(
            (x) =>
              x.kind === "lead" &&
              x.day <= until &&
              ["Cliente", "Renovación"].includes(x.status),
          ).length
        : goal === 0
          ? new Set(
              records
                .filter(
                  (x) =>
                    x.kind === "money" &&
                    x.value > 0 &&
                    ["Cobrado", "Mensualidad", "Renovación"].includes(x.status),
                )
                .map((x) => x.day.slice(0, 7)),
            ).size
          : 0;
  const target = s.settings.treeHours?.[goal] || tree.hours;
  const ratio = Math.min(
    1,
    minutes / (60 * target) + Math.min(0.35, (results * tree.weight) / target),
  );
  const stage = ratio >= 0.75 ? 2 : ratio >= 0.25 ? 1 : 0;
  return {
    tree,
    minutes,
    results,
    target,
    ratio,
    stage,
    percent: Math.floor(ratio * 1000) / 10,
  };
}

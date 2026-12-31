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
// Percentage of the personal target. Early stages make the first sessions visible.
export const milestones = [
  0, 0.25, 1, 2, 4, 7, 12, 20, 32, 46, 62, 80, 100,
] as const;
export const stages = [
  "Brote",
  "Primeras hojas",
  "Tallo joven",
  "Primera rama",
  "Ramas nuevas",
  "Árbol joven",
  "Copa abierta",
  "Ramificación",
  "Tronco firme",
  "Copa amplia",
  "Follaje denso",
  "Madurez",
  "Plenitud",
] as const;
export function stageAt(ratio: number) {
  return Math.max(
    0,
    milestones.findLastIndex((p) => ratio + 1e-10 >= p / 100),
  );
}
export function artSrc(art: string, stage: number) {
  // Keep the three original WebPs and their URLs immutable for existing devices.
  const frame = [3, 4, 5, 6, 7, 8, 0, 9, 10, 11, 1, 12, 2][stage];
  return "/assets/" + art + frame + ".webp";
}

// Compensate for transparent margins in each photograph. A stage always
// occupies a little more vertical space than the one before it.
const widths: Record<string, number[]> = {
  arce: [98, 96, 92, 91, 88, 85, 82, 95, 90, 89, 93, 98, 100],
  pino: [98, 94, 87, 89, 87, 86, 80, 90, 91, 85, 96, 92, 100],
  ginkgo: [98, 93, 88, 87, 91, 81, 78, 86, 87, 85, 89, 95, 100],
  sakura: [95, 88, 78, 84, 79, 77, 76, 84, 84, 81, 92, 90, 100],
};
export function plantWidth(art: string, stage: number, ratio: number) {
  const from = milestones[stage],
    to = milestones[stage + 1] ?? from;
  const partial =
    to > from
      ? Math.min(1, Math.max(0, (ratio * 100 - from) / (to - from)))
      : 0;
  return widths[art][stage] + partial;
}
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
  const stage = stageAt(ratio);
  const next = milestones[stage + 1];
  const toNext =
    next == null
      ? 0
      : Math.max(1, Math.ceil((next / 100 - ratio) * target * 60 - 1e-8));
  return {
    tree,
    minutes,
    results,
    target,
    ratio,
    stage,
    toNext,
    percent: Math.floor(ratio * 10000 + 1e-7) / 100,
  };
}

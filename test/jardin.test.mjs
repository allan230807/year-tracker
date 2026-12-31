import test from "node:test";
import assert from "node:assert/strict";
import { seed, item } from "../src/seed.ts";
import { monthDays, shiftMonth, calendarFor } from "../src/calendar.ts";
import { wd, add, mins } from "../src/core.ts";
import {
  growth,
  trees,
  artSrc,
  stageAt,
  stages,
  milestones,
} from "../src/growth.ts";
import { existsSync } from "node:fs";

test("El mes no salta febrero al avanzar desde el 31", () => {
  assert.equal(shiftMonth("2026-12-31", 1), "2027-01-31");
  assert.equal(shiftMonth("2027-01-31", 1), "2027-02-28");
  assert.equal(shiftMonth("2028-03-31", -1), "2028-02-29");
  for (const start of [0, 6])
    for (let m = 0; m < 12; m++) {
      const d = shiftMonth("2027-01-01", m),
        days = monthDays(d, start);
      assert.equal(days.length % 7, 0);
      assert.equal(wd(days[0]), start);
      assert.ok(days.includes(d) && days.includes(add(shiftMonth(d, 1), -1)));
      assert.equal(days.at(-1), add(days[0], days.length - 1));
    }
});
test("La evaluación tentativa aparece una vez y no oculta el bloque de estudio", () => {
  const s = seed(),
    day = "2027-01-26";
  const x = { ...item("exam", "Parcial", 2, "Fecha tentativa"), day };
  const y = { ...item("exam", "Otro", 2, "Sin fecha"), day: "" };
  s.items.push(x, y);
  const session = { day, title: "Estudiar", fixed: false, note: x.id, goal: 2 };
  s.tasks.push(session);
  assert.deepEqual(calendarFor(s).pending, [y]);
  assert.deepEqual(calendarFor(s).events.get(day), [x]);
  x.status = "Pendiente";
  s.tasks.push({ ...session, title: x.title, fixed: true, examBlock: true });
  assert.deepEqual(calendarFor(s).activities, [session]);
  assert.deepEqual(calendarFor(s).events.get(day), [x]);
  x.day = add(day, 7);
  assert.equal(calendarFor(s).events.has(day), false);
  assert.deepEqual(calendarFor(s).events.get(x.day), [x]);
});
test("Cada especie tiene trece etapas y solo crece con sus propias sesiones reales", () => {
  const now = "2027-03-25";
  for (const tree of trees) {
    const g = tree.goal,
      s = seed();
    for (let n = 0; n < 13; n++)
      assert.ok(existsSync("public/assets/" + tree.art + n + ".webp"));
    s.settings.treeHours = { [g]: 4 };
    s.tasks.push({ day: now, done: true, goal: g, min: 180 });
    s.items.push(
      { ...item("session", "Otra", (g + 1) % 4), day: now, value: 60 },
      { ...item("session", "Futura", g), day: add(now, 2), value: 120 },
    );
    assert.equal(growth(s, g, now).ratio, 0);
    for (let i = 1; i <= 5; i++) {
      s.items.push({ ...item("session", "Proyecto", g), day: now, value: 60 });
      assert.equal(growth(s, g, now).stage, [7, 9, 10, 12, 12][i - 1]);
      assert.equal(growth(s, g, now).percent, Math.min(100, i * 25));
    }
  }
});
test("Los resultados aportan crecimiento sin sumar sesiones ficticias", () => {
  const s = seed(),
    day = "2027-01-18";
  const extra = (k, g, status) => ({
    ...item(k, k, g, status),
    day,
    value: 150,
  });
  s.items.push(
    extra("training", 3, "Completada"),
    extra("training", 3, "Acreditada"),
    extra("training", 3, "En curso"),
    extra("lead", 1, "Renovación"),
    extra("money", 0, "Cobrado"),
    extra("money", 0, "Mensualidad"),
  );
  assert.deepEqual(
    [0, 1, 2, 3].map((g) => growth(s, g, day).results),
    [1, 1, 0, 2],
  );
  assert.equal(mins(s, day), 0);
  s.settings.treeHours = { 3: 1 };
  assert.equal(growth(s, 3, day).percent, 35);
  assert.equal(growth(s, 3, day).minutes, 0);
});

test("Cada umbral abre una etapa y una imagen propia sin cambiar los datos", () => {
  assert.equal(stages.length, 13);
  for (const tree of trees) {
    const photos = new Set();
    for (const [i, p] of milestones.entries()) {
      assert.equal(stageAt(p / 100), i);
      if (i) assert.equal(stageAt(p / 100 - 1e-6), i - 1);
      const src = artSrc(tree.art, i);
      assert.ok(existsSync("public" + src));
      photos.add(src);
    }
    assert.equal(photos.size, 13);
  }
  const s = seed(),
    day = "2027-01-10";
  const saved = JSON.stringify(s);
  assert.equal(growth(s, 2, day).toNext, 48);
  assert.equal(JSON.stringify(s), saved);
  s.items.push({ ...item("session", "Uni", 2), day, value: 48 });
  assert.equal(growth(s, 2, day).stage, 1);
  assert.equal(growth(s, 2, day).toNext, 144);
});

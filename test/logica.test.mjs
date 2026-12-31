import test from "node:test";
import assert from "node:assert/strict";
import { seed, item, steps } from "../src/seed.ts";
import {
  capacity,
  parse,
  planned,
  incomeGoal,
  mins,
  money,
  due,
  add,
  lighten,
} from "../src/core.ts";

const now = "2027-03-20";
test("Las cuatro estrellas tienen cinco ramas y cinco pasos por rama", () => {
  assert.equal(steps.length, 4);
  assert.ok(
    steps.every(
      (tree) =>
        tree.length === 5 &&
        tree.every((b) => b.length === 5 && b.every(Boolean)),
    ),
  );
});
test("La semana distingue el día seleccionado de hoy, mañana y pasado mañana", () => {
  const other = "2027-03-25";
  assert.equal(parse("leer", other, now).day, other);
  assert.equal(parse("leer mañana 3 pm", other, now).day, "2027-03-21");
  assert.equal(parse("leer hoy", other, now).day, now);
  assert.equal(parse("leer pasado mañana", other, now).day, "2027-03-22");
});
test("Estiramiento y lectura diarios sobreviven a energía baja y modo parciales", () => {
  const state = seed();
  state.settings.exam = true;
  for (const h of state.habits) h.start = now;
  state.tasks = [parse("Enviar CV", now), parse("Cita 4pm", now)];
  const before = planned(state, now);
  lighten(state.tasks, now, 0);
  assert.equal(planned(state, now), before - 30);
  for (let i = 0; i < 7; i++)
    assert.deepEqual(
      due(state, add(now, i))
        .slice(0, 2)
        .map((h) => h.title),
      ["Estirarme", "Leer"],
    );
});
test("Ingresos brutos, facturas, pagos recurrentes y meses consecutivos", () => {
  const s = seed();
  const payment = (day, value, status) => ({
    ...item("money", "Pago", 1, status),
    day,
    value,
  });
  s.items.push(
    payment("2027-01-01", 1000, "Cobrado"),
    payment("2027-02-02", 1000, "Facturado"),
    payment("2027-03-01", 1200, "Mensualidad"),
    payment("2027-03-01", 300, "Gasto"),
    payment("2026-12-30", 1200, "Cobrado"),
  );
  assert.equal(money(s, "2027-02"), 0);
  assert.equal(incomeGoal(s), 1);
  s.items.push(payment("2027-02-03", 1000, "Renovación"));
  assert.equal(incomeGoal(s), 2);
  assert.equal(money(s, "2027-03"), 1200);
});
test("Estimación por energía usa solo días anteriores con minutos y tres muestras como mínimo", () => {
  const s = seed();
  for (const [i, min] of [15, 120, 50, 70, 220].entries()) {
    const day = add(now, -i);
    s.days[day] = { energyAM: i === 1 ? 90 : 15 };
    if (i === 4) assert.equal(capacity(s, now, 10).median, null);
    s.items.push({ ...item("session", "Estudio", 2), value: min, day });
  }
  assert.equal(mins(s, now), 15);
  assert.deepEqual(capacity(s, now, 10), { median: 70, count: 3 });
});
test("La energía alta conserva el plan y las fechas sin hueco se informan", () => {
  const tasks = [
    parse("Revisar 3pm", now),
    { ...parse("Clase mañana 12am", now), min: 1440 },
    { ...parse("Clase pasado mañana 12am", now), min: 1440 },
  ];
  assert.equal(lighten(tasks, now, 80).moved.length, 0);
  assert.equal(lighten(tasks, now, 5).skipped, 1);
  assert.equal(tasks[0].day, now);
});

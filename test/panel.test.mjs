import test from "node:test";
import assert from "node:assert/strict";
import { seed, item } from "../src/seed.ts";
import {
  academicStats,
  mins,
  forecast,
  parse,
  iso,
  hours,
} from "../src/core.ts";

test("Un hábito o una reserva completada no suma horas y las sesiones se cuentan una vez", () => {
  const s = seed(),
    d = "2027-01-01";
  assert.ok(s.habits.some((x) => x.title === "Orar" && x.days.length === 7));
  assert.ok(!s.habits.some((x) => /vacantes|prospectos/i.test(x.title)));
  s.days[d] = { checks: s.habits.map((x) => x.id) };
  s.tasks.push({ ...parse("Estudiar 45 min", d), goal: 2, done: true });
  assert.equal(mins(s, d), 0);
  for (const [goal, value] of [
    [-1, 10],
    [0, 20],
    [1, 30],
    [2, 45],
    [3, 15],
    [4, 60],
  ])
    s.items.push({ ...item("session", "Sesión", goal), value, day: d });
  assert.equal(hours(mins(s, d)), 1.5);
  assert.equal(hours(mins(s, d, 1)), 0.5);
});
test("La previsualización de energía reacciona sin alterar la agenda hasta confirmar", () => {
  const s = seed(),
    d = iso();
  s.tasks = ["Clase 9am", "Informe #prioridad", "Prospectar 4pm"].map((t) =>
    parse(t, d),
  );
  const original = structuredClone(s.tasks);
  assert.equal(forecast(s, d, 41).length, 0);
  assert.deepEqual(
    forecast(s, d, 40).map((t) => t.title),
    ["Prospectar"],
  );
  assert.equal(forecast(s, d, 20).length, 2);
  assert.deepEqual(s.tasks, original);
  s.settings.auto = false;
  assert.deepEqual(forecast(s, d, 0), []);
});
test("El GPA pondera créditos, admite cero y excluye cursos sin nota final", () => {
  const course = (final, value, status) => ({
    ...item("course", "Materia", 2, status),
    final,
    value,
  });
  assert.deepEqual(
    academicStats([
      course(16, 4, "Aprobada"),
      course(10, 2, "Aprobada"),
      course(0, 1, "Reprobada"),
      course(undefined, 4, "Pendiente"),
    ]),
    { avg: 12, gpa: 2.4, credits: 7, passed: 6 },
  );
  assert.equal(academicStats([]).avg, null);
});
test("La captura muestra la duración solo cuando se ha indicado", () => {
  assert.equal(parse("Leer mañana 3 pm", iso()).implicit, true);
  assert.equal(parse("Leer mañana 3 pm 20 min", iso()).implicit, false);
});

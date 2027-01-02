import { test } from "node:test";
import assert from "node:assert/strict";
import { seed, item } from "../src/seed.ts";
import {
  energyAt,
  forecast,
  mins,
  weekKey,
  parse,
  START,
} from "../src/core.ts";
import { growth } from "../src/growth.ts";

const eve = "2026-12-31";
test("La primera semana empieza el día 1 y respeta el lunes o domingo elegido", () => {
  for (const start of [0, 6]) {
    assert.equal(weekKey(START, start), START);
    assert.equal(weekKey("2027-01-02", start), START);
    assert.equal(
      weekKey("2027-01-03", start),
      start === 0 ? START : "2027-01-03",
    );
    assert.equal(
      weekKey("2027-01-09", start),
      start === 0 ? "2027-01-04" : "2027-01-03",
    );
  }
});
test("La víspera no aporta horas, cursos ni clientes al jardín", () => {
  const s = seed();
  for (const goal of [1, 2, 3])
    s.items.push({ ...item("session", "Ensayo", goal), day: eve, value: 60 });
  s.items.push(
    { ...item("training", "Curso", 3, "Acreditada"), day: eve },
    { ...item("lead", "Empresa", 1, "Cliente"), day: eve },
  );
  assert.equal(mins(s, eve), 0);
  for (const g of [1, 2, 3]) assert.equal(growth(s, g, START).ratio, 0);
  s.items.push({ ...item("session", "Estudio", 2), day: START, value: 45 });
  assert.equal(growth(s, 2, START).minutes, 45);
});
test("La prueba no escribe y el cambio de fecha recupera el estado real", async (t) => {
  t.mock.timers.enable({
    apis: ["Date", "setInterval"],
    now: +new Date(eve + "T22:00:00"),
  });
  let saved = seed(),
    writes = 0,
    reloads = 0;
  saved.items.push({
    ...item("exam", "Parcial", 2, "Pendiente"),
    day: "2027-02-01",
  });
  const listeners = {};
  globalThis.window = {
    addEventListener(k, f) {
      listeners[k] = f;
    },
    setTimeout() {},
  };
  globalThis.document = {
    addEventListener(k, f) {
      listeners[k] = f;
    },
  };
  globalThis.location = {
    reload() {
      reloads++;
    },
  };
  t.mock.method(globalThis, "fetch", async (_, opts) => {
    if (opts.method === "PUT") {
      writes++;
      saved = JSON.parse(opts.body).state;
    }
    return {
      ok: true,
      json: async () => ({
        state: structuredClone(saved),
        version: 1 + writes,
      }),
    };
  });
  const demo = await import("../src/store.ts?demo");
  await demo.load();
  demo.setDay({ water: 250 });
  demo.energy(55);
  demo.updateTask(parse("Leer mañana", eve), "Nueva");
  demo.undo();
  demo.change((d) => {
    d.weeklyGoals = { [START]: "Ensayo" };
  });
  await demo.flush();
  assert.equal(demo.day().energy, 55);
  assert.equal(writes, 0);
  t.mock.timers.setTime(+new Date(START + "T00:00:02"));
  listeners.visibilitychange();
  assert.equal(reloads, 1);
  const live = await import("../src/store.ts?live");
  await live.load();
  assert.equal(live.preview, false);
  assert.deepEqual(live.day(), {});
  assert.equal(live.s.weeklyGoals, undefined);
  assert.equal(live.s.items.at(-1).title, "Parcial");
  live.setDay({ energy: 80 }, eve);
  assert.equal(writes, 0);
  live.change((d) => {
    d.weeklyGoals = { [START]: "Mi primera meta" };
  });
  assert.equal(writes, 1);
  assert.equal(saved.weeklyGoals[START], "Mi primera meta");
  assert.equal(saved.days[eve], undefined);
});

test("Arrastrar de extremo a extremo previsualiza el reparto sin editar tareas", () => {
  const s = seed();
  s.tasks = ["Hacer demo #prioridad", "Leer", "Clase 10am"].map((t) =>
    parse(t, START),
  );
  const before = structuredClone(s.tasks);
  const drag = [-30, 30, 90, 93, 150, 153, 330, 380].map((x) =>
    energyAt(x, 30, 300),
  );
  assert.deepEqual(drag, [0, 0, 20, 21, 40, 41, 100, 100]);
  assert.deepEqual(
    drag.map((v) => forecast(s, START, v).length),
    [2, 2, 2, 1, 1, 0, 0, 0],
  );
  assert.deepEqual(s.tasks, before);
});

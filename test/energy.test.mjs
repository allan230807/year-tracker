import { test } from "node:test";
import assert from "node:assert/strict";
import { add, capacity, forecast, morningEnergy, parse } from "../src/core.ts";
import { item, seed } from "../src/seed.ts";

test("Se usa la primera lectura incluso si fue cero y se conserva la única disponible", () => {
  assert.equal(morningEnergy({ energyAM: 0, energy: 73 }), 0);
  assert.equal(morningEnergy({ energyAM: 82 }), 82);
  assert.equal(morningEnergy({ energy: 64 }), 64);
  assert.equal(morningEnergy({}), undefined);
  assert.equal(morningEnergy(), undefined);
});

test("La estimación combina días del formato anterior y del nuevo sin duplicar lecturas", () => {
  const state = seed(),
    now = "2027-01-05";
  for (const [i, reading] of [
    { energyAM: 65, energy: 10 },
    { energyAM: 66 },
    { energy: 70 },
  ].entries()) {
    const day = add(now, -i - 1);
    state.days[day] = reading;
    state.items.push({
      ...item("session", "Práctica", 2),
      day,
      value: 30 + i * 15,
    });
  }
  assert.deepEqual(capacity(state, now, 70), { count: 3, median: 45 });
  assert.equal(capacity(state, now, 10).count, 0);
});

test("La primera lectura ajusta el día una sola vez y las correcciones respetan la agenda", async (t) => {
  const today = "2027-01-03",
    tomorrow = add(today, 1);
  t.mock.timers.enable({
    apis: ["Date", "setInterval"],
    now: +new Date(today + "T08:00:00"),
  });
  const data = seed();
  const history = {
    "2027-01-01": { energyAM: 64, energy: 25, water: 1000 },
    "2027-01-02": { energy: 0, sleep: 450 },
  };
  data.days = structuredClone(history);
  data.tasks = [
    parse("Informe #prioridad", today),
    parse("Leer", today),
    parse("Clase 9am", today),
    parse("Estudiar", tomorrow),
  ];
  const listeners = {};
  globalThis.document = {
    addEventListener(k, fn) {
      listeners[k] = fn;
    },
  };
  globalThis.window = { addEventListener() {}, setTimeout() {} };
  let writes = 0;
  t.mock.method(globalThis, "fetch", async (_, options) => {
    if (options.method === "PUT") writes++;
    return {
      ok: true,
      json: async () => ({ state: data, version: 1 + writes }),
    };
  });
  const app = await import("../src/store.ts?energy");
  await app.load();
  assert.equal(writes, 0);
  app.energy(35);
  assert.equal(app.day().energy, 35);
  assert.ok(!("energyAM" in app.day()));
  assert.equal(app.s.tasks[0].day, today);
  assert.notEqual(app.s.tasks[1].day, today);
  assert.equal(app.s.tasks[2].day, today);
  const plan = structuredClone(app.s.tasks);
  app.energy(0);
  assert.equal(morningEnergy(app.day()), 35);
  assert.deepEqual(forecast(app.s, today, 0), []);
  app.setDay({ energy: 0, sleep: 420 });
  assert.equal(morningEnergy(app.day()), 0);
  assert.deepEqual(app.s.tasks, plan);
  for (const [key, val] of Object.entries(history))
    assert.deepEqual(app.day(key), val);
  app.setDay({ energy: 64, water: 1250 }, "2027-01-01");
  assert.equal(app.day("2027-01-01").energy, 25);
  assert.equal(app.day("2027-01-01").energyAM, 64);
  t.mock.timers.setTime(+new Date(tomorrow + "T07:00:00"));
  listeners.visibilitychange();
  assert.equal(morningEnergy(app.day()), undefined);
  app.setDay({ energy: 10, water: 250 }, tomorrow, "Bienestar actualizado");
  assert.equal(morningEnergy(app.day()), 10);
  assert.ok(app.s.tasks.every((t) => t.day !== tomorrow || t.fixed));
  app.undo();
  assert.equal(morningEnergy(app.day()), undefined);
  assert.deepEqual(app.s.tasks, plan);
});

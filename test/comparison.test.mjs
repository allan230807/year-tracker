import test from "node:test";
import assert from "node:assert/strict";
import { compareDays, association } from "../src/comparison.ts";
const dates = ["2027-01-01", "2027-01-02", "2027-01-03"];
test("Se distinguen cero, registro ausente y energía inicial anterior", () => {
  const days = {
    [dates[0]]: { energyAM: 0, energy: 75, sleep: 450 },
    [dates[1]]: { zeroHours: true, energy: 90 },
  };
  const rows = compareDays({ days, items: [] }, dates);
  assert.deepEqual(rows[0], {
    date: dates[0],
    energy: 0,
    sleep: 7.5,
    work: undefined,
  });
  assert.equal(rows[1].energy, 90);
  assert.equal(rows[1].work, 0);
  assert.equal(rows[1].sleep, undefined);
  assert.equal(rows[2].energy, undefined);
  assert.equal(rows[2].work, undefined);
});
test("Solo cuentan sesiones de las cuatro estrellas, incluso con un descanso anterior", () => {
  const items = [0, 1, 2, 3, 4, -1].map((goal) => ({
    kind: "session",
    value: 30,
    goal,
    day: dates[0],
  }));
  items.push(
    { ...items[0], kind: "note" },
    { ...items[0], day: "2026-12-31" },
    { ...items[2], day: dates[1] },
  );
  const state = { days: { [dates[0]]: { zeroHours: true } }, items };
  assert.deepEqual(
    compareDays(state, dates).map((x) => x.work),
    [2, 0.5, undefined],
  );
  assert.deepEqual(
    compareDays(state, dates, 0).map((x) => x.work),
    [0.5, 0, undefined],
  );
  assert.equal(compareDays(state, ["2026-12-31"])[0].work, undefined);
});
test("La correlación exige siete pares completos y dos variables con variación", () => {
  const rows = Array.from({ length: 7 }, (_, i) => ({
    energy: i * 10,
    sleep: 10 - i,
    work: i / 2,
  }));
  rows.push({ energy: 90 });
  assert.deepEqual(association(rows, "work", "energy"), { count: 7, r: 1 });
  assert.deepEqual(association(rows, "sleep", "energy"), { count: 7, r: -1 });
  assert.deepEqual(association(rows.slice(1), "sleep", "work"), { count: 6 });
  assert.deepEqual(
    association(
      rows.map((x) => ({ ...x, sleep: 7 })),
      "sleep",
      "work",
    ),
    { count: 7 },
  );
});

import test from "node:test";
import assert from "node:assert/strict";
import { parse, lighten, collision } from "../src/core.ts";
const base = "2026-12-31",
  next = "2027-01-01";
for (const [text, title, day, time] of [
  ["leer libro manana 3 pm", "Leer libro", next, "15:00"],
  ["leer libro mañana 3 pm", "Leer libro", next, "15:00"],
  ["mañana a las 3:15 p.m. estudiar", "Estudiar", next, "15:15"],
  ["leer pasado mañana 12 AM", "Leer", "2027-01-02", "00:00"],
  ["Leer hoy 12pm", "Leer", base, "12:00"],
  ["Jueves 13:40 vender", "Vender", "2027-01-07", "13:40"],
  ["llamar el 15/01 a las 8", "Llamar", "2027-01-15", "08:00"],
  ["leer 15 minutos", "Leer", base, ""],
]) {
  test(text, () => {
    const t = parse(text, base);
    assert.deepEqual([t.title, t.day, t.time], [title, day, time]);
  });
}
test("Fechas y horas imposibles", () => {
  for (const text of ["hola 25:00", "manana", "hola 31/02/2027"])
    assert.throws(() => parse(text, base));
});
test("Redistribución, fijas, realizadas, límite y solapamientos", () => {
  const ts = [
    "leer 3pm",
    "hablar 4pm",
    "reunión 4pm",
    "estudiar",
    "clase mañana 3pm",
    "clase pasado mañana 4pm",
    "revisar",
  ].map((t) => parse(t, base));
  ts[3].done = true;
  ts[6].until = base;
  assert.equal(lighten(ts, base, 20).moved.length, 2);
  assert.deepEqual(
    ts.map((t) => t.day),
    ["2027-01-02", next, base, base, next, "2027-01-02", base],
  );
  assert.ok(!ts.some((t) => collision(t, ts)));
  assert.equal(lighten(ts, base, 15).moved.length, 0);
});
test("Conserva la prioridad y respeta fechas límite", () => {
  const a = [
    "leer 3pm",
    "estudio #prioridad 4pm",
    "clase mañana 3pm",
    "clase pasado mañana 3pm",
  ].map((t) => parse(t, base));
  a[0].until = next;
  lighten(a, base, 30);
  assert.equal(a[1].day, base);
  assert.equal(a[0].day, next);
  assert.ok(!collision(a[0], a));
});

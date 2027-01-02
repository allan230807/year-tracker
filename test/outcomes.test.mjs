import assert from "node:assert/strict";
import { test } from "node:test";
import { produce } from "immer";
import { dailyPages, saveReading } from "../src/books.ts";
import { seed } from "../src/seed.ts";
import { START, add, seq } from "../src/core.ts";
import { toggleGoal, updateGoal, weeklyResults } from "../src/weeks.ts";

const date = "2027-01-07";
function example() {
  const s = seed();
  const read = {
    id: "1",
    title: "Una historia",
    author: "",
    status: "reading",
    page: 31,
    pages: 100,
    marks: [{ day: "2026-10-01", page: 31 }],
  };
  s.books = [read];
  s.habits = [
    { title: "Leer", id: "read", days: seq(7), start: START, goal: -1, min: 0 },
  ];
  return s;
}
function advance(s, page, day = date, id = "1") {
  const b = s.books.find((x) => x.id === id);
  return produce(s, (d) => {
    saveReading(d, { ...b, page }, day);
  });
}
test("Avances sucesivos y correcciones cuentan el cambio neto desde la marca anterior", () => {
  let s = example();
  s.days[date] = { checks: ["other"], water: 500 };
  s = advance(advance(s, 35), 43);
  assert.equal(dailyPages(s.books).get(date), 12);
  assert.ok(!dailyPages(s.books).has("2026-10-01"));
  assert.deepEqual(s.days[date].checks, ["other", "read"]);
  assert.equal(s.days[date].water, 500);
  s = advance(s, 38);
  assert.equal(dailyPages(s.books).get(date), 7);
  s = advance(s, 30);
  assert.deepEqual(s.days[date].checks, ["other"]);
  assert.equal(dailyPages(s.books).get(date), 0);
  assert.equal(
    dailyPages(advance(s, 35, add(date, 1)).books).get(add(date, 1)),
    5,
  );
});
test("Se suman dos libros y el hábito manual se respeta", () => {
  let s = example();
  s.days[date] = { checks: ["read"] };
  saveReading(s, { ...s.books[0], id: "b", marks: undefined, page: 78 }, date);
  assert.equal(dailyPages(s.books).get(date), 0);
  s = advance(advance(s, 36), 80, date, "b");
  assert.equal(dailyPages(s.books).get(date), 7);
  s = advance(advance(s, 31), 78, date, "b");
  assert.deepEqual(s.days[date].checks, ["read"]);
  assert.equal(dailyPages(s.books).get(date), 0);
});
test("La última página suma, otros libros terminados y cambios de título no", () => {
  let s = example();
  saveReading(s, { ...s.books[0], title: "Otro título" }, date);
  saveReading(
    s,
    { ...s.books[0], id: "b", marks: undefined, status: "read" },
    date,
  );
  assert.equal(s.days[date], undefined);
  s = advance(s, 100);
  assert.equal(dailyPages(s.books).get(date), 69);
  assert.equal(s.books[0].status, "read");
  assert.deepEqual(s.days[date].checks, ["read"]);
});
test("Leer pausado no se marca y no se crea un hábito inexistente", () => {
  const s = example();
  s.habits[0].end = date;
  assert.equal(advance(s, 55).days[date], undefined);
  s.habits = [];
  assert.equal(advance(s, 60).days[date], undefined);
});
test("La primera semana parcial y los días repetidos solo cuentan una vez", () => {
  const s = example();
  const dates = seq(15).map((i) => add(START, i));
  updateGoal(s, START, "Una meta");
  updateGoal(s, "2027-01-04", "Otra meta");
  toggleGoal(s, START, date);
  const { weeks, defined, completed } = weeklyResults(s, dates);
  assert.deepEqual([weeks.length, defined, completed], [3, 2, 1]);
  assert.equal(weeks[0].end, "2027-01-03");
  s.settings.week = 6;
  assert.equal(weeklyResults(s, dates).weeks[0].end, "2027-01-02");
});
test("Reabrir, sustituir o borrar una meta limpia la marca, sin completar metas futuras", () => {
  const s = example();
  const key = "2027-01-11";
  toggleGoal(s, START, date);
  assert.equal(s.completedWeeks, undefined);
  updateGoal(s, key, "Primera");
  toggleGoal(s, key, date);
  assert.equal(s.completedWeeks, undefined);
  toggleGoal(s, key, key);
  updateGoal(s, key, " Primera ");
  assert.ok(s.completedWeeks[key]);
  toggleGoal(s, key, key);
  assert.ok(!s.completedWeeks[key]);
  toggleGoal(s, key, key);
  updateGoal(s, key, "Otra");
  assert.ok(!s.completedWeeks[key]);
  toggleGoal(s, key, key);
  updateGoal(s, key, "");
  assert.equal(weeklyResults(s, [key]).defined, 0);
  assert.ok(!s.completedWeeks[key]);
});

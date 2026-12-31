import test from "node:test";
import assert from "node:assert/strict";
import { WindRig, sampleShoots } from "../src/wind.ts";
import { trees, stages } from "../src/growth.ts";

const shoots = [
  { x: 0.31, y: 0.23, z: 0.022, color: "red" },
  { x: 0.72, y: 0.23, z: 0.044, color: "red" },
  { x: 0.5, y: 0.35, z: 0.035, color: "red" },
];
const position = (rig, p) =>
  rig.project(rig.bind(p.x, p.y, p.z), { x: 0, y: 0 });

test("La brisa mueve las ramas por separado y mantiene la maceta fija en Hoy y Mi jardín", () => {
  for (const { art } of trees)
    for (const stage of stages.keys())
      for (const mini of [true, false]) {
        const rig = new WindRig(art, stage, mini, shoots);
        const pot = { x: 0.29, y: rig.root };
        rig.advance(0.55);
        const left = position(rig, shoots[0]),
          right = position(rig, shoots[1]);
        assert.ok(left.x > shoots[0].x && right.x > shoots[1].x);
        assert.ok(Math.abs(left.y - right.y) > 0.001);
        assert.deepEqual(position(rig, pot), pot);
        rig.advance(2.1);
        assert.ok(position(rig, shoots[0]).x < shoots[0].x);
        assert.deepEqual(position(rig, pot), pot);
      }
});
test("Una ráfaga añade un impulso que se disipa sin detener la brisa", () => {
  const still = new WindRig("arce", 12, false, shoots);
  const gust = new WindRig("arce", 12, false, shoots);
  const delta = () =>
    position(gust, shoots[0]).x - position(still, shoots[0]).x;
  gust.gust();
  assert.equal(delta(), 0);
  for (let i = 0; i < 8; i++) {
    still.advance(0.05);
    gust.advance(0.05);
  }
  assert.ok(delta() > 0.01);
  for (let i = 0; i < 120; i++) {
    still.advance(0.05);
    gust.advance(0.05);
  }
  assert.ok(Math.abs(delta()) < 0.00001);
});
test("Los puntos de anclaje excluyen transparencia y maceta", () => {
  const pixels = new Uint8ClampedArray(4 * 4 * 4);
  for (const i of [0, 1, 14])
    pixels.set([211, 41, 40, i === 0 ? 0 : 255], 4 * i);
  const tips = sampleShoots(pixels, 4, 0.7, "arce");
  assert.deepEqual(
    tips.map(({ x, y }) => [x, y]),
    [[0.375, 0.125]],
  );
});

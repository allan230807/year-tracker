import test from "node:test";
import assert from "node:assert/strict";
import { recordBook, progress, validBook, shelves } from "../src/books.ts";
const book = {
  id: "a",
  title: "Faro",
  author: "",
  status: "want",
  page: 0,
  pages: 80,
};
const day = "2027-01-10";

test("Solo los libros terminados se apilan, con el más reciente arriba", () => {
  const older = { ...book, id: "b", status: "read", page: 80 };
  let list = recordBook([older], book, day);
  assert.deepEqual(shelves(list), { want: [book], reading: [], read: [older] });
  list = recordBook(list, { ...book, status: "reading", page: 13 }, day);
  assert.equal(progress(list[0]), 16.3);
  assert.deepEqual(shelves(list).read, [older]);
  list = recordBook(list, { ...list[0], page: 80 }, day);
  assert.equal(progress(list[0]), 100);
  assert.deepEqual(
    shelves(list).read.map((x) => x.id),
    ["a", "b"],
  );
  assert.deepEqual(shelves(list).reading, []);
});
test("Correcciones de página conservan el historial y un avance diario", () => {
  let [b] = recordBook([], { ...book, status: "reading", page: 8 }, day);
  [b] = recordBook([b], { ...b, page: 11 }, day);
  [b] = recordBook([b], { ...b, page: 17 }, "2027-01-11");
  assert.deepEqual(b.marks, [
    { day, page: 11 },
    { day: "2027-01-11", page: 17 },
  ]);
  assert.equal(validBook(b), true);
  for (const page of [81, -1, 3.3])
    assert.throws(() => recordBook([b], { ...b, page }, day));
  assert.equal(validBook({ ...b, url: "javascript:void(0)" }), false);
});
test("Un libro sin total solo pasa a la torre al finalizar manualmente", () => {
  const [b] = recordBook(
    [],
    { ...book, status: "reading", pages: undefined, page: 57 },
    day,
  );
  assert.equal(progress(b), undefined);
  assert.equal(shelves([b]).read.length, 0);
  const list = recordBook([b], { ...b, status: "read" }, day);
  assert.equal(progress(shelves(list).read[0]), 100);
  assert.equal(
    shelves(recordBook(list, { ...list[0], status: "reading" }, day)).read
      .length,
    0,
  );
});

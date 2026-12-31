import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { seed } from "../src/seed.ts";
import { parse } from "../src/core.ts";
test(
  "SQLite conserva datos al reiniciar, protege versiones concurrentes y recupera copias",
  { timeout: 15000 },
  async (t) => {
    const dir = await mkdtemp(join(tmpdir(), "norte-test-"));
    let child, url;
    const start = async (password = "") => {
      child = spawn(process.execPath, ["server.mjs"], {
        env: {
          ...process.env,
          DATABASE_URL: "",
          HOST: "127.0.0.1",
          PORT: "0",
          NORTE_DIR: dir,
          NORTE_PASSWORD: password,
        },
      });
      const [data] = await once(child.stdout, "data");
      url = data.toString().trim().split(" ").at(-1) + "/api/";
    };
    const stop = async () => {
      if (child && child.exitCode === null && child.signalCode === null) {
        const exited = once(child, "exit");
        child.kill();
        await exited;
      }
    };
    t.after(async () => {
      await stop();
      await rm(dir, { recursive: true, force: true });
    });
    await start();
    const headers = { "x-norte": "1" };
    const get = async (path) =>
      await (await fetch(url + path, { headers })).json();
    const save = async (state, version) =>
      fetch(url + "state", {
        headers,
        method: "PUT",
        body: JSON.stringify({ state, version }),
      });
    assert.equal((await fetch(url + "state")).status, 403);
    assert.deepEqual(await get("state"), { version: 0, state: null });
    assert.equal((await save({}, 0)).status, 400);
    const model = seed();
    assert.equal((await save(model, 0)).status, 200);
    model.tasks.push(parse("leer libro mañana 3pm", "2027-01-09"));
    assert.deepEqual(
      (await Promise.all([save(model, 1), save(model, 1)]))
        .map((r) => r.status)
        .sort(),
      [200, 409],
    );
    assert.equal((await get("backup/1")).tasks.length, 0);
    assert.equal((await get("backups")).length, 2);
    await stop();
    const pw = "prueba-local-de-acceso";
    await start(pw);
    assert.equal((await fetch(url + "state", { headers })).status, 401);
    headers.authorization =
      "Basic " + Buffer.from("allan:" + pw).toString("base64");
    assert.deepEqual(await get("state"), { version: 2, state: model });
  },
);

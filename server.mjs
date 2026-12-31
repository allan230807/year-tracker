import http from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { join, extname } from "node:path";
import { homedir } from "node:os";
import { timingSafeEqual } from "node:crypto";
import { fileURLToPath } from "node:url";
import pg from "pg";

process.umask(0o077);
const {
  PORT = 4277,
  HOST = "127.0.0.1",
  DATABASE_URL,
  NORTE_PASSWORD,
  NORTE_DIR = join(homedir(), "Library", "Application Support", "Norte2027"),
} = process.env;
const dir = fileURLToPath(new URL("./dist/", import.meta.url));
const local = ["127.0.0.1", "localhost", "::1"].includes(HOST);
if (!local && (!NORTE_PASSWORD || NORTE_PASSWORD.length < 16))
  throw Error(
    "Configura NORTE_PASSWORD (16 caracteres mínimo) y un proxy HTTPS",
  );
let run;
if (DATABASE_URL) {
  const pool = new pg.Pool({ connectionString: DATABASE_URL });
  run = async (sql, ...args) => (await pool.query(sql, args)).rows;
} else {
  await mkdir(NORTE_DIR, { recursive: true });
  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(join(NORTE_DIR, "norte.sqlite"));
  db.exec("PRAGMA journal_mode=WAL; PRAGMA busy_timeout=4000");
  run = async (sql, ...args) =>
    db.prepare(sql.replace(/\$\d+/g, "?")).all(...args);
}
await run(
  "CREATE TABLE IF NOT EXISTS norte_versions (version INTEGER PRIMARY KEY, saved TEXT NOT NULL, data TEXT NOT NULL)",
);
const latest = async () =>
  (
    await run("SELECT * FROM norte_versions ORDER BY version DESC LIMIT 1")
  )[0] ?? { version: 0, data: "null" };
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json",
  ".webp": "image/webp",
  ".png": "image/png",
};
const server = http
  .createServer(async (req, res) => {
    const send = (data, status = 200, type = "application/json") => {
      res.writeHead(status, { "Content-Type": type });
      res.end(
        typeof data === "string" || Buffer.isBuffer(data)
          ? data
          : JSON.stringify(data),
      );
    };
    try {
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader(
        "Content-Security-Policy",
        "default-src 'self'; frame-ancestors 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob: data:; object-src 'none'; base-uri 'none'",
      );
      if (
        local &&
        !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(
          req.headers.host || "",
        )
      )
        return send({}, 403);
      if (NORTE_PASSWORD) {
        const auth = Buffer.from(req.headers.authorization || ""),
          valid = Buffer.from(
            "Basic " +
              Buffer.from("allan:" + NORTE_PASSWORD).toString("base64"),
          );
        if (auth.length !== valid.length || !timingSafeEqual(auth, valid)) {
          res.setHeader("WWW-Authenticate", 'Basic realm="Norte"');
          return send({}, 401);
        }
      }
      const path = new URL(req.url, "http://localhost").pathname;
      if (path === "/ready" && req.method === "GET")
        return send({ app: "norte-2027" });
      if (path.startsWith("/api/")) {
        if (req.headers["x-norte"] !== "1") return send({}, 403);
        if (req.method === "GET" && path === "/api/backups")
          return send(
            await run(
              "SELECT version,saved FROM norte_versions ORDER BY version DESC LIMIT 80",
            ),
          );
        if (req.method === "GET" && /^\/api\/backup\/\d+$/.test(path))
          return send(
            (
              await run(
                "SELECT data FROM norte_versions WHERE version=$1",
                Number(path.split("/").at(-1)),
              )
            )[0]?.data ?? "null",
          );
        if (path !== "/api/state") return send({}, 404);
        if (req.method === "GET") {
          const { version, data } = await latest();
          return send({ version, state: JSON.parse(data) });
        }
        if (req.method !== "PUT") return send({}, 405);
        let data = "",
          size = 0;
        req.setEncoding("utf8");
        for await (const buf of req) {
          size += Buffer.byteLength(buf);
          if (size > 25 * 1024 * 1024) return send({}, 413);
          data += buf;
        }
        let parsed;
        try {
          parsed = JSON.parse(data);
        } catch {
          return send({}, 400);
        }
        const { state, version } = parsed || {};
        if (
          !state?.settings ||
          !state.days ||
          !state.steps ||
          !["items", "habits", "tasks"].every((key) =>
            Array.isArray(state[key]),
          ) ||
          !Number.isInteger(version)
        )
          return send({}, 400);
        if ((await latest()).version !== version) return send({}, 409);
        const rows = await run(
          "INSERT INTO norte_versions(version,saved,data) VALUES($1,$2,$3) ON CONFLICT(version) DO NOTHING RETURNING version",
          version + 1,
          new Date().toISOString(),
          JSON.stringify(state),
        );
        if (!rows.length) return send({}, 409);
        await run(
          "DELETE FROM norte_versions WHERE version < $1 AND version NOT IN (SELECT max(version) FROM norte_versions GROUP BY substr(saved,1,10) ORDER BY max(version) DESC LIMIT 60)",
          version - 18,
        );
        return send({ version: version + 1 });
      }
      const name = path === "/" ? "index.html" : path.slice(1);
      if (
        !/^(index.html|assets\/[\w.\-]+)$/.test(name) ||
        !types[extname(name)]
      )
        return send({}, 404);
      send(await readFile(join(dir, name)), 200, types[extname(name)]);
    } catch (e) {
      send(
        { error: e.code || "Solicitud inválida" },
        e.code === "ENOENT" ? 404 : 500,
      );
    }
  })
  .listen(Number(PORT), HOST, () =>
    console.log("Norte en http://" + HOST + ":" + server.address().port),
  );

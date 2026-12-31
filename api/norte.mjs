import { get, put, BlobPreconditionFailedError } from "@vercel/blob";
import { createHash, timingSafeEqual } from "node:crypto";
import { gzipSync, gunzipSync } from "node:zlib";

const key = "norte/state-v1.gz";
const hash = (value) => createHash("sha256").update(value).digest("hex");
const strip = (state, files) =>
  JSON.stringify(state, (field, value) => {
    if (
      field === "attachment" &&
      typeof value === "string" &&
      value.startsWith("data:")
    ) {
      const id = hash(value);
      files[id] = value;
      return { file: id };
    }
    return value;
  });
const unpack = (entry, files) =>
  entry
    ? JSON.parse(entry.body, (field, value) =>
        field === "attachment" && value?.file ? files[value.file] : value,
      )
    : null;
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const send = (status, obj = {}) => res.status(status).json(obj);
  const expected = process.env.NORTE_ACCESS_HASH;
  if (
    !/^[a-f0-9]{64}$/.test(expected || "") ||
    !process.env.BLOB_READ_WRITE_TOKEN
  )
    return send(503);
  if (req.headers["x-norte"] !== "1") return send(403);
  const op = req.query.path;
  if (op === "logout") {
    res.setHeader(
      "Set-Cookie",
      "__Host-norte=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0",
    );
    return send(200);
  }
  const auth =
    req.headers["x-norte-key"] ||
    req.headers.cookie?.match(/(?:^|; )__Host-norte=([A-Za-z0-9_-]+)/)?.[1] ||
    "";
  if (
    typeof auth !== "string" ||
    !auth ||
    !timingSafeEqual(Buffer.from(hash(auth)), Buffer.from(expected))
  )
    return send(401);
  if (op === "login" && req.method === "POST") {
    res.setHeader(
      "Set-Cookie",
      "__Host-norte=" +
        auth +
        "; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=7776000",
    );
    return send(200);
  }
  if (!["GET", "PUT"].includes(req.method)) return send(405);
  try {
    const prev = await get(key, { access: "private", useCache: false });
    const { versions, files } = prev
      ? JSON.parse(
          gunzipSync(await new Response(prev.stream).bytes()).toString(),
        )
      : { versions: [], files: {} };
    const version = versions[0]?.version ?? 0;
    if (req.method === "GET") {
      if (op === "backups")
        return send(
          200,
          versions.map(({ version, saved }) => ({ version, saved })),
        );
      if (op?.startsWith("backup/"))
        return send(
          200,
          unpack(
            versions.find((x) => x.version === Number(op.slice(7))),
            files,
          ),
        );
      if (op !== "state") return send(404);
      if (version && String(version) === req.headers["x-norte-version"])
        return send(200, { version, cloud: true });
      return send(200, {
        version,
        cloud: true,
        state: unpack(versions[0], files),
      });
    }
    if (op !== "state") return send(404);
    const data = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    if (
      !data?.state?.settings ||
      !data.state.days ||
      !data.state.steps ||
      !["items", "tasks", "habits"].every((k) => Array.isArray(data.state[k]))
    )
      return send(400);
    if (data.version !== version) return send(409);
    if (Buffer.byteLength(JSON.stringify(data)) > 4 * 1024 * 1024)
      return send(413);
    const next = version + 1,
      assets = {};
    const entries = [
      {
        version: next,
        saved: new Date().toISOString(),
        body: strip(data.state, assets),
      },
    ];
    for (const old of versions.slice(0, 19))
      entries.push({ ...old, body: strip(unpack(old, files), assets) });
    const bytes = gzipSync(
      JSON.stringify({ versions: entries, files: assets }),
      { level: 3 },
    );
    // A compressed GET can return W/"..." while Blob's write API
    // expects the quoted tag from the underlying object.
    const etag = prev?.blob.etag?.replace(/^W\//, "");
    if (prev && !etag) return send(503);
    await put(key, bytes, {
      access: "private",
      contentType: "application/octet-stream",
      addRandomSuffix: false,
      ...(prev
        ? { allowOverwrite: true, ifMatch: etag }
        : { allowOverwrite: false }),
    });
    return send(200, { version: next });
  } catch (e) {
    if (
      e instanceof BlobPreconditionFailedError ||
      /already exists|precondition/i.test(e.message)
    )
      return send(409);
    console.error("Storage failure", e.name, e.status || "");
    return send(503);
  }
}

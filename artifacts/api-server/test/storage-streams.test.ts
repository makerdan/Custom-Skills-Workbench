import assert from "node:assert/strict";
import http from "node:http";
import { once } from "node:events";
import { Readable } from "node:stream";
import { test, type TestContext } from "node:test";
import express from "express";
import { createStorageRouter } from "../src/routes/storage";
import { ObjectNotFoundError } from "../src/lib/objectStorage";
import healthRouter from "../src/routes/health";

type Mode = "public" | "private";
type Listener = (app: express.Express) => http.Server;
const secretError = "provider failure https://provider.invalid/private?signature=secret";

async function fixture(t: TestContext, mode: Mode, source: Readable, listen: Listener, options = {
  authenticated: true, allowed: true, missing: false,
}) {
  const logs: unknown[] = [];
  let downloads = 0;
  const service = {
    async searchPublicObject() { return options.missing ? null : {}; },
    async getObjectEntityFile() {
      if (options.missing) throw new ObjectNotFoundError();
      return {};
    },
    async canAccessObjectEntity() { return options.allowed; },
    async downloadObject() {
      downloads++;
      return new Response(Readable.toWeb(source) as ReadableStream<Uint8Array>, {
        headers: {
          "content-type": "application/zip",
          "content-disposition": 'attachment; filename="fixture.zip"',
          "cache-control": "private, max-age=60",
          "x-fixture-header": "retained",
        },
      });
    },
  };
  const app = express();
  app.use((req, _res, next) => {
    req.isAuthenticated = (() => options.authenticated) as typeof req.isAuthenticated;
    req.user = { id: "stream-test-user" } as Express.User;
    req.log = {
      error: (...args: unknown[]) => logs.push(args),
      warn: (...args: unknown[]) => logs.push(args),
    } as typeof req.log;
    next();
  });
  app.use("/api", healthRouter, createStorageRouter(service as never));
  const server = listen(app);
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  t.after(async () => {
    source.destroy();
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) =>
      server.close(error => error ? reject(error) : resolve()));
  });
  const base = `http://127.0.0.1:${address.port}`;
  const url = base + (mode === "public"
    ? "/api/storage/public-objects/fixture.zip"
    : "/api/storage/objects/uploads/fixture.zip");
  return {
    base, url, logs, downloads: () => downloads,
    async healthy() {
      const result = await fetch(base + "/api/healthz", { signal: AbortSignal.timeout(1500) });
      assert.equal(result.status, 200);
      assert.deepEqual(await result.json(), { status: "ok" });
    },
  };
}

// Every request has a real socket deadline in addition to the test timeout.
function interruptedRead(url: string, onChunk: () => void): Promise<{
  status: number | undefined; bytes: string; complete: boolean;
}> {
  return new Promise((resolve, reject) => {
    const request = http.get(url, response => {
      let bytes = "";
      response.on("data", chunk => {
        bytes += chunk.toString();
        onChunk();
      });
      response.on("error", () => { /* Expected aborted response; observe close. */ });
      response.on("close", () => resolve({
        status: response.statusCode, bytes, complete: response.complete,
      }));
    });
    request.setTimeout(1500, () => request.destroy(new Error("request did not settle")));
    request.on("error", reject);
  });
}

export function registerStorageStreamTests(listen: Listener) {
for (const mode of ["public", "private"] as const) {
  test(`${mode} download: initial read error returns safe JSON and API survives`, { timeout: 6000 }, async t => {
    const source = new Readable({ read() { this.destroy(new Error(secretError)); } });
    const env = await fixture(t, mode, source, listen);
    const result = await fetch(env.url, { signal: AbortSignal.timeout(1500) });
    assert.equal(result.status, 500);
    assert.match(result.headers.get("content-type")!, /application\/json/);
    assert.equal(result.headers.get("content-disposition"), null);
    assert.deepEqual(await result.json(), {
      error: mode === "public" ? "Failed to serve public object" : "Failed to serve object",
    });
    assert.ok(source.destroyed);
    assert.ok(env.logs.length > 0);
    assert.ok(!JSON.stringify(env.logs).includes("signature"));
    assert.ok(!JSON.stringify(env.logs).includes("private?"));
    await env.healthy();
  });

  test(`${mode} download: failure after bytes closes only this response`, { timeout: 6000 }, async t => {
    let pushed = false;
    const source = new Readable({
      read() { if (!pushed) { pushed = true; this.push(Buffer.from("zip-prefix")); } },
    });
    const env = await fixture(t, mode, source, listen);
    const result = await interruptedRead(env.url, () => source.destroy(new Error(secretError)));
    assert.equal(result.status, 200);
    assert.equal(result.bytes, "zip-prefix");
    assert.equal(result.complete, false);
    assert.ok(source.destroyed);
    assert.ok(!result.bytes.includes("Failed to serve"));
    assert.ok(!JSON.stringify(env.logs).includes("signature"));
    await env.healthy();
  });

  test(`${mode} download: client disconnect destroys upstream read`, { timeout: 6000 }, async t => {
    let pushed = false;
    const source = new Readable({
      read() { if (!pushed) { pushed = true; this.push(Buffer.from("zip-prefix")); } },
    });
    const env = await fixture(t, mode, source, listen);
    // events.once(stream, "close") rejects on the adapter's expected AbortError.
    // Observe actual destruction; uncaught stream errors still fail the runner.
    const closed = new Promise<void>(resolve => source.once("close", resolve));
    await new Promise<void>((resolve, reject) => {
      const request = http.get(env.url, response => {
        response.on("error", () => {});
        response.once("data", () => {
          response.destroy();
          request.destroy();
          resolve();
        });
      });
      request.setTimeout(1500, () => request.destroy(new Error("no first chunk")));
      request.on("error", reject);
    });
    await closed;
    assert.ok(source.destroyed);
    await env.healthy();
  });

  test(`${mode} download: successful bytes and headers are preserved`, { timeout: 6000 }, async t => {
    const source = Readable.from([Buffer.from("zip-"), Buffer.from("bytes")]);
    const env = await fixture(t, mode, source, listen);
    const response = await fetch(env.url, { signal: AbortSignal.timeout(1500) });
    assert.equal(response.status, 200);
    assert.equal(await response.text(), "zip-bytes");
    assert.equal(response.headers.get("content-type"), "application/zip");
    assert.equal(response.headers.get("content-disposition"), 'attachment; filename="fixture.zip"');
    assert.equal(response.headers.get("cache-control"), "private, max-age=60");
    assert.equal(response.headers.get("x-fixture-header"), "retained");
    await env.healthy();
  });

  test(`${mode} download: missing object retains 404 without opening a read`, { timeout: 6000 }, async t => {
    const source = new Readable({ read() {} });
    const env = await fixture(t, mode, source, listen, {
      authenticated: true, allowed: true, missing: true,
    });
    const response = await fetch(env.url, { signal: AbortSignal.timeout(1500) });
    assert.equal(response.status, 404);
    await response.arrayBuffer();
    assert.equal(env.downloads(), 0);
    await env.healthy();
  });

  test(`${mode} download: large chunks preserve bytes across backpressure`, { timeout: 6000 }, async t => {
    const bytes = Buffer.concat([Buffer.alloc(256 * 1024, 97), Buffer.from("tail")]);
    const source = Readable.from([bytes.subarray(0, bytes.length - 4), bytes.subarray(-4)]);
    const env = await fixture(t, mode, source, listen);
    const response = await fetch(env.url, { signal: AbortSignal.timeout(1500) });
    assert.equal(response.status, 200);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), bytes);
    await env.healthy();
  });
}

for (const [authenticated, allowed, expected] of [[false, true, 401], [true, false, 403]] as const) {
  test(`private download: ${expected} retains auth/ACL protection`, { timeout: 6000 }, async t => {
    const source = new Readable({ read() {} });
    const env = await fixture(t, "private", source, listen, {
      authenticated, allowed, missing: false,
    });
    const response = await fetch(env.url, { signal: AbortSignal.timeout(1500) });
    assert.equal(response.status, expected);
    await response.arrayBuffer();
    assert.equal(env.downloads(), 0);
    await env.healthy();
  });
}
}

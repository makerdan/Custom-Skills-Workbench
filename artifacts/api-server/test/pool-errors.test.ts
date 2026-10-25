import assert from "node:assert/strict";
import { EventEmitter, once } from "node:events";
import type http from "node:http";
import { test, type TestContext } from "node:test";
import type { Express } from "express";
import pino from "pino";
import defaultApp, { createApiApp } from "../src/app";
import { pool as bootstrapPool } from "./support/mock-db";

type Listener = (app: Express) => http.Server;
type LogRecord = Record<string, unknown>;

class ControlledPool extends EventEmitter {
  readonly queryFailure = new Error("ordinary request query failed");
  endCalls = 0;
  async query(_sql: string, _values?: unknown[]): Promise<never> {
    throw this.queryFailure;
  }
  async end() { this.endCalls++; }
}

function setup() {
  const pool = new ControlledPool();
  const logs: LogRecord[] = [];
  const logger = pino({ level: "error", base: null }, {
    write(line: string) { logs.push(JSON.parse(line) as LogRecord); },
  });
  // This is the actual production bootstrap, including real middleware/routes.
  const app = createApiApp({ databasePool: pool, applicationLogger: logger });
  return { pool, logs, logger, app };
}

async function healthServer(t: TestContext, app: Express, listen: Listener) {
  const server = listen(app);
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  t.after(async () => {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) =>
      server.close(error => error ? reject(error) : resolve()));
  });
  return async () => {
    const response = await fetch(`http://127.0.0.1:${address.port}/api/healthz`, {
      signal: AbortSignal.timeout(1500),
    });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: "ok" });
  };
}

export function registerPoolErrorTests(listen: Listener) {
  test("default API bootstrap installs its shared-pool listener before serving", () => {
    assert.equal(typeof defaultApp, "function");
    assert.equal(bootstrapPool.listenerCount("error"), 1);
  });

  test("actual API bootstrap contains idle pool errors, logs once safely, and stays healthy", { timeout: 6000 }, async t => {
    const { pool, logs, app } = setup();
    const healthy = await healthServer(t, app, listen);
    await healthy();
    const error = Object.assign(
      new Error("postgresql://private-user:private-password@db.invalid/app?token=private-token"),
      {
        code: "private-query-parameter",
        query: "user supplied SQL and content",
        parameters: ["private-user-content"],
        toJSON() { throw new Error("The handler must not serialize provider errors"); },
      },
    );
    let released = false;
    const client = {
      connectionParameters: { password: "private-client-password" },
      release() { released = true; },
    };
    assert.doesNotThrow(() => pool.emit("error", error, client));
    assert.equal(logs.length, 1);
    assert.equal(logs[0].event, "postgres_pool_idle_error");
    assert.equal(logs[0].msg, "Background database connection failed");
    assert.deepEqual(Object.keys(logs[0]).sort(), ["event", "level", "msg", "time"]);
    assert.ok(!JSON.stringify(logs).includes("private-"));
    assert.ok(!JSON.stringify(logs).includes("postgresql"));
    assert.equal(released, false, "application handler must not interfere with pool disposal");
    assert.equal(pool.endCalls, 0);
    await healthy();
  });

  test("API pool handling preserves ordinary query rejection without retries", async () => {
    const pool = new ControlledPool();
    const originalQuery = pool.query;
    const logs: LogRecord[] = [];
    const logger = pino({ level: "error", base: null }, {
      write(line: string) { logs.push(JSON.parse(line) as LogRecord); },
    });
    createApiApp({ databasePool: pool, applicationLogger: logger });
    assert.equal(pool.query, originalQuery);
    await assert.rejects(pool.query("select failing_query()", ["request-content"]), error =>
      error === pool.queryFailure);
    assert.equal(logs.length, 0, "ordinary query errors must reach callers, not the idle logger");
    assert.equal(pool.endCalls, 0);
  });

  test("repeated API initialization does not accumulate pool listeners", { timeout: 6000 }, async t => {
    const { pool, logs, logger, app } = setup();
    createApiApp({ databasePool: pool, applicationLogger: logger });
    createApiApp({ databasePool: pool, applicationLogger: logger });
    assert.equal(pool.listenerCount("error"), 1);
    assert.doesNotThrow(() => pool.emit("error", new Error("idle failure")));
    assert.equal(logs.length, 1);
    const healthy = await healthServer(t, app, listen);
    await healthy();
  });
}

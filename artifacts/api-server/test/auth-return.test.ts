import assert from "node:assert/strict";
import { IncomingMessage, ServerResponse } from "node:http";
import { Socket } from "node:net";
import { after, before, test } from "node:test";
import express from "express";
import cookieParser from "cookie-parser";
import authRouter, { getSafeReturnTo } from "../src/routes/auth";
import { db } from "./support/mock-db";
import { ISSUER_URL, offlineAuth } from "./support/mock-auth";

const APP_ORIGIN = "https://app.invalid";
const app = express();
app.use(cookieParser());
app.use("/api", authRouter);

// Execute the real upsert consumer against an inert boundary, not a database.
Object.assign(db, {
  insert() {
    offlineAuth.upserts++;
    return {
      values(user: unknown) {
        return {
          onConflictDoUpdate() { return { returning: async () => [user] }; },
        };
      },
    };
  },
});

const originalFetch = globalThis.fetch;
before(() => {
  globalThis.fetch = async () => {
    throw new Error("Network access is forbidden in offline auth-return tests");
  };
});
after(() => { globalThis.fetch = originalFetch; });

interface Result {
  status: number;
  location: string;
  cookies: string[];
}

/** Real Express request/query/cookie/redirect processing, with no listening socket.
 * Only transport completion is intercepted; cookie and Location encoders are real.
 */
function request(path: string, cookie?: string): Promise<Result> {
  const socket = new Socket();
  const req = new IncomingMessage(socket);
  req.method = "GET";
  req.url = path;
  req.headers = {
    host: "app.invalid",
    "x-forwarded-proto": "https",
    ...(cookie ? { cookie } : {}),
  };
  const res = new ServerResponse(req);
  return new Promise<Result>((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.destroy();
      reject(new Error("Offline auth route did not finish"));
    }, 1500);
    res.end = function () {
      clearTimeout(timer);
      const cookies = res.getHeader("set-cookie");
      resolve({
        status: res.statusCode,
        location: String(res.getHeader("location") ?? ""),
        cookies: Array.isArray(cookies) ? cookies : cookies ? [String(cookies)] : [],
      });
      socket.destroy();
      return this;
    } as typeof res.end;
    app.handle(req, res, error => {
      clearTimeout(timer);
      socket.destroy();
      reject(error ?? new Error(`Auth route was not handled: ${path}`));
    });
  });
}

function cookieValue(result: Result, name: string) {
  const cookie = result.cookies.find(value => value.startsWith(`${name}=`));
  assert.ok(cookie, `${name} cookie must be set by the actual login route`);
  return decodeURIComponent(cookie.split(";")[0].slice(name.length + 1));
}

function callbackCookies(login: Result, suppliedReturn?: string) {
  const pairs = login.cookies.map(cookie => cookie.split(";")[0]);
  if (suppliedReturn !== undefined) {
    // Cookie parser performs the actual decode, including malicious controls.
    return pairs.filter(pair => !pair.startsWith("return_to="))
      .concat(`return_to=${encodeURIComponent(suppliedReturn)}`).join("; ");
  }
  return pairs.join("; ");
}

function assertApplicationTarget(location: string, expected: string) {
  const destination = new URL(location, `${APP_ORIGIN}/api/callback`);
  assert.equal(destination.origin, APP_ORIGIN);
  assert.equal(destination.href, new URL(expected, `${APP_ORIGIN}/`).href);
}

async function checkConsumers(input: string, expected: string) {
  const query = new URLSearchParams({ returnTo: input }).toString();
  // Policy sees the decoded value, not a safe-looking percent-encoded prefix.
  assert.equal(getSafeReturnTo(new URLSearchParams(query).get("returnTo"), APP_ORIGIN), expected);
  const login = await request(`/api/login?${query}`);
  assert.equal(login.status, 302);
  const authorization = new URL(login.location);
  assert.equal(authorization.origin, ISSUER_URL);
  assert.equal(authorization.pathname, "/authorize");
  assert.equal(authorization.searchParams.get("redirect_uri"), `${APP_ORIGIN}/api/callback`);
  assert.equal(cookieValue(login, "return_to"), expected);

  const writesBefore = offlineAuth.sessionWrites;
  const grantsBefore = offlineAuth.grantRequests;
  const upsertsBefore = offlineAuth.upserts;
  // Do not trust login sanitization alone: inject the original value directly
  // into the return cookie to exercise callback's independent policy consumer.
  const callback = await request(
    "/api/callback?code=offline-code&state=offline-state",
    callbackCookies(login, input),
  );
  assert.equal(callback.status, 302);
  assertApplicationTarget(callback.location, expected);
  assert.equal(offlineAuth.grantRequests, grantsBefore + 1);
  assert.equal(offlineAuth.upserts, upsertsBefore + 1);
  assert.equal(offlineAuth.sessionWrites, writesBefore + 1);

  const clearsBefore = offlineAuth.sessionClears;
  const logout = await request(`/api/logout?${query}`, "sid=offline-only-session");
  assert.equal(logout.status, 302);
  const providerLogout = new URL(logout.location);
  assert.equal(providerLogout.origin, ISSUER_URL, "provider endpoint is not the application return");
  assert.equal(providerLogout.pathname, "/logout");
  const applicationReturn = providerLogout.searchParams.get("post_logout_redirect_uri");
  assert.ok(applicationReturn);
  assertApplicationTarget(applicationReturn, expected);
  assert.equal(offlineAuth.sessionClears, clearsBefore + 1);
}

const unsafe: Array<[string, string]> = [
  ["slash-backslash", "/\\outside.invalid"],
  ["slash-double-backslash", "/\\\\outside.invalid"],
  ["slash-backslash-slash", "/\\/outside.invalid"],
  ["backslash-slash", "\\/outside.invalid"],
  ["double-backslash", "\\\\outside.invalid"],
  ["network reference", "//outside.invalid"],
  ["same-host network reference", "//app.invalid/workbench"],
  ["multiple leading slashes", "///outside.invalid"],
  ["tab before authority", "/\t/outside.invalid"],
  ["CR before authority", "/\r/outside.invalid"],
  ["LF before authority", "/\n/outside.invalid"],
  ["CRLF with backslash", "/\r\n\\outside.invalid"],
  ["control inside path", "/work\nbench"],
  ["NUL", "/\u0000/outside.invalid"],
  ["DEL", "/work\u007fbench"],
  ["C1 control", "/work\u0085bench"],
  ["external absolute URL", "https://outside.invalid/workbench"],
  ["script scheme", "javascript:alert(1)"],
  ["leading space", " /workbench"],
  ["empty value", ""],
];

for (const [label, input] of unsafe) {
  test(`auth return safely rejects ${label} in all three consumers`, { timeout: 6000 }, async () => {
    await checkConsumers(input, "/");
  });
}

const valid = [
  "/",
  "/workbench",
  "/skills/one?tab=files#readme",
  "/?search=two%20words#results",
  "/search?next=https://outside.invalid/path#details",
  "/skills/%E2%9C%93?sort=recent",
  "/%2f%2foutside.invalid",
  "/%5coutside.invalid?value=%0A",
  "/safe/child?filter=a%26b%3Dc#section",
  "/safe\\child?tab=one#section",
];

for (const [index, input] of valid.entries()) {
  test(`auth return preserves valid path/query/fragment navigation ${index + 1}`, { timeout: 6000 }, async () => {
    await checkConsumers(input, input);
  });
}

test("auth return rejects non-string values and keeps the root-relative contract", () => {
  for (const value of [undefined, null, [], ["/workbench"], {}, 1, "workbench"]) {
    assert.equal(getSafeReturnTo(value, APP_ORIGIN), "/");
  }
});

test("auth return rejects duplicate query values and JSON-decoded return cookies", { timeout: 6000 }, async () => {
  const login = await request("/api/login?returnTo=%2Fworkbench&returnTo=%2F%5Coutside.invalid");
  assert.equal(cookieValue(login, "return_to"), "/");
  const callback = await request(
    "/api/callback?code=offline-code&state=offline-state",
    callbackCookies(login, 'j:{"path":"/workbench"}'),
  );
  assert.equal(callback.status, 302);
  assertApplicationTarget(callback.location, "/");
  const logout = await request("/api/logout?returnTo=%2Fworkbench&returnTo=%2F%5Coutside.invalid");
  const postLogout = new URL(logout.location).searchParams.get("post_logout_redirect_uri");
  assert.ok(postLogout);
  assertApplicationTarget(postLogout, "/");
});

test("login return cookie round-trips through the actual callback parser and encoder", { timeout: 6000 }, async () => {
  const target = "/workbench?tab=details&search=two%20words#readme";
  const login = await request(`/api/login?${new URLSearchParams({ returnTo: target })}`);
  const callback = await request(
    "/api/callback?code=offline-code&state=offline-state",
    callbackCookies(login),
  );
  assert.equal(callback.status, 302);
  assertApplicationTarget(callback.location, target);
});

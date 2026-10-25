import type { Request, Response } from "express";

// Used only in the isolated auth-return test bundle, never the server build.
// Counts operations without storing any user or session data.
export const offlineAuth = {
  configRequests: 0,
  grantRequests: 0,
  upserts: 0,
  sessionWrites: 0,
  sessionClears: 0,
};

export const ISSUER_URL = "https://issuer.invalid";
export const SESSION_COOKIE = "sid";
export const SESSION_TTL = 7 * 24 * 60 * 60 * 1000;

export async function getOidcConfig() {
  offlineAuth.configRequests++;
  return {};
}

export function getSessionId(req: Request) {
  return req.cookies?.[SESSION_COOKIE];
}

export async function createSession() {
  offlineAuth.sessionWrites++;
  return "offline-only-session";
}

export async function clearSession(res: Response) {
  offlineAuth.sessionClears++;
  res.clearCookie(SESSION_COOKIE, { path: "/" });
}

export async function deleteSession() {
  offlineAuth.sessionClears++;
}

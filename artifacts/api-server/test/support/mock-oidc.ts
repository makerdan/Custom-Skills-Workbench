import { ISSUER_URL, offlineAuth } from "./mock-auth";

export function randomState() { return "offline-state"; }
export function randomNonce() { return "offline-nonce"; }
export function randomPKCECodeVerifier() { return "offline-verifier"; }
export async function calculatePKCECodeChallenge() { return "offline-challenge"; }

function providerUrl(path: string, parameters: Record<string, unknown>) {
  const result = new URL(path, ISSUER_URL);
  for (const [name, value] of Object.entries(parameters)) {
    if (value !== undefined) result.searchParams.set(name, String(value));
  }
  return result;
}

export function buildAuthorizationUrl(_config: unknown, parameters: Record<string, unknown>) {
  return providerUrl("/authorize", parameters);
}

export function buildEndSessionUrl(_config: unknown, parameters: Record<string, unknown>) {
  return providerUrl("/logout", parameters);
}

export async function authorizationCodeGrant() {
  offlineAuth.grantRequests++;
  return {
    access_token: "offline-access",
    refresh_token: "offline-refresh",
    expiresIn: () => 60,
    claims: () => ({ sub: "offline-user", email: "offline@example.invalid" }),
  };
}

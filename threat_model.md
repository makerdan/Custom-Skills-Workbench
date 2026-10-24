# Threat Model

## Project Overview

A pnpm monorepo "Skills Workbench" application. Users authenticate with Replit
OIDC, upload custom "skill" ZIP archives (extracted to text files stored in
Postgres + object storage), publish/share skill versions, and hold AI-assisted
implementation conversations about their skills via OpenAI.

Tech stack:
- API: Express 5 (TypeScript), served under `/api` (artifact `api-server`, port 8080)
- Frontend: React/Vite SPA (artifact `skills-workbench`, port 23687)
- Canvas mockup preview (artifact `mockup-sandbox`, dev-only, `/__mockup`)
- DB: PostgreSQL + Drizzle ORM (`lib/db`)
- Auth: Replit OIDC via `openid-client`, DB-backed sessions (`lib/replit-auth-web`, `api-server/src/lib/auth.ts`)
- Object storage: Google Cloud Storage via Replit sidecar, ACL in object metadata
- AI: `lib/integrations-openai-ai-server`

## Assets

- **User sessions** — DB-backed session rows keyed by a 256-bit random `sid`,
  presented via `sid` cookie or `Authorization: Bearer`. Compromise = account takeover.
- **Skill content** — private uploaded skill files (may contain proprietary text),
  object-storage ZIPs, and skill versions. Owner-scoped.
- **Conversations / questions** — AI Q&A transcripts tied to a user's skills; may
  contain project context. Owner-scoped.
- **Share tokens** — 256-bit random tokens granting unauthenticated read/download
  of a specific skill version.
- **Secrets** — `DATABASE_URL`, OpenAI key (server only), OIDC `REPL_ID`. None are
  shipped to the client bundle.

## Trust Boundaries

- **Browser → API** — all `/api/*` requests. `authMiddleware` resolves a session
  into `req.user`; every data route must enforce auth + ownership itself.
- **API → Postgres** — all queries go through Drizzle parameterized builders.
- **API → GCS sidecar** — signed URLs and object ACLs scope uploads per owner
  (owner scope = sha256(userId)).
- **API → OpenAI** — skill file contents and user questions are sent as untrusted
  reference text with prompt-isolation instructions.
- **Public / Authenticated** — only `/api/health*`, OIDC login/callback/logout,
  `/api/storage/public-objects/*`, and `/api/skills/public` + `/api/skills/shared/:token`
  are reachable unauthenticated. Everything else requires a session.

## Scan Anchors

- Production entry points: `artifacts/api-server/src/routes/*` mounted in `routes/index.ts` under `/api`.
- Auth core: `artifacts/api-server/src/lib/auth.ts`, `middlewares/authMiddleware.ts`, `routes/auth.ts`.
- Object storage / ACL: `artifacts/api-server/src/lib/objectStorage.ts`, `lib/objectAcl.ts`, `routes/storage.ts`.
- Highest-risk areas: OIDC redirect handling (`routes/auth.ts`), share-token download
  (`routes/skills.ts`), object access (`routes/storage.ts`).
- Owner-scoping pattern: every data route filters by `eq(...ownerId, req.user.id)`;
  reviewed skills/questions/conversations/workbench routes all enforce this.
- Dev-only, ignore unless proven reachable: `artifacts/mockup-sandbox` (Canvas preview).

## Threat Categories

### Spoofing / Authentication
Sessions use 256-bit random ids, httpOnly+secure+sameSite=lax cookies, PKCE +
state + nonce on the OIDC flow. Mobile token-exchange relies on PKCE binding.
`authMiddleware` clears invalid/expired sessions. Guarantee: every non-public
route must call `req.isAuthenticated()` before touching data.

### Tampering / Elevation of Privilege (Access Control)
Guarantee: every object read/write must be scoped to `req.user.id`. Reviewed
routes consistently add `eq(ownerTable.ownerId, req.user.id)` to lookups and
updates, and object uploads are owner-scoped + ACL-checked. No admin tier exists.

### Information Disclosure
Share tokens are unguessable (256-bit). Private object downloads verify owner +
private visibility. Uploaded/asked content is scanned for embedded credentials.
Logs redact share tokens and strip query strings.

### Open Redirect (Spoofing/Phishing)
OIDC `returnTo` values are validated by `getSafeReturnTo`. This validator must
reject backslash-based protocol-relative bypasses, not just `//`. See the
redirect-handling finding; the callback redirect is the reachable sink.

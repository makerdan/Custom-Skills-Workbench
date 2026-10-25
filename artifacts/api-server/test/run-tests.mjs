import { spawnSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const apiDir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
// Keep the bundled file beneath the package root so Node can resolve its
// external dependencies through this package's pnpm node_modules links.
const outputDir = await mkdtemp(path.join(apiDir, ".api-server-test-"));
const bundledTest = path.join(outputDir, "routes.test.mjs");
const bundledAuthTest = path.join(outputDir, "auth-return.test.mjs");

try {
  const common = {
    absWorkingDir: apiDir,
    bundle: true,
    platform: "node",
    format: "esm",
    packages: "external",
    alias: {
      "@workspace/db": path.join(apiDir, "test/support/mock-db.ts"),
      "@workspace/api-zod": path.resolve(apiDir, "../../lib/api-zod/src/index.ts"),
      "zod/v4": path.resolve(
        apiDir,
        "../../lib/api-zod/node_modules/zod/v4/index.js",
      ),
      zod: path.resolve(apiDir, "../../lib/api-zod/node_modules/zod/index.js"),
      "@workspace/integrations-openai-ai-server": path.join(
        apiDir,
        "test/support/mock-openai.ts",
      ),
    },
    logLevel: "silent",
  };
  await build({
    ...common,
    entryPoints: ["test/routes.test.ts"],
    outfile: bundledTest,
  });
  // Only this separate test bundle replaces issuer/session boundaries. Existing
  // API regressions keep their original dependencies and run in another worker.
  await build({
    ...common,
    entryPoints: ["test/auth-return.test.ts"],
    outfile: bundledAuthTest,
    alias: {
      ...common.alias,
      "openid-client": path.join(apiDir, "test/support/mock-oidc.ts"),
    },
    plugins: [{
      name: "offline-auth-session-boundary",
      setup(builder) {
        builder.onResolve({ filter: /^\.\.\/lib\/auth$/ }, args => {
          if (args.importer === path.join(apiDir, "src/routes/auth.ts")) {
            return { path: path.join(apiDir, "test/support/mock-auth.ts") };
          }
        });
      },
    }],
  });

  const result = spawnSync(process.execPath, ["--test", bundledTest, bundledAuthTest], {
    cwd: apiDir,
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} finally {
  await rm(outputDir, { recursive: true, force: true });
}
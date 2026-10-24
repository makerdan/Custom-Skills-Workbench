// Definition-only checks, discovered by the existing scripts test command.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

test("App Support Ops package, history and instruction boundaries", { timeout: 10000 }, () => {
  const result = spawnSync(
    "python3",
    ["-B", "scripts/app_support_ops/tests_migration.py"],
    { cwd: fileURLToPath(new URL("../../", import.meta.url)), encoding: "utf8",
      timeout: 8000, maxBuffer: 1024 * 1024 },
  );
  assert.ifError(result.error);
  assert.equal(result.signal, null);
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
});

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";

test("process observation tolerates vanished processes but rejects uncertain access", () => {
  const result = spawnSync("python3", ["-B", "scripts/failure_gate/tests_process_observation.py"], {
    cwd: fileURLToPath(new URL("../../", import.meta.url)),
    encoding: "utf8", timeout: 25000,
  });
  assert.equal(result.status, 0, result.stderr);
});

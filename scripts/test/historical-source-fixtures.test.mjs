import assert from "node:assert/strict";
import test from "node:test";
import { historicalSourceReader } from "./helpers/historical-source.mjs";

test("historical handoff closure includes its required authored uploaded input", () => {
  const read = historicalSourceReader("paired-handoff");
  const input = read(
    "attached_assets/Pasted-These-are-the-steps-to-finish-the-current-handoff-and-p_1791522438711.txt");
  assert.equal(input.length, 2594);
});

test("historical inputs fail closed rather than falling back to current files", () => {
  const read = historicalSourceReader("paired-staging");
  assert.throws(() => read("../replit.md"));
  assert.throws(() => read("/etc/passwd"));
  assert.throws(() => read("missing/authored-input.txt"),
    /missing required authored input/);
});

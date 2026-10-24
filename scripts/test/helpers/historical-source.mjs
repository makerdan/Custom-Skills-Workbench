// Historical contract TEST DATA, never canonical instructions or runtime authority.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

const pins = {
  core6: "e830b1c861659580f5efb0db4ef0db6a33c32fef07a8956261809a2eb15023b1",
  reimplementation: "1ecf03401c8e1ed80c7dd0768ceb21d05159d8dce44db597a899ded19ac3e4ef",
  "paired-handoff": "390adaa29d67a18d2ddaff8d8f65c17766e5cb12acaa5b0b7e8c94f61753fe90",
  "paired-policy": "78cb554683fc8f259cb47c807cd2c2573528036d5b5d67a0fdaab2eea5c52bc8",
  "paired-staging": "e0fa350428e592c12aa427d0ce349b7a81840b23fc36a962b932ab7bfa7635bc",
};

export function historicalSourceReader(name) {
  assert.match(name, /^[a-z0-9-]+$/);
  const packed = readFileSync(
    new URL(`../fixtures/historical-source/${name}.json.gz`, import.meta.url));
  assert.equal(createHash("sha256").update(packed).digest("hex"), pins[name]);
  const fixture = JSON.parse(gunzipSync(packed, { maxOutputLength: 32 * 1024 * 1024 }).toString("utf8"));
  assert.equal(fixture.format, "historical-source-test-data-v1");
  assert.equal(fixture.authority, false);
  assert.match(fixture.revision, /^[a-f0-9]{40}$/);
  return path => {
    assert.ok(!path.startsWith("/") && !path.split("/").includes(".."));
    const entry = fixture.files[path];
    assert.ok(entry, `Historical fixture is missing required authored input: ${path}`);
    const bytes = Buffer.from(entry.base64, "base64");
    assert.equal(createHash("sha256").update(bytes).digest("hex"), entry.sha256);
    return bytes;
  };
}

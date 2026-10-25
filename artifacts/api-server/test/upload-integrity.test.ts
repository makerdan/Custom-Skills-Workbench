import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { Readable } from "node:stream";
import { deflateRawSync } from "node:zlib";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import pathModule from "node:path";
import { ObjectStorageService } from "../src/lib/objectStorage";
import { createStorageRouter } from "../src/routes/storage";
import { createSkillsRouter } from "../src/routes/skills";
import { archiveCrc, MAX_ZIP_BYTES, parseSkillArchive, UPLOAD_RETENTION_MS } from "../src/lib/skillArchive";
import { cleanupAbandonedSkillUploads } from "../src/lib/skillUploadCleanup";

export function zipFixture(files: Array<{ path: string; content: string | Uint8Array }>, method = 0): Buffer {
  const locals: Buffer[] = [], central: Buffer[] = [];
  let offset = 0;
  for (const file of files) {
    const name = Buffer.from(file.path), content = typeof file.content === "string" ? Buffer.from(file.content) : Buffer.from(file.content);
    const packed = method === 8 ? deflateRawSync(content) : content;
    const crc = archiveCrc(content);
    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50);
    header.writeUInt16LE(20, 4); header.writeUInt16LE(0x800, 6);
    header.writeUInt16LE(method, 8);
    header.writeUInt32LE(crc, 14); header.writeUInt32LE(packed.length, 18);
    header.writeUInt32LE(content.length, 22); header.writeUInt16LE(name.length, 26);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50); entry.writeUInt16LE(20, 4); entry.writeUInt16LE(20, 6);
    header.copy(entry, 8, 6, 28); // flags through filename length share layout shifted by two
    entry.writeUInt32LE(offset, 42);
    locals.push(header, name, packed); central.push(entry, name);
    offset += header.length + name.length + packed.length;
  }
  const directory = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(directory.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, directory, end]);
}

/** Models real GCS create-only preconditions, immutable generations and metadata.
 * This is not evidence of a live cloud upload or IAM configuration.
 */
export class MemoryObjects {
  objects = new Map<string, any>();
  generation = 0;
  failSave = false;
  failRead = false;
  saves: string[] = [];
  deletes: string[] = [];
  bucket = {
    file: (name: string, options?: { generation?: string }) => this.file(name, options?.generation),
    getFiles: async ({ prefix }: { prefix: string }) => [[...this.objects.keys()]
      .filter(name => name.startsWith(prefix)).map(name => this.file(name))],
  };
  client = { bucket: () => this.bucket };
  put(name: string, bytes: Buffer, metadata: any = {}, created = new Date()) {
    const value = {
      bytes: Buffer.from(bytes), generation: String(++this.generation),
      timeCreated: created.toISOString(), contentType: "application/zip", metadata,
    };
    this.objects.set(name, value);
    this.objects.set(`${name}@${value.generation}`, value);
  }
  file(name: string, generation?: string): any {
    const key = generation ? `${name}@${generation}` : name;
    const read = () => {
      const row = this.objects.get(key);
      if (!row) throw Object.assign(new Error("missing"), { code: 404 });
      return row;
    };
    return {
      name, bucket: this.bucket,
      exists: async () => [this.objects.has(key)],
      getMetadata: async () => {
        const row = read();
        return [{ ...row, size: String(row.reportedSize ?? row.bytes.length) }];
      },
      createReadStream: () => this.failRead
        ? new Readable({ read() { this.destroy(new Error("read failed")); } })
        : Readable.from([read().bytes]),
      save: async (bytes: Buffer, options: any) => {
        if (this.failSave) throw new Error("save failed");
        assert.equal(options.preconditionOpts.ifGenerationMatch, 0);
        if (this.objects.has(name)) throw Object.assign(new Error("exists"), { code: 412 });
        this.saves.push(name);
        this.put(name, bytes, options.metadata.metadata);
      },
      delete: async () => { this.deletes.push(name); this.objects.delete(name); },
    };
  }
  service() {
    const storage = new ObjectStorageService(this.client as never);
    storage.getPrivateObjectDir = () => "/test-bucket/private";
    return storage;
  }
}

export function registerUploadIntegrityTests(fixture: any) {
  const { MemoryDatabase, withServer, request, ownerId, otherOwnerId, makeSkill, skillId, firstVersionId } = fixture;
  const files = [{ path: "SKILL.md", content: "# Accepted\nSafe guidance." }];
  const scope = createHash("sha256").update(ownerId).digest("hex");
  const id = "a1111111-1111-4111-a111-111111111111";
  const path = `/objects/uploads/${scope}/${id}`;
  const body = { name: "Integrity", versionLabel: "v1", fileName: "skill.zip", objectPath: path, files };
  const stageName = `private/uploads/${scope}/${id}`;
  const approvedName = stageName.replace("/uploads/", "/approved/");
  const contentRejections = JSON.parse(readFileSync(
    pathModule.resolve(process.cwd(), "../../test-fixtures/skill-archive-validation.json"), "utf8",
  )).contentRejections as Array<{ path: string; content?: string; bytes?: number[]; reason: string }>;

  for (const operation of ["initial", "version"]) {
    const setup = () => {
      const db = new MemoryDatabase();
      if (operation === "version") db.skills.push(makeSkill(skillId, ownerId, firstVersionId));
      const objects = new MemoryObjects(), storage = objects.service();
      objects.put(stageName, zipFixture(files));
      const url = operation === "initial" ? "/api/skills" : `/api/skills/${skillId}/versions`;
      return { db, objects, storage, url };
    };
    for (const scenario of contentRejections) {
      test(`${operation}: R1/R2/R3 direct actual-byte rejection identifies ${scenario.path}, persists nothing, corrected ZIP saves once`, async () => {
        const { db, objects, storage, url } = setup();
        objects.put(stageName, zipFixture([...files, {
          path: scenario.path, content: scenario.bytes ? new Uint8Array(scenario.bytes) : scenario.content ?? "",
        }]));
        await withServer({ id: ownerId }, [createSkillsRouter(db, storage), createStorageRouter(storage, db)], async (base: string) => {
          const result = await request(base, url, { method: "POST", body });
          assert.equal(result.status, 400);
          const diagnostic = (await result.json()).error;
          assert.ok(diagnostic.includes(scenario.path));
          assert.ok(diagnostic.includes(scenario.reason));
          assert.match(diagnostic, /rebuild the ZIP/);
          assert.doesNotMatch(diagnostic, /PRIVATE_PAYLOAD|test-bucket|private\/uploads|stack|malware/);
          assert.equal(db.versions.length, 0);
          assert.equal(objects.saves.length, 0);
          assert.equal(objects.objects.has(approvedName), false);
          assert.equal((await request(base, `/api/storage/objects/approved/${scope}/${id}`)).status, 404);
          objects.put(stageName, zipFixture(files));
          assert.equal((await request(base, url, { method: "POST", body })).status, 201);
          assert.equal((await request(base, url, { method: "POST", body })).status, 201);
          assert.equal(db.versions.length, 1);
          assert.equal(objects.saves.filter(s => s === approvedName).length, 1);
        });
      });
    }
    test(`${operation}: R2/R3 manifest diagnostics distinguish extension and NUL before storage`, async () => {
      const { db, objects, storage, url } = setup();
      await withServer({ id: ownerId }, [createSkillsRouter(db, storage)], async (base: string) => {
        for (const scenario of contentRejections.filter(s => !s.bytes || s.bytes.includes(0))) {
          const result = await request(base, url, { method: "POST", body: {
            ...body, files: [...files, {
              path: scenario.path,
              content: scenario.bytes ? String.fromCharCode(...scenario.bytes) : scenario.content,
            }],
          } });
          assert.equal(result.status, 400);
          const diagnostic = (await result.json()).error;
          assert.ok(diagnostic.includes(scenario.path));
          assert.ok(diagnostic.includes(scenario.reason));
          assert.equal(db.versions.length, 0);
          assert.equal(objects.saves.length, 0);
        }
      });
    });
    test(`${operation}: verified ZIP bytes freeze, concurrent retries converge, staging overwrite cannot replace saved/shared bytes`, async () => {
      const { db, objects, storage, url } = setup();
      await withServer({ id: ownerId }, [createSkillsRouter(db, storage), createStorageRouter(storage, db)], async (base: string) => {
        const results = await Promise.all([1, 2].map(() => request(base, url, { method: "POST", body })));
        assert.deepEqual(results.map(r => r.status), [201, 201]);
        assert.equal(db.versions.length, 1);
        assert.equal(db.versions[0].id, id);
        assert.equal(db.versions[0].objectPath, path.replace("/uploads/", "/approved/"));
        assert.deepEqual(db.versions[0].files, files);
        const original = Buffer.from(objects.objects.get(approvedName).bytes);
        objects.put(stageName, zipFixture([{ path: "SKILL.md", content: "replacement" }]));
        assert.equal((await request(base, url, { method: "POST", body })).status, 201);
        const download = await request(base, `/api/storage/objects/approved/${scope}/${id}`);
        assert.equal(download.status, 200);
        assert.deepEqual(Buffer.from(await download.arrayBuffer()), original);
        const share = await request(base, `/api/skills/${db.versions[0].skillId}/versions/${id}/share`, { method: "POST" });
        assert.equal(share.status, 200);
        const token = (await share.json()).token;
        const shared = await request(base, `/api/skills/shared/${token}/download`);
        assert.equal(shared.status, 200);
        assert.deepEqual(Buffer.from(await shared.arrayBuffer()), original);
        assert.equal((await request(base, url, { method: "POST", body: { ...body, versionLabel: "different" } })).status, 400);
        assert.equal(db.versions.length, 1);
        assert.equal(objects.saves.filter(s => s === approvedName).length, 1);
      });
    });
    for (const [label, bytes] of [
      ["forged manifest", zipFixture([{ path: "SKILL.md", content: "different" }])],
      ["invalid signature", Buffer.from("not a ZIP")],
      ["traversal", zipFixture([{ path: "../SKILL.md", content: "unsafe" }])],
      ["NFC collision", zipFixture([...files, { path: "é.md", content: "" }, { path: "e\u0301.md", content: "" }])],
      ["case collision", zipFixture([...files, { path: "skill.MD", content: "" }])],
      ["credentials", zipFixture([{ path: "SKILL.md", content: "password=RealPassword12345" }])],
      ["expansion", zipFixture([{ path: "SKILL.md", content: "x".repeat(200001) }])],
      ["unsupported file", zipFixture([...files, { path: "image.exe", content: "code" }])],
      ["file count", zipFixture([...files, ...Array.from({ length: 60 }, (_, i) => ({ path: `${i}.md`, content: "" }))])],
      ["total expansion", zipFixture([{ path: "SKILL.md", content: "x".repeat(200000) },
        ...Array.from({ length: 12 }, (_, i) => ({ path: `${i}.md`, content: "x".repeat(200000) }))], 8)],
      ["actual bytes over ceiling", Buffer.alloc(MAX_ZIP_BYTES + 1)],
      ["actual bytes with false metadata", Buffer.alloc(MAX_ZIP_BYTES + 1)],
    ] as Array<[string, Buffer]>) {
      test(`${operation}: ${label} cannot persist a version or downloadable approved object`, async () => {
        const { db, objects, storage, url } = setup();
        objects.put(stageName, bytes);
        if (label === "actual bytes with false metadata") objects.objects.get(stageName).reportedSize = 1;
        await withServer({ id: ownerId }, [createSkillsRouter(db, storage), createStorageRouter(storage, db)], async (base: string) => {
          assert.equal((await request(base, url, { method: "POST", body })).status, 400);
          assert.equal(db.versions.length, 0);
          assert.equal(objects.objects.has(approvedName), false);
          assert.equal((await request(base, `/api/storage/objects/approved/${scope}/${id}`)).status, 404);
        });
      });
    }
    test(`${operation}: storage/DB failures leave no available version, and retry recovers an orphan safely`, async () => {
      const { db, objects, storage, url } = setup();
      await withServer({ id: ownerId }, [createSkillsRouter(db, storage), createStorageRouter(storage, db)], async (base: string) => {
        objects.failRead = true;
        assert.equal((await request(base, url, { method: "POST", body })).status, 503);
        objects.failRead = false;
        objects.failSave = true;
        assert.equal((await request(base, url, { method: "POST", body })).status, 503);
        objects.failSave = false;
        db.failVersionInsert = true;
        assert.equal((await request(base, url, { method: "POST", body })).status, 503);
        assert.equal(db.versions.length, 0);
        assert.equal(objects.objects.has(approvedName), true);
        assert.equal((await request(base, `/api/storage/objects/approved/${scope}/${id}`)).status, 404);
        db.failVersionInsert = false;
        assert.equal((await request(base, url, { method: "POST", body })).status, 201);
        assert.equal(db.versions.length, 1);
      });
    });
    test(`${operation}: another owner and expired staging cannot finalize`, async () => {
      const { db, objects, storage, url } = setup();
      await withServer({ id: otherOwnerId }, [createSkillsRouter(db, storage)], async (base: string) => {
        assert.equal((await request(base, url, { method: "POST", body })).status, operation === "initial" ? 403 : 404);
      });
      objects.put(stageName, zipFixture(files), {}, new Date(Date.now() - UPLOAD_RETENTION_MS - 1));
      await withServer({ id: ownerId }, [createSkillsRouter(db, storage)], async (base: string) => {
        const expired = await request(base, url, { method: "POST", body });
        assert.equal(expired.status, 400);
        assert.equal((await expired.json()).error, "This upload is no longer available. Request a new upload.");
      });
      assert.equal(db.versions.length, 0);
      assert.equal(objects.objects.has(approvedName), false);
    });
    test(`${operation}: a missing staging object gives recovery a safe replacement path`, async () => {
      const { db, objects, storage, url } = setup();
      objects.objects.delete(stageName);
      await withServer({ id: ownerId }, [createSkillsRouter(db, storage)], async (base: string) => {
        const missing = await request(base, url, { method: "POST", body });
        assert.equal(missing.status, 400);
        assert.equal((await missing.json()).error, "This upload is no longer available. Request a new upload.");
        assert.equal(db.versions.length, 0);

        const replacementId = "f6666666-6666-4666-b666-666666666666";
        const replacementPath = `/objects/uploads/${scope}/${replacementId}`;
        objects.put(
          `private/uploads/${scope}/${replacementId}`,
          zipFixture(files),
        );
        const replacement = await request(base, url, {
          method: "POST",
          body: { ...body, objectPath: replacementPath },
        });
        assert.equal(replacement.status, 201);
        assert.equal(db.versions.length, 1);
        assert.equal(db.versions[0].id, replacementId);
      });
    });
  }

  const existingFiles = [{ path: "SKILL.md", content: "# Existing\nSaved version." }];
  const existingUploadPath = `/objects/uploads/${scope}/${firstVersionId}`;
  const existingApprovedName = `private/approved/${scope}/${firstVersionId}`;
  const seedVersion = () => ({
    id: firstVersionId,
    skillId,
    versionLabel: "v1",
    fileName: "existing.zip",
    objectPath: existingUploadPath.replace("/uploads/", "/approved/"),
    files: existingFiles,
    shareToken: null,
    shareCreatedAt: null,
    uploadedAt: new Date("2026-01-01T00:00:00.000Z"),
  });
  const seedLabelConflict = () => {
    const db = new MemoryDatabase();
    db.skills.push(makeSkill(skillId, ownerId, firstVersionId));
    db.versions.push(seedVersion());
    const objects = new MemoryObjects();
    objects.put(existingApprovedName, zipFixture(existingFiles));
    return { db, objects, storage: objects.service() };
  };
  const versionRequest = (
    uploadId: string,
    versionLabel: string,
    uploadFiles: typeof files,
  ) => {
    const objectPath = `/objects/uploads/${scope}/${uploadId}`;
    const requestBody = {
      versionLabel,
      fileName: "skill.zip",
      objectPath,
      files: uploadFiles,
    };
    return { objectPath, requestBody };
  };
  const stageVersion = (
    objects: MemoryObjects,
    objectPath: string,
    uploadFiles: typeof files,
  ) => {
    const [, , , fileScope, uploadId] = objectPath.split("/");
    objects.put(`private/uploads/${fileScope}/${uploadId}`, zipFixture(uploadFiles));
  };

  test("R1/R2 sequential duplicate version labels return 409, preserve the winner, and recover after correction", async () => {
    const { db, objects, storage } = seedLabelConflict();
    const candidateFiles = [{ path: "SKILL.md", content: "# Candidate\nNew contents." }];
    const distinctUploadId = "b2222222-2222-4222-b222-222222222222";
    const duplicate = versionRequest(distinctUploadId, "v1", candidateFiles);
    stageVersion(objects, duplicate.objectPath, candidateFiles);
    const originalBytes = Buffer.from(objects.objects.get(existingApprovedName).bytes);

    await withServer(
      { id: ownerId },
      [createSkillsRouter(db, storage), createStorageRouter(storage, db)],
      async (base: string) => {
        const conflict = await request(base, `/api/skills/${skillId}/versions`, {
          method: "POST",
          body: duplicate.requestBody,
        });
        assert.equal(conflict.status, 409);
        assert.match((await conflict.json()).error, /choose a different label/i);
        assert.equal(db.versions.length, 1);
        assert.equal(db.versions[0].id, firstVersionId);
        assert.deepEqual(db.versions[0].files, existingFiles);
        assert.equal(db.skills[0].currentVersionId, firstVersionId);
        assert.deepEqual(
          Buffer.from(objects.objects.get(existingApprovedName).bytes),
          originalBytes,
        );

        const corrected = versionRequest(distinctUploadId, "v2", candidateFiles);
        const saved = await request(base, `/api/skills/${skillId}/versions`, {
          method: "POST",
          body: corrected.requestBody,
        });
        assert.equal(saved.status, 201);
        const savedVersion = await saved.json();
        assert.equal(savedVersion.id, distinctUploadId);
        assert.equal(savedVersion.versionLabel, "v2");
        assert.equal(db.versions.length, 2);
        assert.equal(db.skills[0].currentVersionId, distinctUploadId);

        const replay = await request(base, `/api/skills/${skillId}/versions`, {
          method: "POST",
          body: corrected.requestBody,
        });
        assert.equal(replay.status, 201);
        assert.deepEqual(await replay.json(), savedVersion);
        assert.equal(db.versions.length, 2);
        assert.equal(db.skills[0].currentVersionId, distinctUploadId);
      },
    );
  });

  test("R1/R2 competing distinct uploads with one version label produce one winner and one conflict", async () => {
    const { db, objects, storage } = seedLabelConflict();
    const contenders = [
      {
        uploadId: "c3333333-3333-4333-b333-333333333333",
        files: [{ path: "SKILL.md", content: "# Candidate A\nFirst upload." }],
      },
      {
        uploadId: "d4444444-4444-4444-b444-444444444444",
        files: [{ path: "SKILL.md", content: "# Candidate B\nSecond upload." }],
      },
    ].map((candidate) => ({
      ...candidate,
      ...versionRequest(candidate.uploadId, "v2", candidate.files),
    }));
    for (const contender of contenders) {
      stageVersion(objects, contender.objectPath, contender.files);
    }

    await withServer(
      { id: ownerId },
      [createSkillsRouter(db, storage)],
      async (base: string) => {
        const responses = await Promise.all(
          contenders.map((contender) =>
            request(base, `/api/skills/${skillId}/versions`, {
              method: "POST",
              body: contender.requestBody,
            }),
          ),
        );
        assert.deepEqual(
          responses.map((response) => response.status).sort(),
          [201, 409],
        );
        const winnerIndex = responses.findIndex((response) => response.status === 201);
        const winner = await responses[winnerIndex].json();
        const winningInput = contenders[winnerIndex];
        assert.equal(winner.id, winningInput.uploadId);
        assert.equal(db.versions.length, 2);
        assert.equal(
          db.versions.filter((version: { versionLabel: string }) => version.versionLabel === "v2").length,
          1,
        );
        assert.deepEqual(
          db.versions.find((version: { id: string }) => version.id === winner.id).files,
          winningInput.files,
        );
        assert.equal(db.skills[0].currentVersionId, winner.id);
        assert.equal(db.versions[0].id, firstVersionId);
        assert.deepEqual(db.versions[0].files, existingFiles);
      },
    );
  });

  test("R2 a wrapped non-label uniqueness violation remains a service error", async () => {
    const { db, objects, storage } = seedLabelConflict();
    const candidateFiles = [{ path: "SKILL.md", content: "# Candidate\nNew contents." }];
    const candidate = versionRequest(
      "e5555555-5555-4555-b555-555555555555",
      "v2",
      candidateFiles,
    );
    stageVersion(objects, candidate.objectPath, candidateFiles);
    db.versionInsertError = new Error("Failed query", {
      cause: Object.assign(
        new Error("duplicate key value violates unique constraint"),
        { code: "23505", constraint: "skill_versions_pkey" },
      ),
    });

    await withServer(
      { id: ownerId },
      [createSkillsRouter(db, storage)],
      async (base: string) => {
        const response = await request(base, `/api/skills/${skillId}/versions`, {
          method: "POST",
          body: candidate.requestBody,
        });
        assert.equal(response.status, 503);
        assert.match((await response.json()).error, /Retry the same upload/i);
        assert.equal(db.versions.length, 1);
        assert.equal(db.versions[0].id, firstVersionId);
        assert.equal(db.skills[0].currentVersionId, firstVersionId);
      },
    );
  });

  test("R2 actual-byte diagnostics are bounded and redact credential-shaped filenames", async () => {
    const token = `ghp_${"t".repeat(24)}`;
    const path = `${token}-${"x".repeat(350)}\u202e.png`;
    await assert.rejects(parseSkillArchive(zipFixture([...files, { path, content: "PRIVATE_PAYLOAD" }])), (error: Error) => {
      assert.ok(error.message.length < 500);
      assert.match(error.message, /\[redacted\]/);
      assert.ok(!error.message.includes(token));
      assert.doesNotMatch(error.message, /PRIVATE_PAYLOAD|\u202e/);
      return true;
    });
    const unicode = [{ path: "SKILL.md", content: "# Café 日本語" }, { path: "__MACOSX/notes.MD", content: "Text" }];
    assert.deepEqual(await parseSkillArchive(zipFixture(unicode, 8)), unicode);
  });

  test("actual transfer boundaries, false declarations, transfer retries, expiry, ownership and staging quarantine", async () => {
    const db = new MemoryDatabase(), objects = new MemoryObjects(), storage = objects.service();
    await withServer({ id: ownerId }, [createStorageRouter(storage, db)], async (base: string) => {
      const grant = async (size: number) => {
        const result = await request(base, "/api/storage/uploads/request-url", {
          method: "POST", body: { name: "skill.zip", size, contentType: "application/zip" },
        });
        assert.equal(result.status, 200);
        return result.json();
      };
      const put = (url: string, bytes: Buffer) => fetch(base + url, {
        method: "PUT", headers: { "Content-Type": "application/zip" }, body: bytes,
      });
      const max = await grant(MAX_ZIP_BYTES);
      assert.equal((await put(max.uploadURL, Buffer.alloc(MAX_ZIP_BYTES))).status, 204);
      assert.equal((await put(max.uploadURL, Buffer.alloc(MAX_ZIP_BYTES))).status, 204);
      assert.equal((await put(max.uploadURL, Buffer.alloc(MAX_ZIP_BYTES, 1))).status, 400);
      const falseSize = await grant(1);
      assert.equal((await put(falseSize.uploadURL, Buffer.alloc(2))).status, 400);
      assert.equal((await put(falseSize.uploadURL, Buffer.alloc(MAX_ZIP_BYTES + 1))).status, 413);
      const chunked = await fetch(base + falseSize.uploadURL, {
        method: "PUT", headers: { "Content-Type": "application/zip" },
        body: Readable.from([Buffer.alloc(MAX_ZIP_BYTES), Buffer.alloc(1)]), duplex: "half",
      } as any);
      assert.equal(chunked.status, 413);
      assert.equal(objects.objects.has(`private/${falseSize.objectPath.slice("/objects/".length)}`), false);
      assert.equal((await request(base, `/api/storage/objects/${max.objectPath.slice("/objects/".length)}`)).status, 403);
      const sessionName = `private/${falseSize.objectPath.slice("/objects/".length)}.session`;
      objects.objects.get(sessionName).metadata.expires = "1";
      assert.equal((await put(falseSize.uploadURL, Buffer.alloc(1))).status, 400);
      await withServer({ id: otherOwnerId }, [createStorageRouter(storage, db)], async (other: string) => {
        const result = await fetch(other + max.uploadURL, { method: "PUT", headers: { "Content-Type": "application/zip" }, body: Buffer.alloc(1) });
        assert.equal(result.status, 403);
      });
    });
  });

  test("bounded parser supports deflate and rejects CRC, descriptors, symlinks, encryption, unsupported methods and expansion lies", async () => {
    assert.deepEqual(await parseSkillArchive(zipFixture(files, 8)), files);
    const valid = zipFixture(files);
    const central = valid.readUInt32LE(valid.length - 6);
    const cases: Buffer[] = [];
    const badCrc = Buffer.from(valid); badCrc[30 + Buffer.byteLength(files[0].path)] ^= 1; cases.push(badCrc);
    const symlink = Buffer.from(valid); symlink.writeUInt32LE(0xa000 << 16 >>> 0, central + 38); cases.push(symlink);
    const encrypted = Buffer.from(valid); encrypted.writeUInt16LE(0x801, central + 8); cases.push(encrypted);
    const unsupported = zipFixture(files, 99); cases.push(unsupported);
    const malformed = Buffer.from(valid); malformed.writeUInt32LE(0xffffffff, central + 42); cases.push(malformed);
    const bomb = zipFixture([{ path: "SKILL.md", content: "x".repeat(200001) }], 8);
    const bombCentral = bomb.readUInt32LE(bomb.length - 6);
    bomb.writeUInt32LE(1, 22); bomb.writeUInt32LE(1, bombCentral + 24); cases.push(bomb);
    for (const bytes of cases) await assert.rejects(parseSkillArchive(bytes));
  });

  test("cleanup retains accepted approved bytes and removes abandoned staging/session/orphan objects after 30 days", async () => {
    const objects = new MemoryObjects(), storage = objects.service();
    const old = new Date(Date.now() - UPLOAD_RETENTION_MS - 1000);
    objects.put(stageName, zipFixture(files), {}, old);
    objects.put(`${stageName}.session`, Buffer.alloc(0), {}, old);
    objects.put(approvedName, zipFixture(files), {}, old);
    const result = await cleanupAbandonedSkillUploads({
      objectStorage: storage, findSavedPaths: async () => new Set([path.replace("/uploads/", "/approved/")]),
    });
    assert.equal(result.saved, 1);
    assert.equal(result.deleted, 2);
    assert.equal(objects.objects.has(approvedName), true);
  });

  test("cleanup recheck protects an approval committed after candidate enumeration; failed deletion remains retryable", async () => {
    const old = new Date(Date.now() - UPLOAD_RETENTION_MS - 1000);
    let deleted = 0;
    const result = await cleanupAbandonedSkillUploads({
      objectStorage: {
        listSkillUploadObjects: async () => [{ objectPath: path.replace("/uploads/", "/approved/"), createdAt: old }],
        deleteSkillUploadObject: async () => { deleted++; },
      },
      findSavedPaths: async () => new Set(),
      deleteIfUnreferenced: async () => false,
    });
    assert.equal(result.saved, 1); assert.equal(deleted, 0);
    const failure = await cleanupAbandonedSkillUploads({
      objectStorage: {
        listSkillUploadObjects: async () => [{ objectPath: path, createdAt: old }],
        deleteSkillUploadObject: async () => { throw new Error("temporary storage outage"); },
      },
      findSavedPaths: async () => new Set(),
    });
    assert.equal(failure.failed, 1); assert.equal(failure.deleted, 0);
  });
}

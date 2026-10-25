import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { registerStorageStreamTests } from "./storage-streams.test";
import { registerPoolErrorTests } from "./pool-errors.test";
import { cascadeFixture } from "./support/cascade-fixture";
import { registerUploadIntegrityTests, zipFixture, MemoryObjects } from "./upload-integrity.test";
import express from "express";
import { getTableName } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";

import {
  conversationTurnsTable,
  conversationsTable,
  questionsTable,
  skillVersionsTable,
  skillsTable,
} from "@workspace/db";
import healthRouter from "../src/routes/health";
import { createQuestionsRouter } from "../src/routes/questions";
import { createConversationsRouter } from "../src/routes/conversations";
import { createSkillsRouter } from "../src/routes/skills";
import { createStorageRouter } from "../src/routes/storage";
import { createWorkbenchRouter } from "../src/routes/workbench";
import {
  ABANDONED_UPLOAD_RETENTION_MS,
  cleanupAbandonedSkillUploads,
} from "../src/lib/skillUploadCleanup";
import {
  ObjectOwnershipError,
  setObjectAclPolicy,
} from "../src/lib/objectAcl";
import {
  ObjectStorageService,
  SharedObjectAccessError,
} from "../src/lib/objectStorage";

registerStorageStreamTests(app => app.listen(0, "127.0.0.1"));
registerPoolErrorTests(app => app.listen(0, "127.0.0.1"));

const ownerId = "owner-aaaaaaaa";
const otherOwnerId = "owner-bbbbbbbb";
const skillId = "10000000-0000-4000-8000-000000000001";
const otherSkillId = "20000000-0000-4000-8000-000000000002";
const firstVersionId = "30000000-0000-4000-8000-000000000003";
const secondVersionId = "40000000-0000-4000-8000-000000000004";
const savedQuestionId = "50000000-0000-4000-8000-000000000005";
const newlyCreatedVersionId = "80000000-0000-4000-8000-000000000008";
const testDate = new Date("2026-01-02T03:04:05.000Z");
const sharedValidationCases = JSON.parse(
  readFileSync(
    path.resolve(
      process.cwd(),
      "../../test-fixtures/skill-archive-validation.json",
    ),
    "utf8",
  ),
) as {
  supportedExtensions: string[];
  invalidArchives: Array<{
    name: string;
    files: SkillFileFixture[];
    serverErrorIncludes: string;
  }>;
};

type User = { id: string } | null;
type CapturedLogRecord = {
  level: "warn";
  fields: Record<string, unknown>;
  message: string;
};

function paramFor(
  sql: string,
  params: unknown[],
  table: string,
  column: string,
): unknown {
  const escapedTable = table.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const escapedColumn = column.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = sql.match(
    new RegExp(`"${escapedTable}"\\."${escapedColumn}"\\s*=\\s*\\$(\\d+)`),
  );
  return match ? params[Number(match[1]) - 1] : undefined;
}

class MemoryQuery {
  selection: unknown;
  table: unknown;
  joins: unknown[] = [];
  condition: unknown;
  maxRows: number | undefined;
  skipRows = 0;
  distinct = false;
  ordering: unknown[] = [];

  constructor(
    private readonly database: MemoryDatabase,
    selection: unknown,
  ) {
    this.selection = selection;
  }

  from(table: unknown) {
    this.table = table;
    return this;
  }

  innerJoin(table: unknown) {
    this.joins.push(table);
    return this;
  }

  where(condition: unknown) {
    this.condition = condition;
    return this;
  }

  orderBy(...ordering: unknown[]) {
    this.ordering = ordering;
    return this;
  }

  limit(maxRows: number) {
    this.maxRows = maxRows;
    return this;
  }

  for(_strength: string) {
    return this;
  }

  offset(skipRows: number) {
    this.skipRows = skipRows;
    return this;
  }

  then(resolve: (value: unknown[]) => unknown, reject: (error: unknown) => unknown) {
    return Promise.resolve()
      .then(() => this.database.execute(this))
      .then(resolve, reject);
  }
}

class MemoryDatabase {
  readonly queries: Array<{ table: string; sql: string; params: unknown[] }> = [];
  readonly updates: Array<{ table: string; sql: string; params: unknown[] }> = [];
  readonly inserted: Array<{ table: string; values: Record<string, unknown> }> = [];
  transactionCalls = 0;
  skills: Array<Record<string, any>> = [];
  versions: Array<Record<string, any>> = [];
  questions: Array<Record<string, any>> = [];
  conversations: Array<Record<string, any>> = [];
  conversationTurns: Array<Record<string, any>> = [];
  generatedId = 0;
  failVersionInsert = false;
  versionInsertError: unknown = null;
  private transactionQueue: Promise<unknown> = Promise.resolve();

  async transaction() {
    this.transactionCalls += 1;
    throw new Error("Unexpected database transaction in validation test");
  }

  select(selection?: unknown) {
    return new MemoryQuery(this, selection);
  }

  selectDistinct(selection?: unknown) {
    const query = new MemoryQuery(this, selection);
    query.distinct = true;
    return query;
  }

  async transaction<T>(callback: (tx: this) => Promise<T>): Promise<T> {
    return callback(this);
  }

  execute(query: MemoryQuery): unknown[] {
    if (!(query instanceof MemoryQuery)) {
      const compiled = new PgDialect().sqlToQuery(query as never);
      assert.match(compiled.sql, /pg_advisory_xact_lock/);
      return [];
    }
    const table = getTableName(query.table as never);
    const compiled = query.condition
      ? new PgDialect().sqlToQuery(query.condition as never)
      : { sql: "", params: [] };
    const params = compiled.params as unknown[];
    this.queries.push({ table, sql: compiled.sql, params });

    if (table === getTableName(skillsTable)) {
      const owner = paramFor(compiled.sql, params, "skills", "owner_id");
      const publicFlag = paramFor(compiled.sql, params, "skills", "is_public");
      const id = paramFor(compiled.sql, params, "skills", "id");
      assert.ok(
        owner || publicFlag === true || id,
        "skill queries must filter by owner, public visibility, or a token-resolved ID",
      );
      let rows = this.skills.filter(
        (skill) =>
          (owner === undefined
            ? publicFlag === true
              ? skill.isPublic === true
              : true
            : skill.ownerId === owner) &&
          (id === undefined || skill.id === id),
      );
      const sqlText = compiled.sql;
      const readParam = (column: string, operators: string) => {
        const escaped = column.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const match = sqlText.match(
          new RegExp(`"skills"\\."${escaped}"\\s*(?:${operators})\\s*\\$(\\d+)`, "i"),
        );
        return match ? params[Number(match[1]) - 1] : undefined;
      };
      const exactFilters: Array<[string, string]> = [
        ["public_category", "publicCategory"],
        ["public_language", "publicLanguage"],
        ["public_framework", "publicFramework"],
        ["public_use_case", "publicUseCase"],
        ["public_creator_label", "publicCreatorLabel"],
      ];
      for (const [column, property] of exactFilters) {
        const filter = readParam(column, "=");
        if (filter !== undefined) {
          rows = rows.filter((skill) => skill[property] === filter);
        }
      }
      const search =
        readParam("name", "ILIKE") ?? readParam("description", "ILIKE");
      if (typeof search === "string") {
        const needle = search
          .replace(/^%|%$/g, "")
          .replaceAll("\\", "")
          .toLowerCase();
        rows = rows.filter((skill) =>
          `${skill.name ?? ""} ${skill.description ?? ""}`
            .toLowerCase()
            .includes(needle),
        );
      }
      const tagsFilter = readParam("public_tags", "@>");
      if (typeof tagsFilter === "string") {
        const requested = JSON.parse(tagsFilter) as string[];
        rows = rows.filter((skill) =>
          requested.every((tag) =>
            (skill.publicTags as string[] | undefined)?.some(
              (stored) => stored.toLowerCase() === tag,
            ),
          ),
        );
      }
      const since = readParam("published_at", ">=");
      if (since instanceof Date) {
        rows = rows.filter(
          (skill) =>
            skill.publishedAt instanceof Date && skill.publishedAt >= since,
        );
      }
      if (isCountSelection(query.selection)) {
        return [{ value: rows.length }];
      }
      if (query.ordering.length) {
        const orderSql = new PgDialect().sqlToQuery(
          query.ordering[0] as never,
        ).sql;
        rows = [...rows].sort((left, right) => {
          const delta =
            new Date(String(left.publishedAt)).getTime() -
            new Date(String(right.publishedAt)).getTime();
          return orderSql.toUpperCase().includes("DESC") ? -delta : delta;
        });
      }
      rows = rows.slice(
        query.skipRows,
        query.maxRows === undefined
          ? undefined
          : query.skipRows + query.maxRows,
      );
      if (query.selection && typeof query.selection === "object") {
        rows = rows.map((row) =>
          Object.fromEntries(
            Object.entries(query.selection as Record<string, unknown>).map(
              ([key, column]) => {
                const field = Object.entries(skillsTable).find(
                  ([, value]) => value === column,
                )?.[0];
                return [key, field ? row[field] : undefined];
              },
            ),
          ),
        );
      }
      if (query.distinct) {
        rows = [
          ...new Map(rows.map((row) => [JSON.stringify(row), row])).values(),
        ];
      }
      return rows;
    }

    if (table === getTableName(skillVersionsTable)) {
      const owner = paramFor(compiled.sql, params, "skills", "owner_id");
      if (query.joins.length > 0) {
        assert.ok(
          owner,
          "version queries joined to skills must filter by the authenticated owner",
        );
      }
      const versionId = paramFor(
        compiled.sql,
        params,
        "skill_versions",
        "id",
      );
      const requestedSkillId = paramFor(
        compiled.sql,
        params,
        "skill_versions",
        "skill_id",
      );
      const shareToken = paramFor(
        compiled.sql,
        params,
        "skill_versions",
        "share_token",
      );
      const objectPath = paramFor(compiled.sql, params, "skill_versions", "object_path");
      let rows = this.versions.filter(
        (version) =>
          (owner === undefined || version.ownerId === owner ||
            this.skills.some(skill => skill.id === version.skillId && skill.ownerId === owner)) &&
          (objectPath === undefined || version.objectPath === objectPath) &&
          (versionId === undefined || version.id === versionId) &&
          (requestedSkillId === undefined ||
            version.skillId === requestedSkillId) &&
          (shareToken === undefined || version.shareToken === shareToken),
      );
      if (isCountSelection(query.selection)) {
        return [{ value: rows.length }];
      }
      if (
        query.selection &&
        typeof query.selection === "object" &&
        "version" in query.selection
      ) {
        rows = rows.map((version) => ({ version }));
      } else if (
        query.selection &&
        typeof query.selection === "object" &&
        "versionId" in query.selection
      ) {
        rows = rows.map((version) => ({
          skillId: version.skillId,
          skillName: version.skillName,
          versionId: version.id,
          versionLabel: version.versionLabel,
          files: version.files,
        }));
      }
      return rows;
    }

    if (table === getTableName(questionsTable)) {
      const owner = paramFor(
        compiled.sql,
        params,
        "skill_questions",
        "owner_id",
      );
      assert.ok(owner, "question queries must filter by the authenticated owner");
      const rows = this.questions.filter(
        (question) => question.ownerId === owner,
      );
      return isCountSelection(query.selection)
        ? [{ value: rows.length }]
        : rows;
    }

    if (table === getTableName(conversationsTable)) {
      const owner = paramFor(
        compiled.sql,
        params,
        "skill_conversations",
        "owner_id",
      );
      const id = paramFor(compiled.sql, params, "skill_conversations", "id");
      assert.ok(owner, "conversation queries must filter by the authenticated owner");
      let rows = this.conversations.filter(
        (conversation) =>
          conversation.ownerId === owner &&
          (id === undefined || conversation.id === id),
      );
      if (query.joins.length > 0) {
        rows = rows
          .filter((conversation) => {
            const skill = this.skills.find((item) => item.id === conversation.skillId);
            const version = this.versions.find(
              (item) =>
                item.id === conversation.skillVersionId &&
                item.skillId === conversation.skillId,
            );
            return skill?.ownerId === owner && Boolean(version);
          })
          .map((conversation) => ({
            ...conversation,
            skillName: this.skills.find((item) => item.id === conversation.skillId)?.name,
            versionLabel: this.versions.find((item) => item.id === conversation.skillVersionId)?.versionLabel,
          }));
      }
      if (query.ordering.length > 0) {
        const orderSql = new PgDialect().sqlToQuery(query.ordering[0] as never).sql;
        rows = [...rows].sort((left, right) => {
          const delta =
            new Date(left.updatedAt).getTime() - new Date(right.updatedAt).getTime();
          return orderSql.toUpperCase().includes("DESC") ? -delta : delta;
        });
      }
      rows = rows.slice(
        query.skipRows,
        query.maxRows === undefined ? undefined : query.skipRows + query.maxRows,
      );
      if (query.selection && typeof query.selection === "object") {
        rows = rows.map((row) =>
          Object.fromEntries(
            Object.entries(query.selection as Record<string, unknown>).map(
              ([key, column]) => {
                const field = Object.entries(conversationsTable).find(
                  ([, value]) => value === column,
                )?.[0];
                if (field) return [key, row[field]];
                if (column === skillsTable.name) return [key, row.skillName];
                if (column === skillVersionsTable.versionLabel) return [key, row.versionLabel];
                return [key, undefined];
              },
            ),
          ),
        );
      }
      return rows;
    }

    if (table === getTableName(conversationTurnsTable)) {
      const conversationId = paramFor(
        compiled.sql,
        params,
        "skill_conversation_turns",
        "conversation_id",
      );
      const inClause = compiled.sql.match(
        /"skill_conversation_turns"\."conversation_id"\s+in\s+\(([^)]+)\)/i,
      )?.[1];
      const ids = inClause
        ? [...inClause.matchAll(/\$(\d+)/g)].map(
            (match) => params[Number(match[1]) - 1],
          )
        : [];
      assert.ok(
        conversationId || ids.length > 0,
        "turn queries must filter by a conversation ID",
      );
      let rows = this.conversationTurns.filter((turn) =>
        conversationId === undefined
          ? ids.includes(turn.conversationId)
          : turn.conversationId === conversationId,
      );
      if (query.ordering.length > 0) {
        const orderSql = new PgDialect().sqlToQuery(query.ordering[0] as never).sql;
        rows = [...rows].sort((left, right) =>
          orderSql.toUpperCase().includes("DESC")
            ? right.sequence - left.sequence
            : left.sequence - right.sequence,
        );
      }
      if (query.selection && typeof query.selection === "object") {
        rows = rows.map((row) =>
          Object.fromEntries(
            Object.entries(query.selection as Record<string, unknown>).map(
              ([key, column]) => {
                const field = Object.entries(conversationTurnsTable).find(
                  ([, value]) => value === column,
                )?.[0];
                return [key, field ? row[field] : undefined];
              },
            ),
          ),
        );
      }
      return rows;
    }

    throw new Error(`Unexpected query table: ${table}`);
  }

  insert(table: unknown) {
    return {
      values: (values: Record<string, unknown>) => {
        const tableName = getTableName(table as never);
        const records = (Array.isArray(values) ? values : [values]) as Array<
          Record<string, unknown>
        >;
        let ignoreConflict = false;
        const createRows = async () => {
          if (this.failVersionInsert && tableName === getTableName(skillVersionsTable)) throw new Error("DB failure");
          if (this.versionInsertError && tableName === getTableName(skillVersionsTable)) {
            throw this.versionInsertError;
          }
          const rows: Array<Record<string, any>> = [];
          for (const record of records) {
            if (
              tableName === getTableName(skillVersionsTable) &&
              this.versions.some(
                (version) =>
                  version.skillId === record.skillId &&
                  version.versionLabel === record.versionLabel,
              )
            ) {
              const postgresError = Object.assign(
                new Error("duplicate key value violates unique constraint"),
                { code: "23505", constraint: "skill_versions_skill_label_idx" },
              );
              throw new Error("Failed query", { cause: postgresError });
            }
            this.inserted.push({ table: tableName, values: record });
            if (
              ignoreConflict &&
              tableName === getTableName(conversationsTable) &&
              record.legacyQuestionId &&
              this.conversations.some(
                (conversation) =>
                  conversation.legacyQuestionId === record.legacyQuestionId,
              )
            ) {
              continue;
            }
            const id =
              record.id ??
              (tableName === getTableName(skillsTable)
                ? skillId
                : tableName === getTableName(skillVersionsTable)
                  ? this.versions.length === 0
                    ? firstVersionId
                    : newlyCreatedVersionId
                  : tableName === getTableName(questionsTable)
                    ? savedQuestionId
                    : `90000000-0000-4000-8000-${String(++this.generatedId).padStart(12, "0")}`);
            const row = {
              ...record,
              id,
              parentConversationId: record.parentConversationId ?? null,
              branchFromSequence: record.branchFromSequence ?? null,
              legacyQuestionId: record.legacyQuestionId ?? null,
              projectName: record.projectName ?? null,
              contextStartSequence: record.contextStartSequence ?? 0,
              createdAt: record.createdAt ?? testDate,
              updatedAt: record.updatedAt ?? testDate,
              uploadedAt: record.uploadedAt ?? testDate,
            };
            if (tableName === getTableName(skillsTable)) this.skills.push(row);
            if (tableName === getTableName(skillVersionsTable)) this.versions.push(row);
            if (tableName === getTableName(questionsTable)) this.questions.push(row);
            if (tableName === getTableName(conversationsTable)) this.conversations.push(row);
            if (tableName === getTableName(conversationTurnsTable)) {
              this.conversationTurns.push(row);
            }
            rows.push(row);
          }
          return rows;
        };
        const chain = {
          onConflictDoNothing: () => {
            ignoreConflict = true;
            return chain;
          },
          returning: createRows,
          then: (
            resolve: (value: unknown[]) => unknown,
            reject: (error: unknown) => unknown,
          ) => Promise.resolve().then(createRows).then(resolve, reject),
        };
        return chain;
      },
    };
  }

  update(table: unknown) {
    const tableName = getTableName(table as never);
    return {
      set: (values: Record<string, unknown>) => ({
        where: (condition: unknown) => {
          const applyUpdate = async () => {
            const compiled = new PgDialect().sqlToQuery(condition as never);
            const params = compiled.params as unknown[];
            this.updates.push({ table: tableName, sql: compiled.sql, params });
            if (
              tableName !== getTableName(skillsTable) &&
              tableName !== getTableName(skillVersionsTable) &&
              tableName !== getTableName(conversationsTable)
            ) {
              throw new Error(`Unexpected update table: ${tableName}`);
            }
            const isSkillsTable = tableName === getTableName(skillsTable);
            const isVersionTable =
              tableName === getTableName(skillVersionsTable);
            const tableSql =
              isSkillsTable
                ? "skills"
                : isVersionTable
                  ? "skill_versions"
                  : "skill_conversations";
            const id = paramFor(compiled.sql, params, tableSql, "id");
            const owner = paramFor(compiled.sql, params, "skills", "owner_id");
            const skillId = paramFor(compiled.sql, params, "skill_versions", "skill_id");
            const targetRows = isSkillsTable
              ? this.skills
              : isVersionTable
                ? this.versions
                : this.conversations;
            const scopedOwner =
              paramFor(compiled.sql, params, tableSql, "owner_id") ?? owner;
            const matches = targetRows.filter(
              (row) =>
                (id === undefined || row.id === id) &&
                (scopedOwner === undefined || row.ownerId === scopedOwner) &&
                (skillId === undefined || row.skillId === skillId),
            );
            for (const skill of matches) Object.assign(skill, values);
            return matches;
          };
          return {
            returning: applyUpdate,
            then: (
              resolve: (value: unknown[]) => unknown,
              reject: (error: unknown) => unknown,
            ) => Promise.resolve().then(applyUpdate).then(resolve, reject),
          };
        },
      }),
    };
  }

  delete(table: unknown) {
    const tableName = getTableName(table as never);
    return {
      where: (condition: unknown) => {
        const remove = async () => {
          const compiled = new PgDialect().sqlToQuery(condition as never);
          const params = compiled.params as unknown[];
          const sqlTable =
            tableName === getTableName(conversationsTable)
              ? "skill_conversations"
              : "skill_questions";
          const id = paramFor(compiled.sql, params, sqlTable, "id");
          const owner = paramFor(compiled.sql, params, sqlTable, "owner_id");
          const rows =
            tableName === getTableName(conversationsTable)
              ? this.conversations
              : this.questions;
          const removed = rows.filter(
            (row) =>
              (id === undefined || row.id === id) &&
              (owner === undefined || row.ownerId === owner),
          );
          rows.splice(0, rows.length, ...rows.filter((row) => !removed.includes(row)));
          if (tableName === getTableName(conversationsTable)) {
            const removedIds = new Set(removed.map((row) => row.id));
            for (const child of this.conversations) {
              if (removedIds.has(child.parentConversationId)) {
                child.parentConversationId = null;
              }
            }
            this.conversationTurns = this.conversationTurns.filter(
              (turn) => !removedIds.has(turn.conversationId),
            );
          }
          return removed;
        };
        return {
          returning: remove,
          then: (
            resolve: (value: unknown[]) => unknown,
            reject: (error: unknown) => unknown,
          ) => Promise.resolve().then(remove).then(resolve, reject),
        };
      },
    };
  }

  transaction<T>(callback: (transaction: MemoryDatabase) => Promise<T>) {
    const run = this.transactionQueue.then(async () => {
      const skills = structuredClone(this.skills), versions = structuredClone(this.versions);
      try { return await callback(this); }
      catch (error) { this.skills = skills; this.versions = versions; throw error; }
    });
    this.transactionQueue = run.catch(() => {});
    return run;
  }
}

function isCountSelection(selection: unknown): boolean {
  if (selection === null || typeof selection !== "object" || !("value" in selection)) {
    return false;
  }
  const value = selection.value;
  return value !== null && typeof value === "object" && "queryChunks" in value;
}

function makeSkill(id: string, owner: string, currentVersionId: string) {
  return {
    id,
    ownerId: owner,
    name: owner === ownerId ? "Private skill A" : "Private skill B",
    description: null,
    isPublic: false,
    publicCategory: null,
    publicLanguage: null,
    publicFramework: null,
    publicUseCase: null,
    publicTags: [],
    publicCreatorLabel: null,
    publishedAt: null,
    currentVersionId,
    createdAt: testDate,
    updatedAt: testDate,
  };
}

function makePublishedSkill(
  id: string,
  owner: string,
  overrides: Record<string, unknown> = {},
) {
  return {
    ...makeSkill(id, owner, firstVersionId),
    name: "Kubernetes automation patterns",
    description: "Build reliable deployment automation with Kubernetes.",
    isPublic: true,
    publicCategory: "DevOps",
    publicLanguage: "TypeScript",
    publicFramework: "Kubernetes",
    publicUseCase: "Automation",
    publicTags: ["infra", "helm"],
    publicCreatorLabel: "Studio",
    publishedAt: testDate,
    privateMarker: "PRIVATE_QUESTION_AND_ACCOUNT_DATA",
    privateObjectPath: "/objects/uploads/private/archive.zip",
    privateFiles: [{ path: "secret.txt", content: "private archive content" }],
    ...overrides,
  };
}

function makeVersion(
  id: string,
  parentSkillId: string,
  owner: string,
  versionLabel: string,
  marker: string,
) {
  return {
    id,
    skillId: parentSkillId,
    ownerId: owner,
    skillName: owner === ownerId ? "Private skill A" : "Private skill B",
    versionLabel,
    fileName: `${versionLabel}.zip`,
    objectPath: `/objects/uploads/${id}`,
    files: [
      { path: "SKILL.md", content: `# ${marker}\n${marker} guidance.` },
      { path: "notes.md", content: `${marker} supporting notes.` },
    ],
    uploadedAt: testDate,
  };
}

function makeUploadObjectPath(userId: string, objectId: string): string {
  const ownerScope = createHash("sha256").update(userId).digest("hex");
  return `/objects/uploads/${ownerScope}/${objectId}`;
}

function makeSkillUploadStorage(
  existingPolicies: Map<string, { owner: string; visibility: "private" }> =
    new Map(),
  files = skillFiles(),
) {
  const calls = {
    set: [] as Array<{
      objectPath: string;
      policy: { owner: string; visibility: "private" };
    }>,
  };
  const service = {
    readSkillUpload: async (objectPath: string, owner: string) => {
      const policy = existingPolicies.get(objectPath);
      if (policy && policy.owner !== owner) throw new ObjectOwnershipError();
      return zipFixture(files);
    },
    freezeSkillUpload: async (objectPath: string, owner: string) => {
      const approved = objectPath.replace("/uploads/", "/approved/");
      const policy = { owner, visibility: "private" as const };
      calls.set.push({ objectPath: approved, policy });
      existingPolicies.set(approved, policy);
      return approved;
    },
    trySetObjectEntityAclPolicy: async (
      objectPath: string,
      policy: { owner: string; visibility: "private" },
    ) => {
      const currentPolicy = existingPolicies.get(objectPath);
      if (
        (currentPolicy && currentPolicy.owner !== policy.owner) ||
        (!currentPolicy &&
          !objectPath.startsWith(
            `/objects/uploads/${createHash("sha256").update(policy.owner).digest("hex")}/`,
          ))
      ) {
        throw new ObjectOwnershipError();
      }
      calls.set.push({ objectPath, policy });
      existingPolicies.set(objectPath, { ...policy });
      return objectPath;
    },
  };
  return { service, calls, policies: existingPolicies };
}

function skillFiles() {
  return [
    { path: "SKILL.md", content: "# Test skill\nTest guidance." },
    { path: "notes.md", content: "Supporting notes." },
  ];
}

function makeAclObjectFile(
  initialPolicy: { owner: string; visibility: "private" } | null = null,
) {
  let metadata: Record<string, string> = initialPolicy
    ? { "custom:aclPolicy": JSON.stringify(initialPolicy) }
    : {};
  let writes = 0;
  const file = {
    name: "private/uploads/test.zip",
    exists: async () => [true],
    getMetadata: async () => [{ metadata }],
    setMetadata: async ({
      metadata: nextMetadata,
    }: {
      metadata: Record<string, string>;
    }) => {
      metadata = { ...metadata, ...nextMetadata };
      writes += 1;
    },
  };
  return {
    file,
    getPolicy: () => {
      const serialized = metadata["custom:aclPolicy"];
      return serialized
        ? (JSON.parse(serialized) as {
            owner: string;
            visibility: "private";
          })
        : null;
    },
    get writes() {
      return writes;
    },
  };
}

test("object storage claims only owner-scoped uploads and preserves existing owners", async () => {
  const ownObjectPath = makeUploadObjectPath(
    ownerId,
    "e0000000-0000-4000-8000-00000000000e",
  );
  const ownObject = makeAclObjectFile();
  const ownStorage = new ObjectStorageService();
  ownStorage.getObjectEntityFile = async () => ownObject.file as never;

  await ownStorage.trySetObjectEntityAclPolicy(ownObjectPath, {
    owner: ownerId,
    visibility: "private",
  });
  assert.deepEqual(ownObject.getPolicy(), {
    owner: ownerId,
    visibility: "private",
  });
  assert.equal(ownObject.writes, 1);

  const foreignObjectPath = makeUploadObjectPath(
    otherOwnerId,
    "f0000000-0000-4000-8000-00000000000f",
  );
  const foreignPolicy = { owner: otherOwnerId, visibility: "private" as const };
  for (const initialPolicy of [foreignPolicy, null]) {
    const foreignObject = makeAclObjectFile(initialPolicy);
    const storage = new ObjectStorageService();
    storage.getObjectEntityFile = async () => foreignObject.file as never;

    await assert.rejects(
      storage.trySetObjectEntityAclPolicy(foreignObjectPath, {
        owner: ownerId,
        visibility: "private",
      }),
      ObjectOwnershipError,
    );
    assert.deepEqual(foreignObject.getPolicy(), initialPolicy);
    assert.equal(foreignObject.writes, 0);
  }
});

test("the ACL setter refuses to transfer an existing object to another owner", async () => {
  const originalPolicy = { owner: otherOwnerId, visibility: "private" as const };
  const objectFile = makeAclObjectFile(originalPolicy);

  await assert.rejects(
    setObjectAclPolicy(objectFile.file as never, {
      owner: ownerId,
      visibility: "private",
    }),
    ObjectOwnershipError,
  );
  assert.deepEqual(objectFile.getPolicy(), originalPolicy);
  assert.equal(objectFile.writes, 0);
});

test("public share downloads stream only privately owned object entities without caching", async () => {
  const privateObject = makeAclObjectFile({
    owner: ownerId,
    visibility: "private",
  });
  const service = new ObjectStorageService();
  service.getObjectEntityFile = async () => privateObject.file as never;
  service.downloadObject = async (_file, cacheTtl) => {
    assert.equal(cacheTtl, 0);
    return new Response("EXACT_PRIVATE_ZIP");
  };

  const response = await service.downloadPrivateObjectEntity(
    "/objects/uploads/private.zip",
    ownerId,
  );
  assert.equal(await response.text(), "EXACT_PRIVATE_ZIP");
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.equal(response.headers.get("content-type"), "application/zip");

  for (const policy of [
    { owner: otherOwnerId, visibility: "private" as const },
    { owner: ownerId, visibility: "public" as const },
    null,
  ]) {
    const object = makeAclObjectFile(policy);
    const guarded = new ObjectStorageService();
    guarded.getObjectEntityFile = async () => object.file as never;
    guarded.downloadObject = async () => {
      throw new Error("must not stream an invalid shared object");
    };
    await assert.rejects(
      guarded.downloadPrivateObjectEntity("/objects/uploads/private.zip", ownerId),
      SharedObjectAccessError,
    );
  }
});

test("upload URL requests return API paths scoped to the authenticated owner without cloud grants", async () => {
  const objects = new MemoryObjects();
  const objectStorage = objects.service();
    await withServer(
      { id: ownerId },
      [createStorageRouter(objectStorage)],
      async (base) => {
        const response = await request(base, "/api/storage/uploads/request-url", {
          method: "POST",
          body: {
            name: "skill.zip",
            size: 100,
            contentType: "application/zip",
          },
        });
        assert.equal(response.status, 200);
        const payload = await response.json();
        const ownerScope = createHash("sha256").update(ownerId).digest("hex");
        assert.match(
          payload.objectPath,
          new RegExp(`^/objects/uploads/${ownerScope}/[a-f0-9-]{36}$`, "i"),
        );
        assert.equal(payload.uploadURL, `/api/storage/uploads/${payload.objectPath.slice("/objects/uploads/".length)}`);
      },
    );
});

test("abandoned upload cleanup deletes expired unreferenced ZIPs only", async () => {
  const now = new Date("2026-10-05T12:00:00.000Z");
  const expiredPath =
    "/objects/uploads/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/10000000-0000-4000-8000-000000000010";
  const activePath =
    "/objects/uploads/bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb/20000000-0000-4000-8000-000000000020";
  const savedPath =
    "/objects/uploads/cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc/30000000-0000-4000-8000-000000000030";
  const deleted: string[] = [];
  const result = await cleanupAbandonedSkillUploads({
    now,
    objectStorage: {
      listSkillUploadObjects: async () => [
        {
          objectPath: expiredPath,
          createdAt: new Date(now.getTime() - ABANDONED_UPLOAD_RETENTION_MS - 1),
        },
        {
          objectPath: activePath,
          createdAt: new Date(now.getTime() - ABANDONED_UPLOAD_RETENTION_MS + 1),
        },
        {
          objectPath: savedPath,
          createdAt: new Date(now.getTime() - ABANDONED_UPLOAD_RETENTION_MS - 1),
        },
      ],
      deleteSkillUploadObject: async (objectPath) => {
        deleted.push(objectPath);
      },
    },
    findSavedPaths: async (candidates) =>
      new Set(candidates.filter((path) => path === savedPath)),
  });

  assert.deepEqual(deleted, [expiredPath]);
  assert.deepEqual(result, { deleted: 1, active: 1, saved: 1, failed: 0 });
});

function makeQuestion(id: string, owner: string, question: string) {
  return {
    id,
    ownerId: owner,
    skillId: owner === ownerId ? skillId : otherSkillId,
    skillName: owner === ownerId ? "Private skill A" : "Private skill B",
    skillVersionId: owner === ownerId ? firstVersionId : secondVersionId,
    versionLabel: owner === ownerId ? "1.0" : "9.0",
    projectName: null,
    question,
    answer: `${owner} private answer`,
    createdAt: testDate,
  };
}

function makeStorage(allowedOwner: string) {
  const calls = { getFile: 0, authorize: [] as string[], download: 0 };
  const service = {
    getObjectEntityFile: async (objectPath: string) => {
      calls.getFile += 1;
      return { objectPath };
    },
    canAccessObjectEntity: async ({
      userId,
    }: {
      userId: string;
      objectFile: { objectPath: string };
    }) => {
      calls.authorize.push(userId);
      return userId === allowedOwner;
    },
    downloadObject: async () => {
      calls.download += 1;
      return new Response("private zip bytes", {
        status: 200,
        headers: { "content-type": "application/zip" },
      });
    },
  };
  return { service, calls };
}

async function withServer(
  user: User,
  routers: unknown[],
  run: (base: string) => Promise<void>,
  logRecords: CapturedLogRecord[] = [],
) {
  const app = express();
  app.use(express.json({ limit: "5mb" }));
  app.use((req, _res, next) => {
    req.isAuthenticated = () => user !== null;
    if (user) req.user = user;
    req.log = {
      error() {},
      warn(fields: Record<string, unknown>, message: string) {
        logRecords.push({ level: "warn", fields, message });
      },
    } as never;
    next();
  });
  if (routers.length > 0) app.use("/api", ...(routers as never[]));

  const server = app.listen(0, "127.0.0.1");
  try {
    await new Promise<void>((resolve, reject) => {
      const onError = (error: Error) => {
        server.off("listening", onListening);
        reject(error);
      };
      const onListening = () => {
        server.off("error", onError);
        resolve();
      };
      server.once("error", onError);
      server.once("listening", onListening);
    });

    const address = server.address();
    assert.ok(address && typeof address !== "string");
    assert.ok(address.port > 0);
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    if (server.listening) {
      await new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
    }
  }
}

async function request(
  base: string,
  path: string,
  options: { method?: string; body?: unknown } = {},
) {
  return fetch(`${base}${path}`, {
    method: options.method ?? "GET",
    headers: options.body === undefined ? {} : { "content-type": "application/json" },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
}

test("API health is healthy JSON through the artifact's /api route", async () => {
  await withServer(null, [healthRouter], async (base) => {
    const response = await request(base, "/api/healthz");

    assert.equal(response.status, 200);
    assert.match(
      response.headers.get("content-type") ?? "",
      /^application\/json(?:;|$)/i,
    );
    assert.deepEqual(await response.json(), { status: "ok" });
  });
});

test("route test servers close their ephemeral listener after success and failure", async () => {
  let successfulBase = "";
  await withServer(null, [], async (base) => {
    successfulBase = base;
  });
  await assert.rejects(fetch(successfulBase));

  let failedBase = "";
  const callbackFailure = new Error("intentional callback failure");
  await assert.rejects(
    withServer(null, [], async (base) => {
      failedBase = base;
      throw callbackFailure;
    }),
    (error) => error === callbackFailure,
  );
  await assert.rejects(fetch(failedBase));
});

type SkillFileFixture = { path: string; content: string };

const validSkillFiles: SkillFileFixture[] = [
  { path: "SKILL.md", content: "# A safe skill\n" },
];

const unsafeSkillUploadCases: Array<{
  name: string;
  files: SkillFileFixture[];
  errorPattern?: RegExp;
  errorIncludes?: string;
}> = [
  ...sharedValidationCases.invalidArchives.map((scenario) => ({
    name: scenario.name,
    files: scenario.files,
    errorIncludes: scenario.serverErrorIncludes,
  })),
  {
    name: "an unsupported file extension",
    files: [
      ...validSkillFiles,
      { path: "payload.exe", content: "not a supported text file" },
    ],
    errorPattern: /payload\.exe cannot be included: .exe is not an accepted file type/i,
  },
  {
    name: "a traversal path",
    files: [
      ...validSkillFiles,
      { path: "../secrets.md", content: "do not read" },
    ],
    errorPattern: /unsafe file path/i,
  },
  {
    name: "an absolute path",
    files: [...validSkillFiles, { path: "/tmp/notes.md", content: "outside" }],
    errorPattern: /unsafe file path/i,
  },
  {
    name: "a dot-segment path",
    files: [...validSkillFiles, { path: "folder/./notes.md", content: "ambiguous" }],
    errorPattern: /unsafe file path/i,
  },
  {
    name: "a Windows drive path",
    files: [...validSkillFiles, { path: "C:/private.md", content: "outside" }],
    errorPattern: /unsafe file path/i,
  },
  {
    name: "duplicate paths",
    files: [
      ...validSkillFiles,
      { path: "SKILL.md", content: "# shadow copy\n" },
    ],
    errorPattern: /duplicate file paths/i,
  },
  {
    name: "case-insensitive duplicate paths",
    files: [
      ...validSkillFiles,
      { path: "skill.md", content: "# shadow copy\n" },
    ],
    errorPattern: /duplicate file paths/i,
  },
  {
    name: "Unicode-normalized duplicate paths",
    files: [
      ...validSkillFiles,
      { path: "café.md", content: "composed" },
      { path: "cafe\u0301.md", content: "decomposed" },
    ],
    errorPattern: /duplicate file paths/i,
  },
  {
    name: "a provider API token",
    files: [
      {
        path: "SKILL.md",
        content: `OPENAI_API_KEY=sk-proj-${"a".repeat(28)}`,
      },
    ],
    errorPattern: /Remove passwords/i,
  },
  {
    name: "a password assignment",
    files: [
      {
        path: "SKILL.md",
        content: "password=correcthorsebatterystaple",
      },
    ],
    errorPattern: /Remove passwords/i,
  },
  {
    name: "a credential in a supporting file",
    files: [
      ...validSkillFiles,
      {
        path: "config.yaml",
        content: `access_token: ${"z".repeat(30)}`,
      },
    ],
    errorPattern: /Remove passwords/i,
  },
  {
    name: "more than 60 files",
    files: [
      ...validSkillFiles,
      ...Array.from({ length: 60 }, (_, index) => ({
        path: `reference-${index}.md`,
        content: "safe",
      })),
    ],
    errorPattern: /60/,
  },
  {
    name: "more than 2.5 MB of extracted UTF-8 text",
    files: [
      ...validSkillFiles,
      ...Array.from({ length: 13 }, (_, index) => ({
        path: `part-${index}.md`,
        content: "é".repeat(100_000),
      })),
    ],
    errorPattern: /extracted skill text is too large/i,
  },
];

const questionVersions = [
  makeVersion(firstVersionId, skillId, ownerId, "1.0", "OLD_VERSION_MARKER"),
  makeVersion(secondVersionId, skillId, ownerId, "2.0", "SELECTED_VERSION_MARKER"),
  makeVersion(
    "60000000-0000-4000-8000-000000000006",
    otherSkillId,
    otherOwnerId,
    "9.0",
    "OTHER_OWNER_MARKER",
  ),
];

for (const operation of ["create skill", "add a version"] as const) {
  for (const scenario of unsafeSkillUploadCases) {
    test(`${operation} rejects ${scenario.name} before storage ownership or database activity`, async () => {
      const database = new MemoryDatabase();
      let ownershipCalls = 0;
      const objectStorage = {
        trySetObjectEntityAclPolicy: async () => {
          ownershipCalls += 1;
        },
      };
      const body = {
        versionLabel: "1.0",
        fileName: "skill.zip",
        objectPath: "/objects/uploads/70000000-0000-4000-8000-000000000007",
        files: scenario.files,
        ...(operation === "create skill" ? { name: "Unsafe skill" } : {}),
      };
      const path =
        operation === "create skill"
          ? "/api/skills"
          : `/api/skills/${skillId}/versions`;

      await withServer(
        { id: ownerId },
        [createSkillsRouter(database as never, objectStorage as never)],
        async (base) => {
          const response = await request(base, path, {
            method: "POST",
            body,
          });
          assert.equal(response.status, 400);
          const payload = await response.json();
          assert.equal(typeof payload.error, "string");
          if (scenario.errorPattern) {
            assert.match(payload.error, scenario.errorPattern);
          }
          if (scenario.errorIncludes) {
            assert.ok(payload.error.includes(scenario.errorIncludes));
          }
        },
      );

      assert.equal(ownershipCalls, 0);
      assert.equal(database.queries.length, 0);
      assert.equal(database.transactionCalls, 0);
      assert.equal(database.inserted.length, 0);
      assert.equal(database.updates.length, 0);
    });
  }
}

test("accepts every supported extension in the shared browser validation matrix", async () => {
  const database = new MemoryDatabase();
  const files = [
    ...validSkillFiles,
    ...sharedValidationCases.supportedExtensions.map((extension) => ({
      path: `references/example${extension}`,
      content: `Text in ${extension}`,
    })),
  ];
  const storage = makeSkillUploadStorage(undefined, files);

  await withServer(
    { id: ownerId },
    [createSkillsRouter(database as never, storage.service as never)],
    async (base) => {
      const response = await request(base, "/api/skills", {
        method: "POST",
        body: {
          name: "Supported extension matrix",
          versionLabel: "1.0",
          fileName: "skill.zip",
          objectPath: makeUploadObjectPath(
            ownerId,
            "70000000-0000-4000-8000-000000000007",
          ),
          files,
        },
      });
      assert.equal(response.status, 201);
    },
  );

  assert.deepEqual(
    (database.versions[0]?.files as SkillFileFixture[]).map(
      ({ path: filePath }) => path.extname(filePath).toLowerCase(),
    ),
    [".md", ...sharedValidationCases.supportedExtensions],
  );
});

test("accepts and persists JavaScript module filenames and exact source content", async () => {
  const database = new MemoryDatabase();
  const content = "export const message = 'Hello, 世界';\nexport default message;\n";
  const modules = [
    { path: "scripts/setup.mjs", content },
    { path: "scripts/OTHER.MJS", content },
  ];
  const files = [...validSkillFiles, ...modules];
  const storage = makeSkillUploadStorage(undefined, files);

  await withServer(
    { id: ownerId },
    [createSkillsRouter(database as never, storage.service as never)],
    async (base) => {
      const response = await request(base, "/api/skills", {
        method: "POST",
        body: {
          name: "JavaScript module skill",
          versionLabel: "1.0",
          fileName: "module-skill.zip",
          objectPath: makeUploadObjectPath(
            ownerId,
            "70000000-0000-4000-8000-000000000007",
          ),
          files,
        },
      });
      assert.equal(response.status, 201);
    },
  );
  assert.deepEqual(
    (database.versions[0]?.files as SkillFileFixture[]).slice(validSkillFiles.length),
    modules,
  );
});

test("unauthenticated requests cannot list skills, versions, questions, upload URLs, or private ZIP objects", async () => {
  const database = new MemoryDatabase();
  const storage = makeStorage(ownerId);
  const skills = createSkillsRouter(database as never, {} as never);
  const questions = createQuestionsRouter(database as never, {} as never);
  const storageRouter = createStorageRouter(storage.service as never);

  await withServer(
    null,
    [storageRouter, skills, questions, createWorkbenchRouter(database as never)],
    async (base) => {
    const checks = [
      await request(base, "/api/skills"),
      await request(base, `/api/skills/${skillId}/versions`),
      await request(base, "/api/questions"),
      await request(base, "/api/workbench/summary"),
      await request(base, "/api/questions", {
        method: "POST",
        body: {
          skillVersionId: firstVersionId,
          question: "How should this implementation work?",
        },
      }),
      await request(base, "/api/storage/uploads/request-url", {
        method: "POST",
        body: { name: "skill.zip", size: 100, contentType: "application/zip" },
      }),
      await request(base, "/api/skills/analyze-description", {
        method: "POST",
        body: { files: [{ path: "SKILL.md", content: "# Skill" }] },
      }),
      await request(base, `/api/skills/${skillId}`, {
        method: "PATCH",
        body: { name: "New name", description: "New description" },
      }),
      await request(base, `/api/skills/${skillId}/publication`, {
        method: "PATCH",
        body: {
          isPublic: true,
          category: null,
          language: null,
          framework: null,
          useCase: null,
          tags: [],
          creatorLabel: null,
        },
      }),
      await request(base, "/api/storage/objects/uploads/private.zip"),
    ];

    assert.deepEqual(
      checks.map((response) => response.status),
      [401, 401, 401, 401, 401, 401, 401, 401, 401, 401],
    );
    assert.equal(database.queries.length, 0);
    assert.equal(storage.calls.getFile, 0);
    },
  );
});

test("a user sees only their own skills and versions", async () => {
  const database = new MemoryDatabase();
  database.skills = [
    makeSkill(skillId, ownerId, firstVersionId),
    makeSkill(otherSkillId, otherOwnerId, secondVersionId),
  ];
  database.versions = questionVersions;

  await withServer(
    { id: ownerId },
    [createSkillsRouter(database as never, {} as never)],
    async (base) => {
      const response = await request(base, "/api/skills");
      assert.equal(response.status, 200);
      const payload = await response.json();
      assert.deepEqual(
        payload.skills.map((skill: { id: string }) => skill.id),
        [skillId],
      );
      assert.deepEqual(
        payload.skills[0].versions.map((version: { id: string }) => version.id),
        [firstVersionId, secondVersionId],
      );
    },
  );
});

test("public gallery allows anonymous combined search and facets but returns only approved metadata", async () => {
  const database = new MemoryDatabase();
  database.skills = [
    makePublishedSkill(skillId, ownerId),
    makePublishedSkill(otherSkillId, otherOwnerId, {
      name: "Cloud infrastructure tooling",
      description: "Provision cloud resources with infrastructure as code.",
      publicCategory: "Platform",
      publicLanguage: "Go",
      publicFramework: "Terraform",
      publicUseCase: "Provisioning",
      publicTags: ["cloud", "iac"],
      publicCreatorLabel: "Cloud team",
      publishedAt: new Date("2026-02-03T00:00:00.000Z"),
    }),
    {
      ...makeSkill("90000000-0000-4000-8000-000000000009", ownerId, firstVersionId),
      name: "Kubernetes automation private draft",
      description: "Private matching text.",
      publicCategory: "Private-only",
    },
  ];

  await withServer(
    null,
    [createSkillsRouter(database as never, {} as never)],
    async (base) => {
      const filtered = await request(
        base,
        "/api/skills/public?q=Kubernetes&category=DevOps&language=TypeScript&framework=Kubernetes&useCase=Automation&creator=Studio&tags=infra,helm&sort=newest",
      );
      assert.equal(filtered.status, 200);
      const page = await filtered.json();
      assert.equal(page.total, 1);
      assert.equal(page.skills.length, 1);
      assert.deepEqual(Object.keys(page.skills[0]).sort(), [
        "category",
        "creatorLabel",
        "description",
        "framework",
        "language",
        "name",
        "publishedAt",
        "tags",
        "useCase",
      ]);
      assert.equal(page.skills[0].name, "Kubernetes automation patterns");
      assert.deepEqual(page.skills[0].tags, ["infra", "helm"]);
      assert.equal(page.facets.categories.includes("DevOps"), true);
      assert.equal(page.facets.categories.includes("Platform"), true);
      assert.equal(page.facets.categories.includes("Private-only"), false);
      assert.equal(
        JSON.stringify(page).includes("PRIVATE_QUESTION_AND_ACCOUNT_DATA"),
        false,
      );
      assert.equal(
        JSON.stringify(page).includes("/objects/uploads/private/archive.zip"),
        false,
      );
      assert.equal(JSON.stringify(page).includes("secret.txt"), false);

      const publicRows = await request(base, "/api/skills/public?q=Kubernetes");
      assert.equal(publicRows.status, 200);
      const searchResults = await publicRows.json();
      assert.equal(searchResults.total, 1);

      const newestFirst = await request(base, "/api/skills/public?sort=newest");
      assert.deepEqual(
        (await newestFirst.json()).skills.map(
          (skill: { name: string }) => skill.name,
        ),
        ["Cloud infrastructure tooling", "Kubernetes automation patterns"],
      );
      const oldestFirst = await request(base, "/api/skills/public?sort=oldest");
      assert.deepEqual(
        (await oldestFirst.json()).skills.map(
          (skill: { name: string }) => skill.name,
        ),
        ["Kubernetes automation patterns", "Cloud infrastructure tooling"],
      );
    },
  );
});

test("owners alone can change publication and unpublishing immediately removes public results", async () => {
  const database = new MemoryDatabase();
  database.skills = [makePublishedSkill(skillId, ownerId)];
  const router = createSkillsRouter(database as never, {} as never);
  const publication = {
    isPublic: false,
    category: "DevOps",
    language: "TypeScript",
    framework: "Kubernetes",
    useCase: "Automation",
    tags: ["infra", "helm"],
    creatorLabel: "Studio",
  };

  await withServer({ id: otherOwnerId }, [router], async (base) => {
    const response = await request(
      base,
      `/api/skills/${skillId}/publication`,
      { method: "PATCH", body: { ...publication, isPublic: true } },
    );
    assert.equal(response.status, 404);
    assert.equal(database.skills[0].isPublic, true);
    assert.equal(database.updates.length, 0);
  });

  await withServer({ id: ownerId }, [router], async (base) => {
    const response = await request(base, `/api/skills/${skillId}/publication`, {
      method: "PATCH",
      body: publication,
    });
    assert.equal(response.status, 200);
    const updated = await response.json();
    assert.equal(updated.isPublic, false);
    assert.equal(updated.publishedAt, null);
    assert.match(database.updates.at(-1)!.sql, /"skills"\."owner_id"/);
  });

  await withServer(null, [router], async (base) => {
    const response = await request(
      base,
      "/api/skills/public?q=Kubernetes",
    );
    assert.equal(response.status, 200);
    assert.equal((await response.json()).total, 0);
  });
});

test("public gallery rejects invalid recency, tag count, and pagination inputs", async () => {
  const database = new MemoryDatabase();
  await withServer(
    null,
    [createSkillsRouter(database as never, {} as never)],
    async (base) => {
      for (const query of [
        "?days=9999",
        `?tags=${Array.from({ length: 13 }, (_, index) => `tag${index}`).join(",")}`,
        "?page=10001",
      ]) {
        const response = await request(base, `/api/skills/public${query}`);
        assert.equal(response.status, 400);
      }
    },
  );
  assert.equal(database.queries.length, 0);
});

test("skill description analysis is authenticated, bounded, and returns only a description", async () => {
  const database = new MemoryDatabase();
  const modelCalls: unknown[] = [];
  const model = {
    chat: {
      completions: {
        create: async (input: unknown) => {
          modelCalls.push(input);
          return {
            choices: [
              { message: { content: "Guides developers through API integrations." } },
            ],
          };
        },
      },
    },
  };

  await withServer(
    { id: ownerId },
    [createSkillsRouter(database as never, {} as never, model as never)],
    async (base) => {
      const response = await request(base, "/api/skills/analyze-description", {
        method: "POST",
        body: {
          files: [
            { path: "SKILL.md", content: `# Integration patterns\n${"guide ".repeat(4_000)}` },
            { path: "references/setup.md", content: "Install the SDK." },
          ],
        },
      });
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), {
        description: "Guides developers through API integrations.",
      });
      assert.equal(modelCalls.length, 1);
      const modelInput = modelCalls[0] as {
        messages: Array<{ content: string }>;
      };
      assert.ok(modelInput.messages[1].content.length < 32_000);
      assert.equal(database.queries.length, 0);
      assert.equal(database.inserted.length, 0);
    },
  );
});

test("skill description analysis rejects unsafe and oversized extracted text before model access", async () => {
  const database = new MemoryDatabase();
  let modelCalls = 0;
  const model = {
    chat: {
      completions: {
        create: async () => {
          modelCalls += 1;
          return { choices: [{ message: { content: "Should not run." } }] };
        },
      },
    },
  };
  const router = createSkillsRouter(database as never, {} as never, model as never);
  const oversizedFiles = [
    { path: "SKILL.md", content: "# Skill" },
    ...Array.from({ length: 13 }, (_, index) => ({
      path: `references/guide-${index}.md`,
      content: "x".repeat(200_000),
    })),
  ];

  await withServer({ id: ownerId }, [router], async (base) => {
    const requests = [
      { files: [{ path: "SKILL.md", content: "# Skill" }, { path: "../escape.md", content: "bad" }] },
      { files: [{ path: "SKILL.md", content: "OPENAI_API_KEY=sk-proj-" + "a".repeat(28) }] },
      { files: [{ path: "SKILL.md", content: "é".repeat(100_001) }] },
      { files: oversizedFiles },
      { files: [{ path: "SKILL.md", content: "# Skill" }, { path: "notes.exe", content: "unsupported" }] },
    ];
    const responses = [];
    for (const body of requests) {
      responses.push(
        await request(base, "/api/skills/analyze-description", {
          method: "POST",
          body,
        }),
      );
    }
    assert.deepEqual(
      responses.map((response) => response.status),
      [400, 400, 400, 400, 400],
    );
    assert.equal(modelCalls, 0);
  });
});

test("skill description analysis rejects missing SKILL.md and embedded NUL bytes before model or database access", async () => {
  const database = new MemoryDatabase();
  let modelCalls = 0;
  const model = {
    chat: {
      completions: {
        create: async () => {
          modelCalls += 1;
          return { choices: [{ message: { content: "Should not run." } }] };
        },
      },
    },
  };
  const invalidCases = [
    {
      name: "a missing SKILL.md file",
      files: [{ path: "README.md", content: "No skill entry point." }],
      errorPattern: /does not contain a SKILL\.md file/i,
    },
    {
      name: "an embedded NUL byte",
      files: [{ path: "SKILL.md", content: "text\u0000binary" }],
      errorPattern: /SKILL\.md cannot be included: its text contains NUL bytes/i,
    },
  ];

  await withServer(
    { id: ownerId },
    [createSkillsRouter(database as never, {} as never, model as never)],
    async (base) => {
      for (const scenario of invalidCases) {
        const response = await request(base, "/api/skills/analyze-description", {
          method: "POST",
          body: { files: scenario.files },
        });
        assert.equal(response.status, 400, scenario.name);
        const payload = await response.json();
        assert.match(payload.error, scenario.errorPattern, scenario.name);
      }
    },
  );

  assert.equal(modelCalls, 0);
  assert.equal(database.queries.length, 0);
  assert.equal(database.transactionCalls, 0);
  assert.equal(database.inserted.length, 0);
  assert.equal(database.updates.length, 0);
});

test("skill details update only changes the owner's metadata and preserves versions", async () => {
  const database = new MemoryDatabase();
  database.skills = [
    makeSkill(skillId, ownerId, firstVersionId),
    makeSkill(otherSkillId, otherOwnerId, secondVersionId),
  ];
  database.versions = questionVersions;

  await withServer(
    { id: ownerId },
    [createSkillsRouter(database as never, {} as never)],
    async (base) => {
      const response = await request(base, `/api/skills/${skillId}`, {
        method: "PATCH",
        body: { name: "  Revised skill  ", description: "  Useful guidance  " },
      });
      assert.equal(response.status, 200);
      const result = await response.json();
      assert.equal(result.name, "Revised skill");
      assert.equal(result.description, "Useful guidance");
      assert.equal(result.currentVersionId, firstVersionId);
      assert.deepEqual(
        result.versions.map((version: { id: string }) => version.id),
        [firstVersionId, secondVersionId],
      );
      assert.match(database.updates[0].sql, /"skills"\."owner_id"/);
      const fresh = await request(base, "/api/skills");
      const saved = (await fresh.json()).skills.find((skill: { id: string }) => skill.id === skillId);
      assert.equal(saved.name, "Revised skill");
      assert.equal(saved.description, "Useful guidance");

      const otherResponse = await request(base, `/api/skills/${otherSkillId}`, {
        method: "PATCH",
        body: { name: "Stolen update", description: null },
      });
      assert.equal(otherResponse.status, 404);
      assert.equal(database.skills[1].name, "Private skill B");
    },
  );
});

test("R4 skill deletion enforces ownership and atomically invalidates dependent history and shares", async () => {
  const database = new MemoryDatabase();
  database.skills = [
    makePublishedSkill(skillId, ownerId),
    makeSkill(otherSkillId, otherOwnerId, secondVersionId),
  ];
  const token = "a".repeat(43);
  database.versions = [
    { ...makeVersion(firstVersionId, skillId, ownerId, "1", "A"), shareToken: token, shareCreatedAt: testDate },
    makeVersion(secondVersionId, otherSkillId, otherOwnerId, "2", "B"),
  ];
  // Both archives may reference the same object; deletion must never erase it.
  database.versions[1].objectPath = database.versions[0].objectPath;
  database.questions = [{ id: savedQuestionId, ownerId, skillId, skillVersionId: firstVersionId }];
  const conversationId = "60000000-0000-4000-8000-000000000006";
  database.conversations = [{ id: conversationId, ownerId, skillId, skillVersionId: firstVersionId, legacyQuestionId: savedQuestionId }];
  database.conversationTurns = [{ id: "70000000-0000-4000-8000-000000000007", conversationId, sequence: 0 }];
  const fixture = cascadeFixture(database);
  // Override only deletion; the normal list/share routers read fixture results.
  database.delete = fixture.delete as never;
  let archiveDownloads = 0;
  const storage = { downloadPrivateObjectEntity: async () => {
    archiveDownloads++;
    return new Response("zip", { headers: { "content-type": "application/zip" } });
  } };
  const router = () => createSkillsRouter(database as never, storage as never);
  try {
    await withServer(null, [router()], async base => {
      assert.equal((await request(base, `/api/skills/${skillId}`, { method: "DELETE" })).status, 401);
    });
    await withServer({ id: ownerId }, [router()], async base => {
      assert.equal((await request(base, "/api/skills/not-a-uuid", { method: "DELETE" })).status, 400);
      const missing = await request(base, "/api/skills/90000000-0000-4000-8000-000000000009", { method: "DELETE" });
      const nonOwned = await request(base, `/api/skills/${otherSkillId}`, { method: "DELETE" });
      assert.equal(missing.status, 404);
      assert.equal(nonOwned.status, 404);
      assert.deepEqual(await missing.json(), await nonOwned.json());
      assert.equal((await request(base, `/api/skills/shared/${token}`)).status, 200);
      assert.equal((await request(base, `/api/skills/shared/${token}/download`)).status, 200);
      fixture.sql.exec(`CREATE TRIGGER reject_cascade BEFORE DELETE ON skill_versions BEGIN SELECT RAISE(ABORT, 'injected cascade failure'); END`);
      const failed = await request(base, `/api/skills/${skillId}`, { method: "DELETE" });
      assert.equal(failed.status, 500);
      for (const table of ["skills", "skill_versions", "skill_questions", "skill_conversations", "skill_conversation_turns"]) {
        assert.ok(Number(fixture.sql.prepare(`SELECT COUNT(*) AS n FROM "${table}"`).get()?.n) > 0);
      }
      assert.equal((await request(base, `/api/skills/shared/${token}`)).status, 200);
      fixture.sql.exec("DROP TRIGGER reject_cascade");
      assert.equal((await request(base, `/api/skills/${skillId}`, { method: "DELETE" })).status, 204);
      assert.deepEqual((await (await request(base, "/api/skills")).json()).skills, []);
      assert.equal((await request(base, `/api/skills/shared/${token}`)).status, 404);
      assert.equal((await request(base, `/api/skills/shared/${token}/download`)).status, 404);
      assert.equal(archiveDownloads, 1, "deleted links must not reach storage");
      for (const table of ["skill_questions", "skill_conversations", "skill_conversation_turns"]) {
        assert.equal(fixture.sql.prepare(`SELECT COUNT(*) AS n FROM "${table}"`).get()?.n, 0);
      }
      assert.equal(database.versions.length, 1);
      assert.equal(database.versions[0].skillId, otherSkillId);
      assert.equal(database.skills.length, 1);
      assert.equal(database.skills[0].ownerId, otherOwnerId);
    });
    await withServer({ id: otherOwnerId }, [router()], async base => {
      const fresh = await (await request(base, "/api/skills")).json();
      assert.equal(fresh.skills[0].id, otherSkillId);
    });
    const deletedPaths: string[] = [];
    await cleanupAbandonedSkillUploads({
      now: new Date(testDate.getTime() + ABANDONED_UPLOAD_RETENTION_MS + 1),
      objectStorage: {
        listSkillUploadObjects: async () => [{ objectPath: database.versions[0].objectPath, createdAt: testDate }],
        deleteSkillUploadObject: async objectPath => { deletedPaths.push(objectPath); },
      },
      findSavedPaths: async () => new Set(database.versions.map(version => version.objectPath)),
    });
    assert.deepEqual(deletedPaths, [], "another version still references the ZIP");
  } finally { fixture.close(); }
});

test("single-skill creation and adding a version still save distinct versions", async () => {
  const database = new MemoryDatabase();
  const files = [{ path: "SKILL.md", content: "# Integration skill" }];
  const storage = makeSkillUploadStorage(undefined, files).service;
  const initialUploadId = "10000000-0000-4000-8000-000000000010";
  const nextUploadId = "20000000-0000-4000-8000-000000000020";

  await withServer(
    { id: ownerId },
    [createSkillsRouter(database as never, storage as never)],
    async (base) => {
      const createdResponse = await request(base, "/api/skills", {
        method: "POST",
        body: {
          name: "Integration skill",
          description: "Initial description",
          versionLabel: "1.0.0",
          fileName: "integration.zip",
          objectPath: makeUploadObjectPath(ownerId, initialUploadId),
          files,
        },
      });
      assert.equal(createdResponse.status, 201);
      assert.equal(database.skills[0].currentVersionId, initialUploadId);

      const versionResponse = await request(
        base,
        `/api/skills/${database.skills[0].id}/versions`,
        {
          method: "POST",
          body: {
            versionLabel: "1.1.0",
            fileName: "integration-1.1.0.zip",
            objectPath: makeUploadObjectPath(ownerId, nextUploadId),
            files,
          },
        },
      );
      assert.equal(versionResponse.status, 201);
      assert.equal(database.skills[0].currentVersionId, nextUploadId);
      assert.equal(database.versions.length, 2);
    },
  );
});

test("a user cannot read another owner's skill versions", async () => {
  const database = new MemoryDatabase();
  database.skills = [makeSkill(otherSkillId, otherOwnerId, secondVersionId)];
  database.versions = questionVersions;

  await withServer(
    { id: ownerId },
    [createSkillsRouter(database as never, {} as never)],
    async (base) => {
      const response = await request(
        base,
        `/api/skills/${otherSkillId}/versions`,
      );
      assert.equal(response.status, 404);
      assert.deepEqual(await response.json(), { error: "Skill not found." });
    },
  );
});

test("share links are private by default, owner controlled, revocable, and pinned to one version", async () => {
  const database = new MemoryDatabase();
  database.skills = [
    makeSkill(skillId, ownerId, firstVersionId),
    makeSkill(otherSkillId, otherOwnerId, secondVersionId),
  ];
  database.skills[0].description = "Approved public share description";
  database.versions = [
    makeVersion(firstVersionId, skillId, ownerId, "1.0.0", "FIRST_ARCHIVE"),
    makeVersion(secondVersionId, skillId, ownerId, "2.0.0", "SECOND_ARCHIVE"),
    makeVersion(
      "60000000-0000-4000-8000-000000000006",
      otherSkillId,
      otherOwnerId,
      "9.0.0",
      "OTHER_OWNER_ARCHIVE",
    ),
  ];
  const downloadedObjects: Array<{ objectPath: string; ownerId: string }> = [];
  const storage = {
    downloadPrivateObjectEntity: async (objectPath: string, expectedOwnerId: string) => {
      downloadedObjects.push({ objectPath, ownerId: expectedOwnerId });
      return new Response(`ZIP_BYTES_FOR:${objectPath}`, {
        headers: { "content-type": "application/zip" },
      });
    },
  };
  const router = createSkillsRouter(database as never, storage as never);
  const unknownToken = "a".repeat(43);

  await withServer(null, [router], async (base) => {
    for (const path of [
      `/api/skills/shared/${unknownToken}`,
      `/api/skills/shared/${unknownToken}/download`,
    ]) {
      const response = await request(base, path);
      assert.equal(response.status, 404);
    }
  });

  let firstToken = "";
  let activeToken = "";
  await withServer({ id: ownerId }, [router], async (base) => {
    const initialShares = await request(base, `/api/skills/${skillId}/shares`);
    assert.equal(initialShares.status, 200);
    assert.deepEqual(await initialShares.json(), { shares: [] });

    const foreignSkillShare = await request(
      base,
      `/api/skills/${otherSkillId}/versions/${database.versions[2].id}/share`,
      { method: "POST" },
    );
    const foreignVersionShare = await request(
      base,
      `/api/skills/${skillId}/versions/${database.versions[2].id}/share`,
      { method: "POST" },
    );
    assert.equal(foreignSkillShare.status, 404);
    assert.equal(foreignVersionShare.status, 404);

    const created = await request(
      base,
      `/api/skills/${skillId}/versions/${firstVersionId}/share`,
      { method: "POST" },
    );
    assert.equal(created.status, 200);
    const createdBody = await created.json();
    assert.deepEqual(Object.keys(createdBody).sort(), [
      "createdAt",
      "token",
      "versionId",
      "versionLabel",
    ]);
    assert.equal(createdBody.versionId, firstVersionId);
    assert.equal(createdBody.versionLabel, "1.0.0");
    assert.match(createdBody.token, /^[A-Za-z0-9_-]{43}$/);
    firstToken = createdBody.token;

    const listed = await request(base, `/api/skills/${skillId}/shares`);
    const listedBody = await listed.json();
    assert.equal(listedBody.shares.length, 1);
    assert.equal(listedBody.shares[0].token, firstToken);

    const publicDetailsResponse = await request(
      base,
      `/api/skills/shared/${firstToken}`,
    );
    assert.equal(publicDetailsResponse.status, 200);
    assert.equal(publicDetailsResponse.headers.get("cache-control"), "private, no-store");
    const publicDetails = await publicDetailsResponse.json();
    assert.deepEqual(Object.keys(publicDetails).sort(), [
      "description",
      "fileCount",
      "name",
      "uploadedAt",
      "versionLabel",
    ]);
    assert.equal(publicDetails.name, "Private skill A");
    assert.equal(publicDetails.description, "Approved public share description");
    assert.equal(publicDetails.versionLabel, "1.0.0");
    const publicJson = JSON.stringify(publicDetails);
    assert.equal(publicJson.includes(ownerId), false);
    assert.equal(publicJson.includes("/objects/"), false);
    assert.equal(publicJson.includes("FIRST_ARCHIVE"), false);
    assert.equal(publicJson.includes("SECOND_ARCHIVE"), false);

    const galleryResponse = await request(base, "/api/skills/public");
    assert.equal(galleryResponse.status, 200);
    assert.equal((await galleryResponse.json()).total, 0);

    const download = await request(
      base,
      `/api/skills/shared/${firstToken}/download`,
    );
    assert.equal(download.status, 200);
    assert.match(download.headers.get("content-type") ?? "", /^application\/zip/);
    assert.equal(download.headers.get("cache-control"), "private, no-store");
    assert.match(download.headers.get("content-disposition") ?? "", /^attachment;/);
    const bytes = await download.text();
    assert.equal(bytes, `ZIP_BYTES_FOR:${database.versions[0].objectPath}`);
    assert.deepEqual(downloadedObjects, [
      { objectPath: database.versions[0].objectPath, ownerId },
    ]);
    assert.equal(database.versions[1].shareToken, undefined);

    const regenerated = await request(
      base,
      `/api/skills/${skillId}/versions/${firstVersionId}/share`,
      { method: "POST" },
    );
    assert.equal(regenerated.status, 200);
    activeToken = (await regenerated.json()).token;
    assert.notEqual(activeToken, firstToken);

    for (const path of [
      `/api/skills/shared/${firstToken}`,
      `/api/skills/shared/${firstToken}/download`,
    ]) {
      const response = await request(base, path);
      assert.equal(response.status, 404);
    }
    assert.equal(
      (await (await request(base, `/api/skills/shared/${activeToken}`)).json())
        .versionLabel,
      "1.0.0",
    );
  });

  await withServer({ id: otherOwnerId }, [router], async (base) => {
    for (const [path, method] of [
      [`/api/skills/${skillId}/shares`, "GET"],
      [`/api/skills/${skillId}/versions/${firstVersionId}/share`, "POST"],
      [`/api/skills/${skillId}/versions/${firstVersionId}/share`, "DELETE"],
    ] as const) {
      const response = await request(base, path, { method });
      assert.equal(response.status, 404);
    }
    assert.deepEqual(downloadedObjects, [
      { objectPath: database.versions[0].objectPath, ownerId },
    ]);
  });

  await withServer({ id: ownerId }, [router], async (base) => {
    const revoked = await request(
      base,
      `/api/skills/${skillId}/versions/${firstVersionId}/share`,
      { method: "DELETE" },
    );
    assert.equal(revoked.status, 204);
    assert.equal(
      (await request(base, `/api/skills/shared/${activeToken}`)).status,
      404,
    );
    assert.equal(
      (await request(base, `/api/skills/shared/${activeToken}/download`)).status,
      404,
    );
    assert.deepEqual(
      await (await request(base, `/api/skills/${skillId}/shares`)).json(),
      { shares: [] },
    );
  });
});

test("a user sees only their own saved questions", async () => {
  const database = new MemoryDatabase();
  database.questions = [
    makeQuestion(savedQuestionId, ownerId, "My question"),
    makeQuestion(
      "70000000-0000-4000-8000-000000000007",
      otherOwnerId,
      "Another user's private question",
    ),
  ];

  await withServer(
    { id: ownerId },
    [createQuestionsRouter(database as never, {} as never)],
    async (base) => {
      const response = await request(base, "/api/questions");
      assert.equal(response.status, 200);
      const payload = await response.json();
      assert.deepEqual(
        payload.questions.map((question: { id: string }) => question.id),
        [savedQuestionId],
      );
    },
  );
});

test("workbench summaries count and list only the authenticated user's questions", async () => {
  const database = new MemoryDatabase();
  database.skills = [
    makeSkill(skillId, ownerId, firstVersionId),
    makeSkill(otherSkillId, otherOwnerId, secondVersionId),
  ];
  database.versions = questionVersions;
  database.questions = [
    makeQuestion(savedQuestionId, ownerId, "My question"),
    makeQuestion(
      "70000000-0000-4000-8000-000000000007",
      otherOwnerId,
      "Another user's private question",
    ),
  ];

  await withServer(
    { id: ownerId },
    [createWorkbenchRouter(database as never)],
    async (base) => {
      const response = await request(base, "/api/workbench/summary");
      assert.equal(response.status, 200);
      const payload = await response.json();
      assert.equal(payload.skillCount, 1);
      assert.equal(payload.versionCount, 2);
      assert.equal(payload.questionCount, 1);
      assert.deepEqual(
        payload.recentQuestions.map((question: { id: string }) => question.id),
        [savedQuestionId],
      );
    },
  );
});

test("skill creation accepts the caller's upload and claims it privately", async () => {
  const database = new MemoryDatabase();
  const storage = makeSkillUploadStorage();
  const objectPath = makeUploadObjectPath(
    ownerId,
    "a0000000-0000-4000-8000-00000000000a",
  );

  await withServer(
    { id: ownerId },
    [createSkillsRouter(database as never, storage.service as never)],
    async (base) => {
      const response = await request(base, "/api/skills", {
        method: "POST",
        body: {
          name: "Test skill",
          versionLabel: "1.0",
          fileName: "skill.zip",
          objectPath,
          files: skillFiles(),
        },
      });
      assert.equal(response.status, 201);
      const payload = await response.json();
      assert.equal(payload.name, "Test skill");
      assert.equal(payload.isPublic, false);
      assert.equal(storage.policies.get(objectPath.replace("/uploads/", "/approved/"))?.owner, ownerId);
    },
  );

  assert.equal(storage.calls.set.length, 1);
  assert.deepEqual(
    database.inserted.map((entry) => entry.table),
    ["skills", "skill_versions"],
  );
});

test("skill creation rejects another user's upload without changing its ACL or writing", async () => {
  const database = new MemoryDatabase();
  const objectPath = makeUploadObjectPath(
    otherOwnerId,
    "b0000000-0000-4000-8000-00000000000b",
  );
  const originalPolicy = { owner: otherOwnerId, visibility: "private" as const };
  const storage = makeSkillUploadStorage(
    new Map([[objectPath, originalPolicy]]),
  );
  const logRecords: CapturedLogRecord[] = [];
  const uploadFiles = skillFiles();
  uploadFiles[0].content += "\nZIP_CONTENT_SENTINEL";
  const credentialSentinel = "CREDENTIAL_SENTINEL";

  await withServer(
    { id: ownerId },
    [createSkillsRouter(database as never, storage.service as never)],
    async (base) => {
      const response = await request(base, "/api/skills", {
        method: "POST",
        body: {
          name: "Stolen upload",
          versionLabel: "1.0",
          fileName: "skill.zip",
          objectPath,
          files: uploadFiles,
          credential: credentialSentinel,
        },
      });
      assert.equal(response.status, 403);
      assert.deepEqual(await response.json(), {
        error: "You cannot use an upload belonging to another account.",
      });
    },
    logRecords,
  );

  assert.deepEqual(logRecords, [
    {
      level: "warn",
      fields: {
        event: "upload_ownership_denied",
        requestType: "skill_create",
        actorId: ownerId,
      },
      message: "Upload ownership check denied",
    },
  ]);
  const serializedLogs = JSON.stringify(logRecords);
  assert.equal(serializedLogs.includes(objectPath), false);
  assert.equal(serializedLogs.includes("ZIP_CONTENT_SENTINEL"), false);
  assert.equal(serializedLogs.includes(credentialSentinel), false);
  assert.equal(storage.calls.set.length, 0);
  assert.deepEqual(storage.policies.get(objectPath), originalPolicy);
  assert.equal(database.inserted.length, 0);
});

test("version updates accept the caller's upload and claim it privately", async () => {
  const database = new MemoryDatabase();
  database.skills = [makeSkill(skillId, ownerId, firstVersionId)];
  const storage = makeSkillUploadStorage();
  const objectPath = makeUploadObjectPath(
    ownerId,
    "c0000000-0000-4000-8000-00000000000c",
  );

  await withServer(
    { id: ownerId },
    [createSkillsRouter(database as never, storage.service as never)],
    async (base) => {
      const response = await request(
        base,
        `/api/skills/${skillId}/versions`,
        {
          method: "POST",
          body: {
            versionLabel: "2.0",
            fileName: "skill-v2.zip",
            objectPath,
            files: skillFiles(),
          },
        },
      );
      assert.equal(response.status, 201);
      const payload = await response.json();
      assert.equal(payload.versionLabel, "2.0");
      assert.equal(storage.policies.get(objectPath.replace("/uploads/", "/approved/"))?.owner, ownerId);
    },
  );

  assert.equal(storage.calls.set.length, 1);
  assert.deepEqual(
    database.inserted.map((entry) => entry.table),
    ["skill_versions"],
  );
});

test("version updates reject another user's upload without changing its ACL or writing", async () => {
  const database = new MemoryDatabase();
  database.skills = [makeSkill(skillId, ownerId, firstVersionId)];
  const objectPath = makeUploadObjectPath(
    otherOwnerId,
    "d0000000-0000-4000-8000-00000000000d",
  );
  const originalPolicy = { owner: otherOwnerId, visibility: "private" as const };
  const storage = makeSkillUploadStorage(
    new Map([[objectPath, originalPolicy]]),
  );
  const logRecords: CapturedLogRecord[] = [];
  const uploadFiles = skillFiles();
  uploadFiles[0].content += "\nZIP_CONTENT_SENTINEL";
  const credentialSentinel = "CREDENTIAL_SENTINEL";

  await withServer(
    { id: ownerId },
    [createSkillsRouter(database as never, storage.service as never)],
    async (base) => {
      const response = await request(
        base,
        `/api/skills/${skillId}/versions`,
        {
          method: "POST",
          body: {
            versionLabel: "2.0",
            fileName: "foreign.zip",
            objectPath,
            files: uploadFiles,
            credential: credentialSentinel,
          },
        },
      );
      assert.equal(response.status, 403);
      assert.deepEqual(await response.json(), {
        error: "You cannot use an upload belonging to another account.",
      });
    },
      logRecords,
  );

  assert.deepEqual(logRecords, [
    {
      level: "warn",
      fields: {
        event: "upload_ownership_denied",
        requestType: "skill_version_create",
        actorId: ownerId,
      },
      message: "Upload ownership check denied",
    },
  ]);
  const serializedLogs = JSON.stringify(logRecords);
  assert.equal(serializedLogs.includes(objectPath), false);
  assert.equal(serializedLogs.includes("ZIP_CONTENT_SENTINEL"), false);
  assert.equal(serializedLogs.includes(credentialSentinel), false);
  assert.equal(storage.calls.set.length, 0);
  assert.deepEqual(storage.policies.get(objectPath), originalPolicy);
  assert.equal(database.inserted.length, 0);
  assert.equal(database.skills[0].currentVersionId, firstVersionId);
});

test("private ZIP object reads enforce the object owner's ACL", async () => {
  const storage = makeStorage(ownerId);
  const storageRouter = createStorageRouter(storage.service as never);

  await withServer({ id: otherOwnerId }, [storageRouter], async (base) => {
    const response = await request(
      base,
      "/api/storage/objects/uploads/private.zip",
    );
    assert.equal(response.status, 403);
    assert.deepEqual(storage.calls.authorize, [otherOwnerId]);
    assert.equal(storage.calls.download, 0);
  });

  await withServer({ id: ownerId }, [storageRouter], async (base) => {
    const response = await request(
      base,
      "/api/storage/objects/uploads/private.zip",
    );
    assert.equal(response.status, 200);
    assert.equal(await response.text(), "private zip bytes");
    assert.equal(storage.calls.download, 1);
  });
});

test("questions use only the requested version and save its owner and version IDs", async () => {
  const database = new MemoryDatabase();
  database.versions = questionVersions;
  let modelPrompt = "";
  let modelCalls = 0;
  const model = {
    chat: {
      completions: {
        create: async ({ messages }: { messages: Array<{ content: string }> }) => {
          modelCalls += 1;
          modelPrompt = messages.map((message) => message.content).join("\n");
          return { choices: [{ message: { content: "Use the selected version." } }] };
        },
      },
    },
  };

  await withServer(
    { id: ownerId },
    [createQuestionsRouter(database as never, model as never)],
    async (base) => {
      const response = await request(base, "/api/questions", {
        method: "POST",
        body: {
          skillVersionId: secondVersionId,
          question: "How do I apply the selected instructions?",
        },
      });
      assert.equal(response.status, 201);
      const payload = await response.json();
      assert.equal(payload.skillId, skillId);
      assert.equal(payload.skillVersionId, secondVersionId);
      assert.equal(payload.versionLabel, "2.0");
      assert.equal(payload.answer, "Use the selected version.");
    },
  );

  assert.equal(modelCalls, 1);
  assert.match(modelPrompt, /SELECTED_VERSION_MARKER/);
  assert.doesNotMatch(modelPrompt, /OLD_VERSION_MARKER|OTHER_OWNER_MARKER/);
  assert.deepEqual(database.inserted, [
    {
      table: "skill_questions",
      values: {
        ownerId,
        skillId,
        skillVersionId: secondVersionId,
        projectName: null,
        question: "How do I apply the selected instructions?",
        answer: "Use the selected version.",
      },
    },
  ]);
});

test("a user cannot ask about another owner's version", async () => {
  const database = new MemoryDatabase();
  database.versions = questionVersions;
  let modelCalls = 0;
  const model = {
    chat: {
      completions: {
        create: async () => {
          modelCalls += 1;
          return { choices: [{ message: { content: "Should not be called" } }] };
        },
      },
    },
  };

  await withServer(
    { id: ownerId },
    [createQuestionsRouter(database as never, model as never)],
    async (base) => {
      const response = await request(base, "/api/questions", {
        method: "POST",
        body: {
          skillVersionId: "60000000-0000-4000-8000-000000000006",
          question: "How do I apply another user's skill?",
        },
      });
      assert.equal(response.status, 404);
      assert.deepEqual(await response.json(), {
        error: "That skill version was not found.",
      });
    },
  );

  assert.equal(modelCalls, 0);
  assert.equal(database.inserted.length, 0);
});

test("credential-containing questions or code context are rejected before database and model access", async () => {
  for (const body of [
    {
      skillVersionId: firstVersionId,
      question: `Use this token: ghp_${"a".repeat(24)}`,
    },
    {
      skillVersionId: firstVersionId,
      question: "Help me configure this project safely.",
      codeContext: `OPENAI_API_KEY=sk-proj-${"b".repeat(28)}`,
    },
  ]) {
    const database = new MemoryDatabase();
    let modelCalls = 0;
    const model = {
      chat: {
        completions: {
          create: async () => {
            modelCalls += 1;
            return { choices: [{ message: { content: "Should not be called" } }] };
          },
        },
      },
    };

    await withServer(
      { id: ownerId },
      [createQuestionsRouter(database as never, model as never)],
      async (base) => {
        const response = await request(base, "/api/questions", {
          method: "POST",
          body,
        });
        assert.equal(response.status, 400);
        assert.match((await response.json()).error, /Remove API keys/);
      },
    );

    assert.equal(database.queries.length, 0);
    assert.equal(modelCalls, 0);
  }
});

test("legacy saved questions backfill as private one-turn conversations without changing their source data", async () => {
  const database = new MemoryDatabase();
  const foreignConversationId = "a0000000-0000-4000-8000-00000000000a";
  database.skills = [
    makeSkill(skillId, ownerId, firstVersionId),
    makeSkill(otherSkillId, otherOwnerId, "60000000-0000-4000-8000-000000000006"),
  ];
  database.versions = questionVersions;
  database.questions = [
    {
      id: savedQuestionId,
      ownerId,
      skillId,
      skillVersionId: secondVersionId,
      projectName: "Legacy project",
      question: "How was this legacy answer created?",
      answer: "This exact legacy answer must remain readable.",
      createdAt: testDate,
    },
  ];
  database.conversations = [
    {
      id: foreignConversationId,
      ownerId: otherOwnerId,
      skillId: otherSkillId,
      skillVersionId: "60000000-0000-4000-8000-000000000006",
      projectName: null,
      title: "Another account's private conversation",
      parentConversationId: null,
      branchFromSequence: null,
      contextStartSequence: 0,
      legacyQuestionId: null,
      createdAt: testDate,
      updatedAt: testDate,
    },
  ];
  const router = createConversationsRouter(database as never, {} as never);

  await withServer({ id: ownerId }, [router], async (base) => {
    const listResponse = await request(base, "/api/conversations");
    assert.equal(listResponse.status, 200, await listResponse.clone().text());
    const list = await listResponse.json();
    assert.equal(list.conversations.length, 1);
    const [legacy] = list.conversations;
    assert.equal(legacy.skillVersionId, secondVersionId);
    assert.equal(legacy.versionLabel, "2.0");
    assert.equal(legacy.projectName, "Legacy project");
    assert.equal(legacy.turnCount, 2);

    const detailResponse = await request(
      base,
      `/api/conversations/${legacy.id}`,
    );
    assert.equal(detailResponse.status, 200);
    const detail = await detailResponse.json();
    assert.deepEqual(
      detail.turns.map((turn: { role: string; content: string }) => [
        turn.role,
        turn.content,
      ]),
      [
        ["user", "How was this legacy answer created?"],
        ["assistant", "This exact legacy answer must remain readable."],
      ],
    );
    assert.equal(database.questions.length, 1);
    assert.equal(database.questions[0].answer, "This exact legacy answer must remain readable.");
    assert.equal(
      database.conversations.find((item) => item.id === legacy.id)?.legacyQuestionId,
      savedQuestionId,
    );

    const foreignRead = await request(
      base,
      `/api/conversations/${foreignConversationId}`,
    );
    assert.equal(foreignRead.status, 404);
    const foreignRename = await request(
      base,
      `/api/conversations/${foreignConversationId}`,
      { method: "PATCH", body: { title: "Not allowed" } },
    );
    assert.equal(foreignRename.status, 404);
    const foreignDelete = await request(
      base,
      `/api/conversations/${foreignConversationId}`,
      { method: "DELETE" },
    );
    assert.equal(foreignDelete.status, 404);
  });
});

test("conversation branches, duplicates, reset context, and deletion stay independent", async () => {
  const database = new MemoryDatabase();
  database.skills = [makeSkill(skillId, ownerId, firstVersionId)];
  database.versions = questionVersions;
  const modelRequests: Array<Array<{ role: string; content: string }>> = [];
  const model = {
    chat: {
      completions: {
        create: async ({
          messages,
        }: {
          messages: Array<{ role: string; content: string }>;
        }) => {
          modelRequests.push(messages);
          return {
            choices: [
              { message: { content: `Generated answer ${modelRequests.length}` } },
            ],
          };
        },
      },
    },
  };
  const router = createConversationsRouter(database as never, model as never);
  let sourceId = "";
  let branchId = "";
  let duplicateId = "";

  await withServer({ id: ownerId }, [router], async (base) => {
    const createResponse = await request(base, "/api/conversations", {
      method: "POST",
      body: {
        skillVersionId: secondVersionId,
        projectName: "Conversation project",
        question: "How should I apply this exact skill version?",
      },
    });
    assert.equal(createResponse.status, 201, await createResponse.clone().text());
    const created = await createResponse.json();
    sourceId = created.id;
    assert.equal(created.skillVersionId, secondVersionId);
    assert.equal(created.versionLabel, "2.0");
    assert.equal(created.turns[1].content, "Generated answer 1");
    assert.match(modelRequests[0].map((message) => message.content).join("\n"), /SELECTED_VERSION_MARKER/);

    const firstFollowUp = await request(
      base,
      `/api/conversations/${sourceId}/turns`,
      {
        method: "POST",
        body: { question: "Can you clarify the first implementation step?" },
      },
    );
    assert.equal(firstFollowUp.status, 201, await firstFollowUp.clone().text());
    const afterFirstFollowUp = await firstFollowUp.json();
    assert.equal(afterFirstFollowUp.turns.length, 4);
    const beforeResetPrompt = modelRequests[1]
      .map((message) => message.content)
      .join("\n");
    assert.match(beforeResetPrompt, /How should I apply this exact skill version\?/);
    assert.match(beforeResetPrompt, /Generated answer 1/);
    assert.match(beforeResetPrompt, /Can you clarify the first implementation step\?/);

    const resetResponse = await request(
      base,
      `/api/conversations/${sourceId}/reset-context`,
      { method: "POST" },
    );
    assert.equal(resetResponse.status, 200);
    const reset = await resetResponse.json();
    assert.equal(reset.contextStartSequence, 4);
    assert.equal(reset.turnCount, 4);
    const visibleAfterReset = await request(
      base,
      `/api/conversations/${sourceId}`,
    );
    assert.equal(visibleAfterReset.status, 200);
    const visibleTranscript = await visibleAfterReset.json();
    assert.equal(visibleTranscript.turns.length, 4);
    assert.equal(visibleTranscript.turns[0].content, "How should I apply this exact skill version?");
    assert.equal(visibleTranscript.turns[3].content, "Generated answer 2");

    const afterReset = await request(
      base,
      `/api/conversations/${sourceId}/turns`,
      {
        method: "POST",
        body: { question: "Continue with a clean answer context." },
      },
    );
    assert.equal(afterReset.status, 201);
    const afterResetDetail = await afterReset.json();
    assert.equal(afterResetDetail.turns.length, 6);
    const afterResetPrompt = modelRequests[2]
      .map((message) => message.content)
      .join("\n");
    assert.match(afterResetPrompt, /Continue with a clean answer context\./);
    assert.doesNotMatch(afterResetPrompt, /How should I apply this exact skill version\?/);
    assert.doesNotMatch(afterResetPrompt, /Generated answer 1/);
    assert.doesNotMatch(afterResetPrompt, /Can you clarify the first implementation step\?/);
    assert.doesNotMatch(afterResetPrompt, /Generated answer 2/);

    const chosenTurn = afterResetDetail.turns[4];
    const branchResponse = await request(
      base,
      `/api/conversations/${sourceId}/branches`,
      { method: "POST", body: { turnId: chosenTurn.id } },
    );
    assert.equal(branchResponse.status, 201);
    const branch = await branchResponse.json();
    branchId = branch.id;
    assert.equal(branch.parentConversationId, sourceId);
    assert.equal(branch.branchFromSequence, 4);
    assert.equal(branch.contextStartSequence, 4);
    assert.deepEqual(
      branch.turns.map((turn: { content: string }) => turn.content),
      afterResetDetail.turns.slice(0, 5).map((turn: { content: string }) => turn.content),
    );

    const duplicateResponse = await request(
      base,
      `/api/conversations/${sourceId}/duplicate`,
      { method: "POST" },
    );
    assert.equal(duplicateResponse.status, 201);
    const duplicate = await duplicateResponse.json();
    duplicateId = duplicate.id;
    assert.notEqual(duplicate.id, sourceId);
    assert.equal(duplicate.parentConversationId, null);
    assert.equal(duplicate.contextStartSequence, 4);
    assert.deepEqual(
      duplicate.turns.map((turn: { content: string }) => turn.content),
      afterResetDetail.turns.map((turn: { content: string }) => turn.content),
    );

    const renameResponse = await request(
      base,
      `/api/conversations/${duplicateId}`,
      { method: "PATCH", body: { title: "Independent copy" } },
    );
    assert.equal(renameResponse.status, 200);
    assert.equal((await renameResponse.json()).title, "Independent copy");

    const branchFollowUp = await request(
      base,
      `/api/conversations/${branchId}/turns`,
      { method: "POST", body: { question: "Take this branch in another direction." } },
    );
    assert.equal(branchFollowUp.status, 201);
    const updatedBranch = await branchFollowUp.json();
    assert.equal(updatedBranch.turns.length, 7);
    assert.equal(
      database.conversations.find((conversation) => conversation.id === sourceId)?.updatedAt instanceof Date,
      true,
    );
    assert.equal(
      database.conversationTurns.filter((turn) => turn.conversationId === sourceId).length,
      6,
    );
    assert.equal(
      database.conversationTurns.filter((turn) => turn.conversationId === duplicateId).length,
      6,
    );

    const deleteResponse = await request(base, `/api/conversations/${sourceId}`, {
      method: "DELETE",
    });
    assert.equal(deleteResponse.status, 204);
    assert.equal(database.conversations.some((item) => item.id === sourceId), false);
    assert.equal(database.conversations.some((item) => item.id === branchId), true);
    assert.equal(database.conversations.some((item) => item.id === duplicateId), true);
    assert.equal(
      database.conversations.find((item) => item.id === branchId)?.parentConversationId,
      null,
    );
    assert.equal(
      database.conversationTurns.filter((turn) => turn.conversationId === duplicateId).length,
      6,
    );
  });
});

registerUploadIntegrityTests({
  MemoryDatabase, withServer, request, ownerId, otherOwnerId,
  makeSkill, skillId, firstVersionId,
});
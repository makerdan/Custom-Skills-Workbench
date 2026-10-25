import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { getTableName } from "drizzle-orm";
import { getTableConfig, PgDialect } from "drizzle-orm/pg-core";
import {
  usersTable, skillsTable, skillVersionsTable, questionsTable,
  conversationsTable, conversationTurnsTable,
} from "@workspace/db";

/**
 * Relational FK fixture, not a callback pretending to cascade. SQLite executes
 * the owner-scoped predicate and atomic FK deletion. FK edges/actions are read
 * from the production Drizzle tables. It intentionally does not model PostgreSQL
 * types, query planning or concurrent transactions.
 */
export function cascadeFixture(source: {
  skills: Array<Record<string, any>>;
  versions: Array<Record<string, any>>;
  questions: Array<Record<string, any>>;
  conversations: Array<Record<string, any>>;
  conversationTurns: Array<Record<string, any>>;
}) {
  const sql = new DatabaseSync(":memory:");
  sql.exec("PRAGMA foreign_keys = ON");
  const groups = [
    [skillsTable, source.skills], [skillVersionsTable, source.versions],
    [questionsTable, source.questions], [conversationsTable, source.conversations],
    [conversationTurnsTable, source.conversationTurns],
  ] as const;
  const owners = [...new Set(source.skills.map(row => row.ownerId))];
  sql.exec(`CREATE TABLE "${getTableName(usersTable)}" ("id" TEXT PRIMARY KEY)`);
  for (const owner of owners) sql.prepare(`INSERT INTO "${getTableName(usersTable)}" VALUES (?)`).run(owner);
  for (const [table] of groups) {
    const config = getTableConfig(table);
    const columns = config.columns.map(column => `"${column.name}" TEXT${column.primary ? " PRIMARY KEY" : ""}`);
    const constraints = config.foreignKeys.map(fk => {
      const ref = fk.reference();
      return `FOREIGN KEY (${ref.columns.map(col => `"${col.name}"`).join(",")}) REFERENCES "${getTableName(ref.foreignTable)}" (${ref.foreignColumns.map(col => `"${col.name}"`).join(",")}) ON DELETE ${fk.onDelete ?? "no action"}`;
    });
    sql.exec(`CREATE TABLE "${config.name}" (${[...columns, ...constraints].join(",")})`);
  }
  // Seed in one deferred transaction to support conversation self references.
  sql.exec("BEGIN; PRAGMA defer_foreign_keys = ON");
  for (const [table, rows] of groups) {
    const entries = Object.entries(table).filter(([, value]) => getTableConfig(table).columns.includes(value as never));
    for (const row of rows) {
      const fields = entries.filter(([key]) => row[key] !== undefined);
      const values = fields.map(([key]) => {
        const value = row[key];
        return value === null ? null : value instanceof Date ? value.toISOString()
          : typeof value === "object" ? JSON.stringify(value) : String(value);
      });
      sql.prepare(`INSERT INTO "${getTableName(table)}" (${fields.map(([, col]) => `"${(col as { name: string }).name}"`).join(",")}) VALUES (${fields.map(() => "?").join(",")})`).run(...values);
    }
  }
  sql.exec("COMMIT");
  assert.deepEqual(sql.prepare("PRAGMA foreign_key_check").all(), []);
  return {
    sql,
    delete(table: unknown) {
      assert.equal(table, skillsTable);
      return { where(condition: unknown) {
        const compiled = new PgDialect().sqlToQuery(condition as never);
        assert.match(compiled.sql, /"skills"\."owner_id"/);
        assert.match(compiled.sql, /"skills"\."id"/);
        return { async returning() {
          const rows = sql.prepare(`DELETE FROM skills WHERE ${compiled.sql.replace(/\$\d+/g, "?")} RETURNING id`).all(...compiled.params as string[]);
          // Reads in the existing route harness now reflect actual FK results.
          for (const [target, records] of groups) {
            const ids = new Set(sql.prepare(`SELECT id FROM "${getTableName(target)}"`).all().map(row => row.id));
            records.splice(0, records.length, ...records.filter(row => ids.has(row.id)));
          }
          return rows;
        } };
      } };
    },
    close() { sql.close(); },
  };
}

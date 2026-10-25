import { eq, inArray, sql } from 'drizzle-orm';

import { db, skillVersionsTable } from '@workspace/db';
import { logger } from './logger';
import { ObjectStorageService } from './objectStorage';

/**
 * Unreferenced skill ZIP uploads are retained for 30 days before deletion.
 * Includes staging sessions and unreferenced approved objects after failures.
 * New finalization rejects 30-day-old staging/approved objects. Approved GC
 * shares the version's database lock so it cannot race a commit.
 */
export const ABANDONED_UPLOAD_RETENTION_DAYS = 30;
export const ABANDONED_UPLOAD_RETENTION_MS =
  ABANDONED_UPLOAD_RETENTION_DAYS * 24 * 60 * 60 * 1000;

const SAVED_PATH_QUERY_BATCH_SIZE = 500;
const CLEANUP_INTERVAL_MS = 24 * 60 * 60 * 1000;

export interface SkillUploadObject {
  objectPath: string;
  createdAt: Date;
}

export interface SkillUploadCleanupStorage {
  listSkillUploadObjects(): Promise<SkillUploadObject[]>;
  deleteSkillUploadObject(objectPath: string): Promise<void>;
}

export interface SkillUploadCleanupResult {
  deleted: number;
  active: number;
  saved: number;
  failed: number;
}

type FindSavedObjectPaths = (
  candidatePaths: string[],
) => Promise<Set<string>>;

async function findSavedSkillUploadPaths(
  candidatePaths: string[],
): Promise<Set<string>> {
  const savedPaths = new Set<string>();
  for (
    let offset = 0;
    offset < candidatePaths.length;
    offset += SAVED_PATH_QUERY_BATCH_SIZE
  ) {
    const batch = candidatePaths.slice(
      offset,
      offset + SAVED_PATH_QUERY_BATCH_SIZE,
    );
    const rows = await db
      .select({ objectPath: skillVersionsTable.objectPath })
      .from(skillVersionsTable)
      .where(inArray(skillVersionsTable.objectPath, batch));
    for (const row of rows) {
      savedPaths.add(row.objectPath);
    }
  }
  return savedPaths;
}

export async function cleanupAbandonedSkillUploads({
  objectStorage = new ObjectStorageService(),
  findSavedPaths = findSavedSkillUploadPaths,
  now = new Date(),
  deleteIfUnreferenced,
}: {
  objectStorage?: SkillUploadCleanupStorage;
  findSavedPaths?: FindSavedObjectPaths;
  now?: Date;
  deleteIfUnreferenced?: (path: string) => Promise<boolean>;
} = {}): Promise<SkillUploadCleanupResult> {
  const uploads = await objectStorage.listSkillUploadObjects();
  const cutoff = now.getTime() - ABANDONED_UPLOAD_RETENTION_MS;
  const expiredUploads = uploads.filter(
    ({ createdAt }) =>
      Number.isFinite(createdAt.getTime()) && createdAt.getTime() < cutoff,
  );
  const active = uploads.length - expiredUploads.length;
  if (expiredUploads.length === 0) {
    return { deleted: 0, active, saved: 0, failed: 0 };
  }

  const expiredPaths = expiredUploads.map(({ objectPath }) => objectPath);
  const savedPaths = await findSavedPaths(expiredPaths);
  let deleted = 0;
  let failed = 0;
  let saved = 0;

  for (const objectPath of expiredPaths) {
    if (savedPaths.has(objectPath)) {
      saved += 1;
      continue;
    }
    try {
      const guardedDelete = deleteIfUnreferenced ?? (async (path: string) => {
        // Test/custom resolvers own their isolation contract; the real resolver
        // always checks again under the same replica-safe finalization lock.
        if (findSavedPaths !== findSavedSkillUploadPaths) {
          await objectStorage.deleteSkillUploadObject(path);
          return true;
        }
        return db.transaction(async tx => {
          const id = path.split('/').at(-1)!.replace(/\.session$/, '');
          await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${id}, 0))`);
          const [version] = await tx.select({ id: skillVersionsTable.id })
            .from(skillVersionsTable).where(eq(skillVersionsTable.objectPath, path)).limit(1);
          if (version) return false;
          await objectStorage.deleteSkillUploadObject(path);
          return true;
        });
      });
      if (await guardedDelete(objectPath)) deleted += 1;
      else saved += 1;
    } catch (error) {
      failed += 1;
      logger.error({ err: error }, 'Failed to delete abandoned skill upload');
    }
  }

  return { deleted, active, saved, failed };
}

export function startAbandonedSkillUploadCleanup(): () => void {
  const runCleanup = async () => {
    try {
      const result = await cleanupAbandonedSkillUploads();
      logger.info(result, 'Abandoned skill upload cleanup finished');
    } catch (error) {
      logger.error({ err: error }, 'Abandoned skill upload cleanup failed');
    }
  };

  void runCleanup();
  const interval = setInterval(() => void runCleanup(), CLEANUP_INTERVAL_MS);
  interval.unref();
  return () => clearInterval(interval);
}
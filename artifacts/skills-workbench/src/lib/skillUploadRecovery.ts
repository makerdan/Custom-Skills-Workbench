import type { SkillFileInput } from "@workspace/api-client-react";

export const PENDING_UPLOAD_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

const DATABASE_NAME = "skills-workbench-upload-recovery";
const DATABASE_VERSION = 1;
const STORE_NAME = "pending-uploads";

export type PendingSkillUploadFlow = "create" | "version" | "batch";

export type PendingSkillUploadRecord<TIntent extends object = Record<string, unknown>> = {
  key: string;
  userId: string;
  flow: PendingSkillUploadFlow;
  skillId?: string;
  file: File;
  intent: TIntent;
  files: SkillFileInput[];
  objectPath: string;
  createdAt: number;
  expiresAt: number;
};

export function makePendingSkillUploadRecord<TIntent extends object>(input: {
  userId: string;
  flow: PendingSkillUploadFlow;
  skillId?: string;
  file: File;
  intent: TIntent;
  files: SkillFileInput[];
  objectPath: string;
  now?: number;
}): PendingSkillUploadRecord<TIntent> {
  if (!input.userId.trim()) throw new Error("Sign in again before saving this upload for recovery.");
  if (input.flow === "version" && !input.skillId) {
    throw new Error("The skill for this version upload is unavailable.");
  }
  if (!/^\/objects\/uploads\/[a-f0-9]{64}\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(input.objectPath)) {
    throw new Error("The upload reference could not be saved for recovery. Request a new upload.");
  }
  const now = input.now ?? Date.now();
  const intent = input.intent as TIntent & Record<string, unknown>;
  const savedIntent = Object.hasOwn(intent, "files")
    ? Object.fromEntries(Object.entries(intent).filter(([key]) => key !== "files")) as TIntent
    : input.intent;
  return {
    userId: input.userId,
    flow: input.flow,
    skillId: input.skillId,
    file: input.file,
    intent: savedIntent,
    files: input.files,
    objectPath: input.objectPath,
    key: recordKey(input.userId, input.objectPath),
    createdAt: now,
    expiresAt: now + PENDING_UPLOAD_RETENTION_MS,
  };
}

export function getUploadUrlFromObjectPath(objectPath: string): string {
  const match = objectPath.match(/^\/objects\/uploads\/([a-f0-9]{64})\/([a-f0-9-]{36})$/i);
  if (!match) throw new Error("This saved upload reference is invalid. Select the ZIP again.");
  return `/api/storage/uploads/${match[1]}/${match[2]}`;
}

export function partitionPendingSkillUploads(
  records: PendingSkillUploadRecord[],
  userId: string,
  now = Date.now(),
): { active: PendingSkillUploadRecord[]; expiredKeys: string[] } {
  const active: PendingSkillUploadRecord[] = [];
  const expiredKeys: string[] = [];
  for (const record of records) {
    if (!Number.isFinite(record.expiresAt) || record.expiresAt <= now) {
      expiredKeys.push(record.key);
    } else if (
      record.userId === userId &&
      record.key === recordKey(userId, record.objectPath)
    ) {
      active.push(record);
    }
  }
  return { active, expiredKeys };
}

function recordKey(userId: string, objectPath: string): string {
  return `${userId}\u001f${objectPath}`;
}

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("This browser cannot store upload recovery data. Keep this page open and retry the save."));
  }
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: "key" });
      }
    };
    request.onerror = () => reject(request.error ?? new Error("Upload recovery storage could not be opened."));
    request.onblocked = () => reject(new Error("Upload recovery storage is busy in another tab. Close the other tab and retry."));
    request.onsuccess = () => resolve(request.result);
  });
}

let databasePromise: Promise<IDBDatabase> | undefined;

function database(): Promise<IDBDatabase> {
  databasePromise ??= openDatabase().catch((error: unknown) => {
    databasePromise = undefined;
    throw error;
  });
  return databasePromise;
}

export async function savePendingSkillUpload<TIntent extends object>(
  record: PendingSkillUploadRecord<TIntent>,
): Promise<void> {
  if (record.key !== recordKey(record.userId, record.objectPath)) {
    throw new Error("The upload recovery record does not match its account and upload.");
  }
  const db = await database();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).put(record);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("Upload recovery data could not be saved."));
    transaction.onabort = () => reject(transaction.error ?? new Error("Upload recovery data could not be saved."));
  });
}

export async function replacePendingSkillUpload<TIntent extends object>(
  record: PendingSkillUploadRecord<TIntent>,
  previousObjectPath: string,
): Promise<void> {
  if (
    record.key !== recordKey(record.userId, record.objectPath) ||
    record.objectPath === previousObjectPath
  ) {
    throw new Error("The replacement upload recovery record is invalid.");
  }
  const db = await database();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    store.put(record);
    store.delete(recordKey(record.userId, previousObjectPath));
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("Upload recovery data could not be replaced."));
    transaction.onabort = () => reject(transaction.error ?? new Error("Upload recovery data could not be replaced."));
  });
}

export async function listPendingSkillUploads(
  userId: string,
  now = Date.now(),
): Promise<PendingSkillUploadRecord[]> {
  if (!userId.trim()) return [];
  const db = await database();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAll();
    let records: PendingSkillUploadRecord[] = [];
    request.onsuccess = () => {
      const result = partitionPendingSkillUploads(
        request.result as PendingSkillUploadRecord[],
        userId,
        now,
      );
      for (const key of result.expiredKeys) store.delete(key);
      records = result.active;
    };
    request.onerror = () => reject(request.error ?? new Error("Upload recovery data could not be read."));
    transaction.oncomplete = () => resolve(records.sort((left, right) => left.createdAt - right.createdAt));
    transaction.onerror = () => reject(transaction.error ?? new Error("Upload recovery data could not be read."));
    transaction.onabort = () => reject(transaction.error ?? new Error("Upload recovery data could not be read."));
  });
}

export async function removePendingSkillUpload(userId: string, objectPath: string): Promise<void> {
  if (!userId.trim()) return;
  const db = await database();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).delete(recordKey(userId, objectPath));
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("Upload recovery data could not be removed."));
    transaction.onabort = () => reject(transaction.error ?? new Error("Upload recovery data could not be removed."));
  });
}

export function isUnavailableUploadError(error: unknown): boolean {
  if (typeof error !== "object" || error === null || !("status" in error) || !("message" in error)) {
    return false;
  }
  const { status, message } = error as { status?: unknown; message?: unknown };
  return status === 400 &&
    typeof message === "string" &&
    /This upload is no longer available\. Request a new upload\./i.test(message);
}

export type RestoredSkillUpload<TIntent extends object> = {
  file: File;
  intent: TIntent;
  files: SkillFileInput[];
  signed: { uploadURL: string; objectPath: string };
  transferred: false;
  recovered: true;
};

export function restoreSkillUploadAttempt<TIntent extends object>(
  record: PendingSkillUploadRecord<TIntent>,
  files: SkillFileInput[] = record.files,
): RestoredSkillUpload<TIntent> {
  const intent = record.flow === "batch"
    ? { ...record.intent, files } as TIntent
    : record.intent;
  return {
    file: record.file,
    intent,
    files,
    signed: {
      uploadURL: getUploadUrlFromObjectPath(record.objectPath),
      objectPath: record.objectPath,
    },
    transferred: false,
    recovered: true,
  };
}

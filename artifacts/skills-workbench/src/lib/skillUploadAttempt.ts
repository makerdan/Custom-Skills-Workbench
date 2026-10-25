import type { SkillFileInput } from "@workspace/api-client-react";

export type SkillUploadAttempt<TIntent extends object> = {
  file: File;
  intent: TIntent;
  files: SkillFileInput[];
  signed: { uploadURL: string; objectPath: string };
  transferred: boolean;
  recovered?: boolean;
};

export class SkillUploadTransferError extends Error {
  constructor(
    message: string,
    readonly definitive: boolean,
  ) {
    super(message);
    this.name = "SkillUploadTransferError";
  }
}

export function matchesSkillUploadIntent<TIntent extends object>(
  attempt: SkillUploadAttempt<TIntent>,
  file: File,
  intent: TIntent,
): boolean {
  return attempt.file === file &&
    JSON.stringify(attempt.intent) === JSON.stringify(intent);
}

export function isDefinitiveSaveRejection(error: unknown): boolean {
  const status =
    typeof error === "object" && error !== null && "status" in error
      ? (error as { status?: unknown }).status
      : undefined;
  return (
    typeof status === "number" &&
    status >= 400 &&
    status < 500 &&
    status !== 408 &&
    status !== 429
  );
}

export async function transferSkillUpload<TIntent extends object>(
  attempt: SkillUploadAttempt<TIntent>,
): Promise<void> {
  const response = await fetch(attempt.signed.uploadURL, {
    method: "PUT",
    headers: { "Content-Type": "application/zip" },
    body: attempt.file,
  });
  if (response.ok) return;

  // Client errors are explicit transfer rejections (expired/missing sessions,
  // bad size/type, or ownership). Server errors may follow an accepted write,
  // so keep the same path and bytes for a safe idempotent retry.
  const definitive =
    response.status >= 400 &&
    response.status < 500 &&
    response.status !== 408 &&
    response.status !== 429;
  throw new SkillUploadTransferError(
    "The ZIP upload did not finish. Please try again.",
    definitive,
  );
}

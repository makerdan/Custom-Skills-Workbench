/** Upload-only presentation; other API consumers keep their existing messages. */
export function uploadErrorMessage(error: unknown, fallback: string): string {
  const data = error instanceof Error && error.name === "ApiError"
    ? (error as Error & { data?: unknown }).data : null;
  if (data && typeof data === "object") {
    const message = (data as { error?: unknown }).error;
    if (typeof message === "string" && message.trim()) return message.slice(0, 1200);
  }
  return error instanceof Error ? error.message : fallback;
}

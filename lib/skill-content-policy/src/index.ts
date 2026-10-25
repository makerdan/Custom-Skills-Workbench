/** Browser-safe policy shared by preflight, actual-byte parsing and manifests. */
export const SKILL_TEXT_EXTENSIONS = [
  ".md", ".mdx", ".txt", ".rst", ".json", ".yaml", ".yml", ".toml", ".ini",
  ".cfg", ".py", ".js", ".mjs", ".jsx", ".ts", ".tsx", ".html", ".css", ".sh",
  ".sql", ".xml", ".go", ".rs", ".java", ".rb", ".php", ".c", ".h",
  ".cpp", ".vue", ".svelte",
] as const;

/** Diagnostic only: never use this lossy representation for validation/identity. */
export function displayArchivePath(path: string): string {
  const redacted = path
    .replace(/(?:sk-(?:proj-)?[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|xox[baprs]-[A-Za-z0-9-]{20,}|AKIA[0-9A-Z]{16})/gi, "[redacted]")
    .replace(/(?:api[_-]?key|secret(?:[_-][a-z0-9]+)*|password|access[_-]?token|auth[_-]?token)\s*[:=]\s*[^/]+/gi, "[redacted]")
    .replace(/[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "?");
  return redacted.length > 160 ? `${redacted.slice(0, 120)}…${redacted.slice(-39)}` : redacted;
}

export function skillFileTypeError(path: string): string | null {
  const extension = path.split("/").at(-1)?.match(/\.[^.]*$/)?.[0]?.toLowerCase();
  if (extension && (SKILL_TEXT_EXTENSIONS as readonly string[]).includes(extension)) return null;
  const reason = extension
    ? `${displayArchivePath(extension)} is not an accepted file type`
    : "it has no accepted file extension";
  const metadata = path.startsWith("__MACOSX/") || path.split("/").at(-1)?.startsWith("._") || path.endsWith(".DS_Store");
  return `${displayArchivePath(path)} cannot be included: ${reason}. Remove ${metadata ? "macOS metadata (including __MACOSX and sidecar files)" : "it"} and rebuild the ZIP. Skills accept only the listed text/document/source formats.`;
}

export function skillTextError(path: string, reason: "utf8" | "nul"): string {
  return `${displayArchivePath(path)} cannot be included: ${reason === "utf8" ? "its text is not valid UTF-8" : "its text contains NUL bytes"}. Save this text file as valid UTF-8 without NUL bytes and rebuild the ZIP, or remove the file if it is not text.`;
}

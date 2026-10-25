import { SKILL_TEXT_EXTENSIONS } from "@workspace/skill-content-policy";

export default function UploadGuidance() {
  return <details className="mt-2 text-xs text-muted-foreground">
    <summary className="cursor-pointer">Accepted ZIP contents and text requirements</summary>
    <p className="mt-2">Include SKILL.md. Every file must use an accepted extension and contain valid UTF-8 text without NUL bytes. Unsupported files are rejected, not skipped. Remove unsupported assets and macOS metadata (such as __MACOSX, .DS_Store and sidecars) before rebuilding the ZIP. Remove credentials before upload.</p>
    <p className="mt-1 break-words">Accepted extensions: {SKILL_TEXT_EXTENSIONS.join(", ")}.</p>
    <p className="mt-1">Up to 20 MiB compressed, 60 text files, 200,000 bytes per file and 2,500,000 extracted bytes.</p>
  </details>;
}

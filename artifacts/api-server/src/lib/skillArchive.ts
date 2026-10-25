import { inflateRaw } from "node:zlib";
import { promisify } from "node:util";
import type { SkillTextFile } from "@workspace/db";

export const MAX_ZIP_BYTES = 20 * 1024 * 1024;
export const UPLOAD_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
export class UploadValidationError extends Error {}
const inflate = promisify(inflateRaw);
const decoder = new TextDecoder("utf-8", { fatal: true });
const extensions = /\.(md|mdx|txt|rst|json|ya?ml|toml|ini|cfg|py|js|jsx|ts|tsx|html|css|sh|sql|xml|go|rs|java|rb|php|c|h|cpp|vue|svelte)$/i;
const crcTable = Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
export function archiveCrc(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = crcTable[(crc ^ byte) & 255]! ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
function invalid(message = "The ZIP is malformed or uses an unsupported archive format."): never {
  throw new UploadValidationError(message);
}

/** No filesystem extraction. All entries, including non-indexed entries, are checked.
 * Bounds: 20 MiB input, 256 headers, 60 files, 200 KB/output, 2.5 MB total,
 * sequential asynchronous inflation and a ten-second parsing deadline.
 */
export async function parseSkillArchive(bytes: Buffer): Promise<SkillTextFile[]> {
  try {
    if (bytes.length > MAX_ZIP_BYTES || bytes.length < 22 || bytes.readUInt32LE(0) !== 0x04034b50) invalid();
    let end = -1;
    for (let p = bytes.length - 22; p >= Math.max(0, bytes.length - 65557); p--) {
      if (bytes.readUInt32LE(p) === 0x06054b50 && p + 22 + bytes.readUInt16LE(p + 20) === bytes.length) {
        end = p; break;
      }
    }
    if (end < 0) invalid();
    const count = bytes.readUInt16LE(end + 10);
    const size = bytes.readUInt32LE(end + 12);
    const start = bytes.readUInt32LE(end + 16);
    if (bytes.readUInt16LE(end + 4) || bytes.readUInt16LE(end + 6) ||
        bytes.readUInt16LE(end + 8) !== count || count > 256 ||
        start + size !== end || start === 0xffffffff) invalid();
    const files: SkillTextFile[] = [];
    const names = new Set<string>();
    const ranges: Array<[number, number]> = [];
    let total = 0, p = start;
    const deadline = Date.now() + 10_000;
    for (let i = 0; i < count; i++) {
      if (Date.now() > deadline || p + 46 > end || bytes.readUInt32LE(p) !== 0x02014b50) invalid();
      const flags = bytes.readUInt16LE(p + 8), method = bytes.readUInt16LE(p + 10);
      const crc = bytes.readUInt32LE(p + 16), packedSize = bytes.readUInt32LE(p + 20);
      const unpackedSize = bytes.readUInt32LE(p + 24), nameSize = bytes.readUInt16LE(p + 28);
      const next = p + 46 + nameSize + bytes.readUInt16LE(p + 30) + bytes.readUInt16LE(p + 32);
      const local = bytes.readUInt32LE(p + 42);
      const mode = bytes.readUInt32LE(p + 38) >>> 16;
      if (next > end || bytes.readUInt16LE(p + 34) || (flags & ~0x080e) ||
          (flags & 1) || ![0, 8].includes(method) || (mode & 0xf000) === 0xa000 ||
          ((mode & 0xf000) !== 0 && ![0x8000, 0x4000].includes(mode & 0xf000))) invalid();
      const rawName = bytes.subarray(p + 46, p + 46 + nameSize);
      const name = decoder.decode(rawName);
      const directory = name.endsWith("/");
      const path = directory ? name.slice(0, -1) : name;
      if (!path || /[\\:\u0000-\u001f\u007f]/.test(path) ||
          path.split("/").some(s => !s || s === "." || s === "..")) invalid("The archive contains an unsafe file path.");
      const key = path.normalize("NFC").toLowerCase();
      if (names.has(key)) invalid("The archive contains duplicate file paths.");
      names.add(key);
      if (local + 30 > start || bytes.readUInt32LE(local) !== 0x04034b50 ||
          bytes.readUInt16LE(local + 6) !== flags || bytes.readUInt16LE(local + 8) !== method ||
          bytes.readUInt16LE(local + 26) !== nameSize) invalid();
      const data = local + 30 + nameSize + bytes.readUInt16LE(local + 28);
      const last = data + packedSize;
      if (last > start || data > start ||
          !rawName.equals(bytes.subarray(local + 30, local + 30 + nameSize)) ||
          ranges.some(([a, b]) => local < b && last > a)) invalid();
      // Data-descriptor archives are supported; without a descriptor both
      // headers must agree, so alternate local-header interpretations cannot hide data.
      if (!(flags & 8) && (bytes.readUInt32LE(local + 14) !== crc ||
          bytes.readUInt32LE(local + 18) !== packedSize ||
          bytes.readUInt32LE(local + 22) !== unpackedSize)) invalid();
      let recordEnd = last;
      if (flags & 8) {
        const descriptor = last + (last + 4 <= start && bytes.readUInt32LE(last) === 0x08074b50 ? 4 : 0);
        if (descriptor + 12 > start || bytes.readUInt32LE(descriptor) !== crc ||
            bytes.readUInt32LE(descriptor + 4) !== packedSize ||
            bytes.readUInt32LE(descriptor + 8) !== unpackedSize) invalid();
        recordEnd = descriptor + 12;
      }
      ranges.push([local, recordEnd]);
      p = next;
      if (directory) {
        if (packedSize || unpackedSize) invalid();
        continue;
      }
      if (!extensions.test(path)) invalid("The archive contains a file that is not supported text.");
      if (files.length >= 60) invalid("The archive must contain between 1 and 60 supported text files.");
      if (unpackedSize > 200_000) invalid("An archive file expands beyond the 200 KB per-file limit.");
      if (total + unpackedSize > 2_500_000) invalid("The extracted skill text is too large. Keep it under 2.5 MB.");
      const packed = bytes.subarray(data, last);
      const output = method === 0 ? packed : await inflate(packed, { maxOutputLength: 200_000 });
      if (output.length !== unpackedSize || archiveCrc(output) !== crc) invalid("The ZIP failed its integrity check.");
      const content = decoder.decode(output);
      if (content.includes("\0")) invalid("The archive contains a file that is not supported text.");
      total += output.length;
      files.push({ path, content });
    }
    let nextLocal = 0;
    for (const [from, to] of ranges.sort((a, b) => a[0] - b[0])) {
      if (from !== nextLocal) invalid();
      nextLocal = to;
    }
    if (nextLocal !== start) invalid();
    if (p !== end || Date.now() > deadline) invalid();
    if (!files.some(f => f.path.split("/").at(-1)?.toLowerCase() === "skill.md")) invalid("This ZIP does not contain a SKILL.md file.");
    return files;
  } catch (error) {
    if (error instanceof UploadValidationError) throw error;
    invalid("The ZIP is corrupt, expands beyond its limits, or is not UTF-8 text.");
  }
}

export function sameFiles(a: SkillTextFile[], b: SkillTextFile[]): boolean {
  const map = new Map(a.map(f => [f.path, f.content]));
  return a.length === b.length && map.size === a.length &&
    b.every(f => map.has(f.path) && map.get(f.path) === f.content);
}

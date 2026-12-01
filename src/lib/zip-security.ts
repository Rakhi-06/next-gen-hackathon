import JSZip from "jszip";
import type { ProjectFile } from "@/types";
import { getLanguageFromPath, inferModuleName } from "@/lib/utils";

const MAX_FILES = 80;
const MAX_TOTAL_UNCOMPRESSED_BYTES = 5 * 1024 * 1024; // 5 MB safety cap
const MAX_SINGLE_FILE_BYTES = 512 * 1024; // 512 KB per file

const ALLOWED_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".py",
  ".json",
  ".yaml",
  ".yml",
  ".md",
  ".txt",
  ".env",
  ".go",
  ".java",
  ".rb",
  ".php",
  ".cs",
]);

const IGNORED_PATH_SEGMENTS = [
  "node_modules/",
  ".git/",
  ".next/",
  "dist/",
  "build/",
  "__macosx/",
  ".ds_store",
];

export function sanitizeRelativePath(rawPath: string): string | null {
  const normalized = rawPath.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!normalized || normalized.includes("..") || normalized.includes("\0")) {
    return null;
  }
  const lower = normalized.toLowerCase();
  if (IGNORED_PATH_SEGMENTS.some((seg) => lower.includes(seg))) {
    return null;
  }
  return normalized;
}

export function isAllowedCodeFile(filePath: string): boolean {
  const lower = filePath.toLowerCase();
  const base = lower.split("/").pop() || "";
  if (base.startsWith(".env")) return true;
  const dotIdx = base.lastIndexOf(".");
  if (dotIdx === -1) return false;
  const ext = base.slice(dotIdx);
  return ALLOWED_EXTENSIONS.has(ext);
}

export function containsNullBytes(text: string): boolean {
  return text.includes("\u0000");
}

export async function safelyExtractZipBuffer(buffer: ArrayBuffer): Promise<{
  files: ProjectFile[];
  skipped: string[];
}> {
  const zip = await JSZip.loadAsync(buffer);
  const files: ProjectFile[] = [];
  const skipped: string[] = [];
  let totalBytes = 0;

  const entries = Object.values(zip.files);
  for (const entry of entries) {
    if (entry.dir) continue;
    if (files.length >= MAX_FILES) {
      skipped.push(`${entry.name} (exceeded max file limit of ${MAX_FILES})`);
      continue;
    }

    const safePath = sanitizeRelativePath(entry.name);
    if (!safePath) {
      skipped.push(`${entry.name} (unsafe or ignored path)`);
      continue;
    }

    if (!isAllowedCodeFile(safePath)) {
      skipped.push(`${safePath} (unsupported or binary extension)`);
      continue;
    }

    const bytes = await entry.async("uint8array");
    if (bytes.byteLength > MAX_SINGLE_FILE_BYTES) {
      skipped.push(`${safePath} (file exceeds 512KB limit)`);
      continue;
    }

    totalBytes += bytes.byteLength;
    if (totalBytes > MAX_TOTAL_UNCOMPRESSED_BYTES) {
      throw new Error(
        "ZIP archive exceeds the 5 MB uncompressed safety limit (zip-bomb protection triggered)."
      );
    }

    const content = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
    if (containsNullBytes(content)) {
      skipped.push(`${safePath} (binary content detected)`);
      continue;
    }

    files.push({
      path: safePath,
      name: safePath.split("/").pop() || safePath,
      language: getLanguageFromPath(safePath),
      content,
      size: bytes.byteLength,
      module: inferModuleName(safePath),
    });
  }

  return { files, skipped };
}

export async function buildExportZipBuffer(
  files: Array<{ path: string; content: string }>,
  reportMarkdown?: string
): Promise<Uint8Array> {
  const zip = new JSZip();
  for (const f of files) {
    const safe = sanitizeRelativePath(f.path);
    if (safe) {
      zip.file(safe, f.content);
    }
  }
  if (reportMarkdown) {
    zip.file("MIGRATION_REPORT.md", reportMarkdown);
  }
  return zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
}

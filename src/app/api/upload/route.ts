import { NextResponse } from "next/server";
import type { ProjectFile } from "@/types";
import {
  safelyExtractZipBuffer,
  sanitizeRelativePath,
  isAllowedCodeFile,
  containsNullBytes,
} from "@/lib/zip-security";
import { getLanguageFromPath, inferModuleName } from "@/lib/utils";

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB total request limit

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const rawFiles = formData.getAll("files");
    if (!rawFiles.length) {
      return NextResponse.json({ error: "No files provided in upload." }, { status: 400 });
    }

    const extracted: ProjectFile[] = [];
    const skipped: string[] = [];
    let totalSize = 0;

    for (const item of rawFiles) {
      if (!(item instanceof File)) continue;
      totalSize += item.size;
      if (totalSize > MAX_UPLOAD_BYTES) {
        return NextResponse.json(
          { error: "Upload exceeds the 8 MB maximum total size limit." },
          { status: 413 }
        );
      }

      if (item.name.toLowerCase().endsWith(".zip")) {
        const buffer = await item.arrayBuffer();
        const zipResult = await safelyExtractZipBuffer(buffer);
        extracted.push(...zipResult.files);
        skipped.push(...zipResult.skipped);
      } else {
        const safePath = sanitizeRelativePath(item.name);
        if (!safePath) {
          skipped.push(`${item.name} (invalid filename)`);
          continue;
        }
        if (!isAllowedCodeFile(safePath)) {
          skipped.push(`${safePath} (unsupported extension; only source/config files allowed)`);
          continue;
        }
        const content = await item.text();
        if (containsNullBytes(content)) {
          skipped.push(`${safePath} (binary file rejected)`);
          continue;
        }
        extracted.push({
          path: safePath,
          name: safePath.split("/").pop() || safePath,
          language: getLanguageFromPath(safePath),
          content,
          size: item.size,
          module: inferModuleName(safePath),
        });
      }
    }

    if (extracted.length === 0) {
      return NextResponse.json(
        {
          error:
            "No readable source files could be extracted. Supported extensions include .ts, .tsx, .js, .jsx, .py, .json, .yaml, .env, .go, .java.",
          skipped,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      files: extracted,
      skipped,
      count: extracted.length,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to process uploaded files.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

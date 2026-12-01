import { NextResponse } from "next/server";
import { buildExportZipBuffer } from "@/lib/zip-security";
import { buildMarkdownMigrationReport } from "@/lib/validator";
import type { MigrationSummary, ValidationReport } from "@/types";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      projectName?: string;
      migration?: MigrationSummary;
      validation?: ValidationReport;
    };

    if (!body.migration || !Array.isArray(body.migration.files)) {
      return NextResponse.json({ error: "No migrated files to export." }, { status: 400 });
    }

    const projectName = (body.projectName || "api-guardian-migrated").replace(/[^a-zA-Z0-9_-]/g, "-");
    const exportFiles = body.migration.files.map((f) => ({
      path: f.path,
      content: f.reviewDecision === "rejected" ? f.originalContent : f.migratedContent,
    }));

    const reportMarkdown = buildMarkdownMigrationReport(
      projectName,
      body.migration,
      body.validation
    );

    const zipBytes = await buildExportZipBuffer(exportFiles, reportMarkdown);
    const buffer = Buffer.from(zipBytes);

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${projectName}-migrated.zip"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Export archive generation failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { getActiveMigrationProvider } from "@/lib/migration-engine";
import type { ProjectFile } from "@/types";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      files?: ProjectFile[];
      targetMigration?: string;
    };
    if (!body.files || !Array.isArray(body.files) || body.files.length === 0) {
      return NextResponse.json({ error: "No files supplied for migration." }, { status: 400 });
    }
    const provider = getActiveMigrationProvider();
    const migration = await provider.migrate(body.files, {
      targetMigration: body.targetMigration,
    });
    return NextResponse.json({ migration });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Migration execution failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

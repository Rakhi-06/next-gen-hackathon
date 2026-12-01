import { NextResponse } from "next/server";
import { runDeterministicValidation } from "@/lib/validator";
import type { MigrationSummary } from "@/types";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { migration?: MigrationSummary };
    if (!body.migration || !Array.isArray(body.migration.files)) {
      return NextResponse.json({ error: "Migration payload is required for validation." }, { status: 400 });
    }
    const validation = runDeterministicValidation(body.migration);
    return NextResponse.json({ validation });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Validation failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

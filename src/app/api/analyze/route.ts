import { NextResponse } from "next/server";
import { analyzeProjectFiles } from "@/lib/analyzer";
import type { ProjectFile } from "@/types";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      projectName?: string;
      files?: ProjectFile[];
      isDemoProject?: boolean;
    };
    if (!body.files || !Array.isArray(body.files) || body.files.length === 0) {
      return NextResponse.json({ error: "No files supplied for analysis." }, { status: 400 });
    }
    const analysis = analyzeProjectFiles(
      body.files,
      body.projectName || "custom-project",
      Boolean(body.isDemoProject)
    );
    return NextResponse.json({ analysis });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Analysis failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

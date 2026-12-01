import { NextResponse } from "next/server";
import { startPipelineJob, listJobs } from "@/lib/job-store";
import type { ProjectFile, AnalysisResult } from "@/types";

export async function GET() {
  return NextResponse.json({ jobs: listJobs() });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      projectName?: string;
      files?: ProjectFile[];
      isDemoProject?: boolean;
      mode?: "analyze" | "migrate" | "full";
      existingAnalysis?: AnalysisResult;
    };

    if (!body.files || !Array.isArray(body.files) || body.files.length === 0) {
      return NextResponse.json(
        { error: "At least one project file is required to start a pipeline job." },
        { status: 400 }
      );
    }

    const job = startPipelineJob({
      projectName: body.projectName || "uploaded-project",
      files: body.files,
      isDemoProject: Boolean(body.isDemoProject),
      mode: body.mode || "full",
      existingAnalysis: body.existingAnalysis,
    });

    return NextResponse.json({ job }, { status: 202 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to start pipeline job.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

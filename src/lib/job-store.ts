import type { PipelineJobState, ProjectFile, WorkflowStepId, StepStatus } from "@/types";
import { analyzeProjectFiles } from "@/lib/analyzer";
import { getActiveMigrationProvider } from "@/lib/migration-engine";
import { runDeterministicValidation } from "@/lib/validator";

// Keep server-side job state across Next.js dev hot reloads using globalThis
const globalForJobs = globalThis as unknown as {
  __apiGuardianJobs?: Map<string, PipelineJobState>;
};

const jobsMap = globalForJobs.__apiGuardianJobs ?? new Map<string, PipelineJobState>();
globalForJobs.__apiGuardianJobs = jobsMap;

function nowIso() {
  return new Date().toISOString();
}

function defaultStepStatuses(): Record<WorkflowStepId, StepStatus> {
  return {
    1: "completed",
    2: "pending",
    3: "pending",
    4: "pending",
    5: "pending",
    6: "pending",
    7: "pending",
  };
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function getJob(jobId: string): PipelineJobState | undefined {
  return jobsMap.get(jobId);
}

export function listJobs(): PipelineJobState[] {
  return Array.from(jobsMap.values()).sort(
    (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
  );
}

export async function executePipelineSync(params: {
  projectName: string;
  files: ProjectFile[];
  isDemoProject: boolean;
  mode: "analyze" | "migrate" | "full";
  existingAnalysis?: PipelineJobState["analysis"];
}): Promise<PipelineJobState> {
  const id = `job_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const statuses = defaultStepStatuses();
  const logs: PipelineJobState["logs"] = [
    {
      timestamp: nowIso(),
      step: params.mode === "migrate" ? 4 : 2,
      message: `Pipeline job ${id} executed for ${params.projectName} (${params.files.length} files).`,
      level: "info",
    },
  ];

  const analysis =
    params.mode === "migrate" && params.existingAnalysis
      ? params.existingAnalysis
      : analyzeProjectFiles(params.files, params.projectName, params.isDemoProject);

  statuses[2] = "completed";
  statuses[3] = "completed";
  logs.push(
    {
      timestamp: nowIso(),
      step: 2,
      message: `Detected ${analysis.detectedApisCount} API references (${analysis.breakingCount} breaking) across ${analysis.totalFiles} files.`,
      level: "success",
    },
    {
      timestamp: nowIso(),
      step: 3,
      message: `Risk score computed: ${analysis.riskAssessment.overallScore}/100 (${analysis.riskAssessment.level}).`,
      level: analysis.riskAssessment.overallScore >= 60 ? "warn" : "success",
    }
  );

  if (params.mode === "analyze") {
    const job: PipelineJobState = {
      id,
      status: "completed",
      activeStep: 3,
      progress: 100,
      stageLabel: "Analysis & Risk Assessment completed",
      stepStatuses: statuses,
      logs,
      analysis,
      startedAt: nowIso(),
      updatedAt: nowIso(),
    };
    jobsMap.set(id, job);
    return job;
  }

  const provider = getActiveMigrationProvider();
  const migration = await provider.migrate(params.files, {
    targetMigration: "Payment API v1 → Payment API v2",
  });
  statuses[4] = "completed";
  logs.push({
    timestamp: nowIso(),
    step: 4,
    message: `Migration generated: ${migration.filesModified} file(s) modified (${migration.totalRulesApplied} rules applied).`,
    level: "success",
  });

  const validation = runDeterministicValidation(migration);
  const hasFailures = validation.failed > 0;
  statuses[5] = hasFailures ? "failed" : "completed";
  logs.push({
    timestamp: nowIso(),
    step: 5,
    message: validation.summary,
    level: hasFailures ? "error" : "success",
  });

  const job: PipelineJobState = {
    id,
    status: "completed",
    activeStep: hasFailures ? 5 : 6,
    progress: 100,
    stageLabel: hasFailures
      ? `Validation failed (${validation.failed} failed check(s)) — Manual review required at Step 05`
      : `Validation complete (${validation.passed}/${validation.totalChecks} checks passed) — Ready for Review`,
    stepStatuses: statuses,
    logs,
    analysis,
    migration,
    validation,
    startedAt: nowIso(),
    updatedAt: nowIso(),
  };
  jobsMap.set(id, job);
  return job;
}

/**
 * Starts a genuine server-side asynchronous pipeline execution.
 * Client polls GET /api/jobs/[id]; switching viewingStep on the client never interrupts this job.
 */
export function startPipelineJob(params: {
  projectName: string;
  files: ProjectFile[];
  isDemoProject: boolean;
  mode: "analyze" | "migrate" | "full";
  existingAnalysis?: PipelineJobState["analysis"];
}): PipelineJobState {
  const id = `job_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const initialStatuses = defaultStepStatuses();

  if (params.mode === "migrate" && params.existingAnalysis) {
    initialStatuses[2] = "completed";
    initialStatuses[3] = "completed";
    initialStatuses[4] = "processing";
  } else {
    initialStatuses[2] = "processing";
  }

  const job: PipelineJobState = {
    id,
    status: "running",
    activeStep: params.mode === "migrate" ? 4 : 2,
    progress: params.mode === "migrate" ? 45 : 12,
    stageLabel:
      params.mode === "migrate"
        ? "Applying deterministic migration rules..."
        : "Scanning project files for API signatures...",
    stepStatuses: initialStatuses,
    logs: [
      {
        timestamp: nowIso(),
        step: params.mode === "migrate" ? 4 : 2,
        message: `Pipeline job ${id} initialized for ${params.projectName} (${params.files.length} files).`,
        level: "info",
      },
    ],
    analysis: params.existingAnalysis,
    startedAt: nowIso(),
    updatedAt: nowIso(),
  };

  jobsMap.set(id, job);

  // Execute asynchronously on the Node.js event loop (never blocking HTTP response)
  void executeJobAsync(job, params);

  return job;
}

async function executeJobAsync(
  job: PipelineJobState,
  params: {
    projectName: string;
    files: ProjectFile[];
    isDemoProject: boolean;
    mode: "analyze" | "migrate" | "full";
    existingAnalysis?: PipelineJobState["analysis"];
  }
) {
  try {
    // Stage 2: Analyze
    if (params.mode === "analyze" || params.mode === "full" || !job.analysis) {
      job.activeStep = 2;
      job.stepStatuses[2] = "processing";
      job.progress = 20;
      job.stageLabel = "Detecting API clients, endpoints, and auth patterns...";
      job.updatedAt = nowIso();
      await sleep(750);

      const analysis = analyzeProjectFiles(params.files, params.projectName, params.isDemoProject);
      job.analysis = analysis;
      job.stepStatuses[2] = "completed";
      job.progress = 38;
      job.logs.push({
        timestamp: nowIso(),
        step: 2,
        message: `Detected ${analysis.detectedApisCount} API references (${analysis.breakingCount} breaking) across ${analysis.totalFiles} files.`,
        level: "success",
      });
      job.updatedAt = nowIso();

      // Stage 3: Risk Assessment
      job.activeStep = 3;
      job.stepStatuses[3] = "processing";
      job.progress = 48;
      job.stageLabel = "Scoring breaking changes, auth impact, and schema risk...";
      job.updatedAt = nowIso();
      await sleep(700);

      job.stepStatuses[3] = "completed";
      job.progress = params.mode === "analyze" ? 100 : 56;
      job.logs.push({
        timestamp: nowIso(),
        step: 3,
        message: `Risk score computed: ${analysis.riskAssessment.overallScore}/100 (${analysis.riskAssessment.level}).`,
        level: analysis.riskAssessment.overallScore >= 60 ? "warn" : "success",
      });
      job.updatedAt = nowIso();

      if (params.mode === "analyze") {
        job.status = "completed";
        job.stageLabel = "Analysis & Risk Assessment completed";
        job.updatedAt = nowIso();
        return;
      }
    }

    // Stage 4: Migrate
    job.activeStep = 4;
    job.stepStatuses[4] = "processing";
    job.progress = 64;
    job.stageLabel = "Running Migration Engine transformations...";
    job.updatedAt = nowIso();
    await sleep(950);

    const provider = getActiveMigrationProvider();
    job.progress = 76;
    job.stageLabel = `Transforming source files with ${provider.name}...`;
    job.updatedAt = nowIso();
    await sleep(800);

    const migration = await provider.migrate(params.files, {
      targetMigration: "Payment API v1 → Payment API v2",
    });
    job.migration = migration;
    job.stepStatuses[4] = "completed";
    job.logs.push({
      timestamp: nowIso(),
      step: 4,
      message: `Migration generated: ${migration.filesModified} file(s) modified (${migration.totalRulesApplied} rules applied).`,
      level: "success",
    });
    job.updatedAt = nowIso();

    // Stage 5: Deterministic Validation
    job.activeStep = 5;
    job.stepStatuses[5] = "processing";
    job.progress = 88;
    job.stageLabel = "Running deterministic validation & schema checks...";
    job.updatedAt = nowIso();
    await sleep(850);

    const validation = runDeterministicValidation(migration);
    job.validation = validation;
    const hasFailures = validation.failed > 0;
    job.stepStatuses[5] = hasFailures ? "failed" : "completed";
    job.stepStatuses[6] = "pending";
    job.stepStatuses[7] = "pending";
    job.activeStep = hasFailures ? 5 : 6;
    job.progress = 100;
    job.status = "completed";
    job.stageLabel = hasFailures
      ? `Validation failed (${validation.failed} failed check(s)) — Manual review required at Step 05`
      : `Validation complete (${validation.passed}/${validation.totalChecks} checks passed) — Ready for Review`;
    job.logs.push({
      timestamp: nowIso(),
      step: 5,
      message: validation.summary,
      level: hasFailures ? "error" : "success",
    });
    job.updatedAt = nowIso();
  } catch (err) {
    const message = err instanceof Error ? err.message : "Pipeline execution failed";
    job.status = "failed";
    job.error = message;
    job.stepStatuses[job.activeStep] = "failed";
    job.stageLabel = `Failed at step ${job.activeStep}: ${message}`;
    job.logs.push({
      timestamp: nowIso(),
      step: job.activeStep,
      message,
      level: "error",
    });
    job.updatedAt = nowIso();
  }
}

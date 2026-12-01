"use client";

import {
  Wand2,
  FlaskConical,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Loader2,
  Download,
  ArrowRight,
  Cpu,
  Terminal,
  Info,
} from "lucide-react";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import { buildMarkdownMigrationReport } from "@/lib/validator";
import { cn } from "@/lib/utils";

export function StepMigrate() {
  const migration = useWorkspaceStore((s) => s.migration);
  const jobState = useWorkspaceStore((s) => s.jobState);
  const activeProcessingStep = useWorkspaceStore((s) => s.activeProcessingStep);
  const startPipeline = useWorkspaceStore((s) => s.startPipeline);
  const setViewingStep = useWorkspaceStore((s) => s.setViewingStep);

  const isMigrating = activeProcessingStep === 4;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-surface p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase text-accent-violet">
            <span>STEP 04 · AI &amp; RULE MIGRATION ENGINE</span>
            <span className="rounded border border-accent-cyan/35 bg-accent-cyan/10 px-2 py-0.5 text-[10px] text-accent-cyan">
              Demonstration Migration · Payment API v1 → v2
            </span>
          </div>
          <h2 className="mt-1 text-lg font-semibold text-ink-primary">
            {isMigrating
              ? `Migration Engine Running — ${jobState?.progress ?? 65}%`
              : migration
              ? `Transformed ${migration.filesModified} File(s) (${migration.totalRulesApplied} Rules Applied)`
              : "Ready to Execute Code Migration"}
          </h2>
          <p className="mt-1 text-xs text-ink-secondary max-w-2xl">
            {migration
              ? migration.summaryText
              : "Uses the local DeterministicPaymentV1ToV2Provider by default. External AI models plug into the same server-side MigrationEngineProvider abstraction without hardcoding keys."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={jobState?.status === "running"}
            onClick={() => void startPipeline("migrate")}
            className="inline-flex items-center gap-2 rounded-lg bg-accent-violet hover:bg-accent-violet/90 disabled:opacity-50 text-white px-4 py-2 text-xs font-semibold transition-colors"
          >
            {isMigrating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Wand2 className="h-3.5 w-3.5" />
            )}
            {migration ? "Re-run Migration" : "Run Migration Engine"}
          </button>
          {migration && (
            <button
              type="button"
              onClick={() => setViewingStep(5)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface-elevated px-3.5 py-2 text-xs font-semibold text-ink-primary hover:border-accent-cyan"
            >
              View Validation <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Live Backend Processing Progress Banner */}
      {isMigrating && jobState && (
        <div className="rounded-2xl border border-accent-violet/45 bg-accent-violet/8 p-5 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-2 font-semibold text-ink-primary">
              <Loader2 className="h-4 w-4 animate-spin text-accent-cyan" />
              {jobState.stageLabel}
            </span>
            <span className="font-mono text-accent-cyan font-semibold">{jobState.progress}%</span>
          </div>
          <div className="h-2 rounded-full bg-surface overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-accent-violet to-accent-cyan transition-all duration-300"
              style={{ width: `${jobState.progress}%` }}
            />
          </div>
          <p className="text-[11px] text-ink-secondary">
            Tip: Click Step 02 or Step 03 in the timeline above to inspect analysis while this server job continues running independently.
          </p>
        </div>
      )}

      {/* Provider Architecture Transparency Note */}
      <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-elevated/40 px-4 py-3 text-xs text-ink-secondary">
        <Cpu className="h-4 w-4 text-accent-cyan shrink-0 mt-0.5" />
        <span>
          <strong className="text-ink-primary">Active Provider:</strong>{" "}
          {migration?.engineName || "Deterministic Rule Engine (Payment API v1 → v2 Demo)"}. Arbitrary third-party APIs outside known deterministic rules require configuring a server-side AI provider in Settings.
        </span>
      </div>

      {/* File Transformation Explanations */}
      {migration && (
        <div className="space-y-3">
          {migration.files
            .filter((f) => f.changed)
            .map((file) => (
              <div
                key={file.path}
                className="rounded-2xl border border-border bg-surface overflow-hidden"
              >
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-border bg-surface-elevated/40 text-xs">
                  <span className="font-mono font-semibold text-ink-primary">{file.path}</span>
                  <div className="flex items-center gap-3 font-mono text-[11px]">
                    <span className="text-[#10B981]">+{file.additions}</span>
                    <span className="text-[#FB7185]">-{file.deletions}</span>
                    <span className="text-ink-muted">{file.explanations.length} rule(s)</span>
                  </div>
                </div>
                <div className="divide-y divide-border">
                  {file.explanations.map((exp, idx) => (
                    <div key={idx} className="p-3.5 text-xs space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-ink-primary">
                          <span className="font-mono text-accent-violet mr-1.5">[{exp.ruleId}]</span>
                          {exp.title}
                        </span>
                        <span className="font-mono text-[10px] uppercase rounded border border-border px-1.5 py-0.5 text-ink-muted">
                          Line {exp.line} · {exp.category}
                        </span>
                      </div>
                      <p className="text-ink-secondary">{exp.description}</p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1 font-mono text-[11px]">
                        <div className="rounded bg-[#FB7185]/10 border border-[#FB7185]/25 px-2.5 py-1.5 text-[#FB7185] overflow-x-auto">
                          - {exp.before}
                        </div>
                        <div className="rounded bg-[#10B981]/10 border border-[#10B981]/25 px-2.5 py-1.5 text-[#10B981] overflow-x-auto">
                          + {exp.after}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}

          {migration.filesModified === 0 && (
            <div className="rounded-2xl border border-[#10B981]/35 bg-[#10B981]/8 p-5 text-xs text-ink-secondary flex items-start gap-3">
              <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
              <span>
                <strong className="text-ink-primary block mb-0.5">
                  No Deprecated Payment API v1 Transformations Needed
                </strong>
                Zero deprecated v1 patterns were found in this project. Proceed to Step 05 (Test) to view the compliance &amp; structural validation checks, or switch to Demo #1 or Demo #2 above to see live code rewrites and failure gates.
              </span>
            </div>
          )}
        </div>
      )}

      {/* Server Job Logs */}
      {jobState && jobState.logs.length > 0 && (
        <div className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center gap-2 text-xs font-mono text-ink-muted mb-2">
            <Terminal className="h-3.5 w-3.5 text-accent-violet" />
            Backend Job Log ({jobState.id})
          </div>
          <div className="space-y-1 font-mono text-[11px] max-h-36 overflow-y-auto">
            {jobState.logs.map((l, i) => (
              <div key={i} className="text-ink-secondary">
                <span className="text-ink-muted mr-2">{l.timestamp.slice(11, 19)}</span>
                <span className="text-accent-cyan mr-2">[STEP 0{l.step}]</span>
                <span>{l.message}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function StepTest() {
  const projectName = useWorkspaceStore((s) => s.projectName);
  const migration = useWorkspaceStore((s) => s.migration);
  const validation = useWorkspaceStore((s) => s.validation);
  const setViewingStep = useWorkspaceStore((s) => s.setViewingStep);

  if (!validation || !migration) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-10 text-center">
        <FlaskConical className="h-8 w-8 text-accent-cyan mx-auto mb-3" />
        <h3 className="text-base font-semibold">Validation Pending Migration</h3>
        <p className="mt-1.5 text-xs text-ink-secondary max-w-md mx-auto">
          Run Step 04 first. API Guardian executes real deterministic static checks against the migrated files — never simulated pass badges.
        </p>
        <button
          type="button"
          onClick={() => setViewingStep(4)}
          className="mt-5 rounded-lg bg-accent-violet text-white px-4 py-2 text-xs font-semibold"
        >
          Go to Step 04 — Migrate
        </button>
      </div>
    );
  }

  const handleDownloadReport = (format: "md" | "json") => {
    const content =
      format === "md"
        ? buildMarkdownMigrationReport(projectName, migration, validation)
        : JSON.stringify({ projectName, migration, validation }, null, 2);
    const blob = new Blob([content], {
      type: format === "md" ? "text/markdown;charset=utf-8" : "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${projectName}-migration-report.${format}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-surface p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-accent-cyan">
            STEP 05 · DETERMINISTIC VALIDATION SUITE
          </div>
          <h2 className="mt-1 text-lg font-semibold text-ink-primary">
            {validation.passed} Passed · {validation.warnings} Warning(s) · {validation.failed} Failed
          </h2>
          <p className="mt-1 text-xs text-ink-secondary max-w-2xl">{validation.summary}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleDownloadReport("md")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface-elevated px-3 py-2 text-xs font-medium text-ink-primary hover:border-accent-cyan"
          >
            <Download className="h-3.5 w-3.5" /> Report (.md)
          </button>
          <button
            type="button"
            onClick={() => handleDownloadReport("json")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface-elevated px-3 py-2 text-xs font-medium text-ink-primary hover:border-accent-cyan"
          >
            <Download className="h-3.5 w-3.5" /> JSON
          </button>
          <button
            type="button"
            onClick={() => setViewingStep(6)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent-violet hover:bg-accent-violet/90 text-white px-4 py-2 text-xs font-semibold"
          >
            Inspect Diff Review <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Checks Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 rounded-2xl border border-border bg-surface overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-surface-elevated/40 text-xs font-semibold">
            Executed Deterministic Checks ({validation.totalChecks})
          </div>
          <div className="divide-y divide-border">
            {validation.checks.map((chk) => (
              <div key={chk.id} className="p-4 flex items-start gap-3 text-xs">
                {chk.status === "passed" ? (
                  <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
                ) : chk.status === "warning" ? (
                  <AlertTriangle className="h-4 w-4 text-[#F59E0B] shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="h-4 w-4 text-[#FB7185] shrink-0 mt-0.5" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-ink-primary">{chk.name}</span>
                    <span className="font-mono text-[10px] text-ink-muted">
                      {chk.category} · {chk.ruleRef}
                    </span>
                  </div>
                  <p className="mt-1 text-ink-secondary">{chk.details}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-border bg-surface p-4">
            <h3 className="text-xs font-semibold uppercase font-mono text-ink-muted mb-3">
              Changed Files Verified ({validation.changedFiles.length})
            </h3>
            <div className="space-y-1.5 font-mono text-[11px]">
              {validation.changedFiles.map((f) => (
                <div
                  key={f}
                  className="rounded-lg border border-border bg-surface-elevated/40 px-2.5 py-1.5 text-ink-primary truncate"
                >
                  {f}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#F59E0B]/30 bg-surface p-4">
            <h3 className="text-xs font-semibold uppercase font-mono text-[#F59E0B] mb-2.5">
              Compatibility Advisories
            </h3>
            {validation.compatibilityWarnings.length === 0 ? (
              <p className="text-xs text-ink-muted">No compatibility warnings.</p>
            ) : (
              <ul className="space-y-2 text-xs text-ink-secondary">
                {validation.compatibilityWarnings.map((w, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <AlertTriangle className="h-3.5 w-3.5 text-[#F59E0B] shrink-0 mt-0.5" />
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import {
  ScanSearch,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Network,
  Wand2,
  Loader2,
  Terminal,
} from "lucide-react";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import { cn, getRiskBadgeClasses } from "@/lib/utils";

export function StepAnalyze() {
  const analysis = useWorkspaceStore((s) => s.analysis);
  const jobState = useWorkspaceStore((s) => s.jobState);
  const activeProcessingStep = useWorkspaceStore((s) => s.activeProcessingStep);
  const startPipeline = useWorkspaceStore((s) => s.startPipeline);
  const setViewingStep = useWorkspaceStore((s) => s.setViewingStep);

  const isAnalyzing = activeProcessingStep === 2;

  if (!analysis) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-10 text-center">
        <ScanSearch className="h-8 w-8 text-accent-violet mx-auto mb-3" />
        <h3 className="text-base font-semibold">No Analysis Results Yet</h3>
        <p className="mt-1.5 text-xs text-ink-secondary max-w-md mx-auto">
          Run static analysis on your imported files to detect external API providers, endpoints, authentication headers, and affected modules.
        </p>
        <button
          type="button"
          onClick={() => void startPipeline("analyze")}
          className="mt-5 rounded-lg bg-accent-violet text-white px-4 py-2 text-xs font-semibold"
        >
          Analyze Project Now
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-surface p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-accent-cyan">
            <span>STEP 02 · STATIC API DISCOVERY</span>
            {analysis.isDemoProject && (
              <span className="rounded bg-accent-cyan/15 px-1.5 py-0.5 text-[10px]">
                Demo Codebase
              </span>
            )}
          </div>
          <h2 className="mt-1 text-lg font-semibold text-ink-primary">
            Detected {analysis.detectedApisCount} API Reference(s) across {analysis.totalFiles} Files
          </h2>
          <p className="mt-1 text-xs text-ink-secondary">
            {analysis.dependencyGraph.impactSummary.headline}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/workspace/dependency-xray"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface-elevated px-3.5 py-2 text-xs font-medium text-ink-primary hover:border-accent-cyan transition-colors"
          >
            <Network className="h-3.5 w-3.5 text-accent-cyan" />
            Inspect Dependency X-Ray
          </Link>
          <button
            type="button"
            onClick={() => setViewingStep(3)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent-violet hover:bg-accent-violet/90 text-white px-4 py-2 text-xs font-semibold transition-colors"
          >
            View Risk Assessment <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {isAnalyzing && (
        <div className="flex items-center gap-3 rounded-xl border border-accent-cyan/40 bg-accent-cyan/10 px-4 py-3 text-xs text-accent-cyan">
          <Loader2 className="h-4 w-4 animate-spin shrink-0" />
          <span className="font-mono">{jobState?.stageLabel}</span>
        </div>
      )}

      {/* Detected Usages Table */}
      <div className="rounded-2xl border border-border bg-surface overflow-hidden">
        <div className="px-5 py-3 border-b border-border bg-surface-elevated/40 flex items-center justify-between text-xs">
          <span className="font-semibold text-ink-primary">
            API Call Inventory ({analysis.usages.length})
          </span>
          <span className="font-mono text-[#FB7185]">
            {analysis.breakingCount} breaking pattern(s)
          </span>
        </div>
        {analysis.usages.length === 0 ? (
          <div className="p-8 text-center text-xs text-ink-muted">
            No external HTTP URLs or known API SDK invocations were found in the uploaded files.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-surface-elevated/30 text-[11px] font-mono uppercase text-ink-muted">
                <tr>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">API / Endpoint</th>
                  <th className="px-4 py-2.5">Module</th>
                  <th className="px-4 py-2.5">Location</th>
                  <th className="px-4 py-2.5">Finding</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {analysis.usages.map((u) => (
                  <tr key={u.id} className="hover:bg-surface-elevated/40 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] uppercase",
                          u.status === "critical"
                            ? "border-[#FB7185]/40 bg-[#FB7185]/12 text-[#FB7185]"
                            : u.status === "warning"
                            ? "border-[#F59E0B]/40 bg-[#F59E0B]/12 text-[#F59E0B]"
                            : "border-[#10B981]/40 bg-[#10B981]/12 text-[#10B981]"
                        )}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-ink-primary">{u.apiName}</div>
                      <div className="font-mono text-[11px] text-accent-cyan">{u.endpoint}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-ink-secondary">{u.moduleName}</td>
                    <td className="px-4 py-3 whitespace-nowrap font-mono text-[11px] text-ink-muted">
                      {u.filePath}:{u.line}
                    </td>
                    <td className="px-4 py-3 max-w-md">
                      <div className="text-ink-secondary">
                        {u.issueSummary || "Active non-breaking integration"}
                      </div>
                      <code className="mt-1 block truncate font-mono text-[10.5px] text-ink-muted">
                        {u.snippet}
                      </code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function StepRisk() {
  const analysis = useWorkspaceStore((s) => s.analysis);
  const startPipeline = useWorkspaceStore((s) => s.startPipeline);
  const jobState = useWorkspaceStore((s) => s.jobState);

  if (!analysis) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-10 text-center">
        <ShieldAlert className="h-8 w-8 text-[#F59E0B] mx-auto mb-3" />
        <h3 className="text-base font-semibold">Run Analysis First</h3>
        <p className="mt-1.5 text-xs text-ink-secondary">
          Risk scoring requires scanned API references from Step 02.
        </p>
      </div>
    );
  }

  const risk = analysis.riskAssessment;
  const isRunning = jobState?.status === "running";

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-surface p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 flex-col items-center justify-center rounded-2xl border border-[#F59E0B]/40 bg-[#F59E0B]/10">
            <span className="font-mono text-xl font-bold text-ink-primary">{risk.overallScore}</span>
            <span className="font-mono text-[9px] text-ink-muted">/ 100</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono uppercase text-ink-muted">
                STEP 03 · RISK ASSESSMENT
              </span>
              <span
                className={cn(
                  "rounded border px-2 py-0.5 text-[10px] font-mono font-semibold",
                  getRiskBadgeClasses(risk.level)
                )}
              >
                {risk.level} Risk
              </span>
              {risk.isSampleData && (
                <span className="rounded bg-surface-elevated border border-border px-2 py-0.5 text-[10px] font-mono text-ink-muted">
                  Sample Demo Score
                </span>
              )}
            </div>
            <h2 className="mt-1 text-lg font-semibold text-ink-primary">
              Risk Score: {risk.overallScore}/100 — {risk.level}
            </h2>
            <p className="text-xs text-ink-secondary mt-0.5">
              Computed deterministically from detected breaking changes, auth changes, schema diffs, and module coupling.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/workspace/risk-radar"
            className="rounded-lg border border-border-strong bg-surface-elevated px-3.5 py-2 text-xs font-medium text-ink-primary hover:border-accent-cyan transition-colors"
          >
            Open Full Risk Radar
          </Link>
          <button
            type="button"
            disabled={isRunning}
            onClick={() => void startPipeline("migrate")}
            className="inline-flex items-center gap-2 rounded-lg bg-accent-violet hover:bg-accent-violet/90 disabled:opacity-50 text-white px-4 py-2 text-xs font-semibold transition-colors"
          >
            {isRunning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
            Start Automated Migration (Step 04)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Reasons */}
        <div className="lg:col-span-5 rounded-2xl border border-border bg-surface p-5 space-y-3">
          <h3 className="text-sm font-semibold text-ink-primary">Primary Risk Drivers</h3>
          {risk.reasons.map((r, i) => (
            <div
              key={i}
              className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-elevated/40 p-3 text-xs text-ink-secondary"
            >
              <AlertTriangle className="h-4 w-4 text-[#F59E0B] shrink-0 mt-0.5" />
              <span>{r}</span>
            </div>
          ))}

          {jobState && jobState.logs.length > 0 && (
            <div className="pt-2">
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-ink-muted mb-2">
                <Terminal className="h-3 w-3" /> Pipeline Telemetry
              </div>
              <div className="rounded-lg border border-border bg-canvas p-2.5 space-y-1 font-mono text-[11px] max-h-32 overflow-y-auto">
                {jobState.logs.map((log, i) => (
                  <div key={i} className="text-ink-secondary">
                    <span className="text-accent-cyan">[0{log.step}]</span> {log.message}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 7 Dimensions Breakdown */}
        <div className="lg:col-span-7 rounded-2xl border border-border bg-surface p-5 space-y-3.5">
          <h3 className="text-sm font-semibold text-ink-primary">7-Vector Scoring Breakdown</h3>
          {risk.dimensions.map((dim) => (
            <div key={dim.key} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-ink-primary">{dim.label}</span>
                <span className="font-mono text-ink-secondary">
                  {dim.score}/100 ·{" "}
                  <span
                    className={cn(
                      dim.score >= 80
                        ? "text-[#FB7185]"
                        : dim.score >= 60
                        ? "text-[#F59E0B]"
                        : dim.score >= 35
                        ? "text-accent-cyan"
                        : "text-[#10B981]"
                    )}
                  >
                    {dim.severity}
                  </span>
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-surface-elevated overflow-hidden">
                <div
                  className={cn(
                    "h-full rounded-full",
                    dim.score >= 80
                      ? "bg-[#FB7185]"
                      : dim.score >= 60
                      ? "bg-[#F59E0B]"
                      : dim.score >= 35
                      ? "bg-accent-cyan"
                      : "bg-[#10B981]"
                  )}
                  style={{ width: `${dim.score}%` }}
                />
              </div>
              <p className="text-[11px] text-ink-muted">{dim.finding}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

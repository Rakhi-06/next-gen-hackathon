"use client";

import { useEffect, useState } from "react";
import {
  Download,
  Github,
  CheckCircle2,
  ShieldAlert,
  FileCode2,
  GitBranch,
  AlertTriangle,
  Loader2,
  X,
  Lock,
} from "lucide-react";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import { cn } from "@/lib/utils";

export function StepExport() {
  const projectName = useWorkspaceStore((s) => s.projectName);
  const migration = useWorkspaceStore((s) => s.migration);
  const validation = useWorkspaceStore((s) => s.validation);
  const markExportCompleted = useWorkspaceStore((s) => s.markExportCompleted);
  const setViewingStep = useWorkspaceStore((s) => s.setViewingStep);

  const [downloading, setDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const [githubModalOpen, setGithubModalOpen] = useState(false);
  const [githubStatus, setGithubStatus] = useState<{
    configured: boolean;
    reason: string;
  } | null>(null);
  const [repoInput, setRepoInput] = useState(`org/${projectName}`);
  const [targetBranch, setTargetBranch] = useState("api-guardian/payment-api-v2-migration");
  const [approvedCheckbox, setApprovedCheckbox] = useState(false);
  const [githubApplyMsg, setGithubApplyMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/github/status")
      .then((r) => r.json())
      .then((d) => setGithubStatus({ configured: Boolean(d.configured), reason: d.reason || "" }))
      .catch(() =>
        setGithubStatus({
          configured: false,
          reason: "Unable to verify GitHub token status; repository writes disabled.",
        })
      );
  }, []);

  if (!migration) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-10 text-center">
        <h3 className="text-base font-semibold text-ink-primary">Export Ready After Migration</h3>
        <p className="mt-2 text-xs text-ink-secondary max-w-md mx-auto">
          Run the Migration Engine in Step 04 and review diffs in Step 06 to generate a downloadable ZIP archive or review the optional GitHub pull request workflow.
        </p>
        <button
          type="button"
          onClick={() => setViewingStep(4)}
          className="mt-5 rounded-lg bg-accent-violet hover:bg-accent-violet/90 text-white px-4 py-2 text-xs font-semibold"
        >
          Go to Step 04 — Migrate
        </button>
      </div>
    );
  }

  const changedFiles = migration.files.filter((f) => f.changed);
  const acceptedFiles = changedFiles.filter((f) => f.reviewDecision !== "rejected");
  const rejectedFiles = changedFiles.filter((f) => f.reviewDecision === "rejected");

  const handleDownloadZip = async () => {
    setDownloading(true);
    setExportError(null);
    try {
      const res = await fetch("/api/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectName, migration, validation }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to generate ZIP archive.");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${projectName}-migrated.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setDownloadSuccess(true);
      markExportCompleted();
    } catch (err) {
      setExportError(err instanceof Error ? err.message : "Export failed.");
    } finally {
      setDownloading(false);
    }
  };

  const handleApplyGithub = async () => {
    setGithubApplyMsg(null);
    const res = await fetch("/api/github/apply", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        repository: repoInput,
        baseBranch: "main",
        targetBranch,
        confirmed: approvedCheckbox,
        files: acceptedFiles.map((f) => ({ path: f.path, content: f.migratedContent })),
      }),
    });
    const data = await res.json().catch(() => ({}));
    setGithubApplyMsg(data.error || "Repository write blocked because GitHub authentication is not configured.");
  };

  return (
    <div className="space-y-5">
      {/* Export Summary Banner */}
      <div className="rounded-2xl border border-border bg-surface p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-accent-cyan">
            STEP 07 · SAFE DELIVERY
          </div>
          <h2 className="mt-1 text-lg font-semibold text-ink-primary">
            Export Migrated Project
          </h2>
          <p className="mt-1 text-xs text-ink-secondary">
            {acceptedFiles.length} modified file(s) accepted · {rejectedFiles.length} rejected (kept original) · Includes <code className="font-mono text-ink-primary">MIGRATION_REPORT.md</code>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={downloading}
            onClick={() => void handleDownloadZip()}
            className="inline-flex items-center gap-2 rounded-xl bg-accent-violet hover:bg-accent-violet/90 disabled:opacity-50 text-white px-5 py-2.5 text-xs font-semibold transition-colors"
          >
            {downloading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            Download Migrated Project
          </button>

          <button
            type="button"
            onClick={() => {
              setGithubApplyMsg(null);
              setApprovedCheckbox(false);
              setGithubModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-border-strong bg-surface-elevated hover:border-accent-cyan text-ink-primary px-4 py-2.5 text-xs font-semibold transition-colors"
          >
            <Github className="h-4 w-4" />
            Apply to GitHub
          </button>
        </div>
      </div>

      {downloadSuccess && (
        <div className="flex items-center gap-2.5 rounded-xl border border-[#10B981]/40 bg-[#10B981]/10 px-4 py-3 text-xs text-[#10B981]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            Downloaded <strong>{projectName}-migrated.zip</strong> with all accepted changes and full deterministic validation report.
          </span>
        </div>
      )}

      {exportError && (
        <div className="flex items-center gap-2.5 rounded-xl border border-[#FB7185]/40 bg-[#FB7185]/10 px-4 py-3 text-xs text-[#FB7185]">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>{exportError}</span>
        </div>
      )}

      {/* Package Manifest */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-2xl border border-border bg-surface p-5">
          <h3 className="text-sm font-semibold text-ink-primary mb-3">
            Files Included in Export Bundle ({migration.files.length + 1})
          </h3>
          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
            {migration.files.map((f) => (
              <div
                key={f.path}
                className="flex items-center justify-between rounded-lg border border-border bg-surface-elevated/40 px-3 py-2 text-xs"
              >
                <span className="flex items-center gap-2 font-mono text-ink-primary truncate">
                  <FileCode2 className="h-3.5 w-3.5 text-accent-violet shrink-0" />
                  <span className="truncate">{f.path}</span>
                </span>
                <span
                  className={cn(
                    "shrink-0 rounded px-2 py-0.5 font-mono text-[10px]",
                    !f.changed
                      ? "bg-surface text-ink-muted border border-border"
                      : f.reviewDecision === "rejected"
                      ? "bg-[#FB7185]/15 text-[#FB7185]"
                      : "bg-[#10B981]/15 text-[#10B981]"
                  )}
                >
                  {!f.changed
                    ? "UNCHANGED"
                    : f.reviewDecision === "rejected"
                    ? "REVERTED TO ORIGINAL"
                    : `MIGRATED (+${f.additions}/-${f.deletions})`}
                </span>
              </div>
            ))}
            <div className="flex items-center justify-between rounded-lg border border-accent-cyan/30 bg-accent-cyan/8 px-3 py-2 text-xs">
              <span className="font-mono text-ink-primary">MIGRATION_REPORT.md</span>
              <span className="font-mono text-[10px] text-accent-cyan">GENERATED SUMMARY</span>
            </div>
          </div>
        </div>

        {/* Optional GitHub Safety Status */}
        <div className="lg:col-span-5 rounded-2xl border border-border bg-surface p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-accent-cyan" />
                <h3 className="text-sm font-semibold text-ink-primary">Optional GitHub PR Policy</h3>
              </div>
              <span
                className={cn(
                  "rounded px-2 py-0.5 font-mono text-[10px] border",
                  githubStatus?.configured
                    ? "bg-[#10B981]/15 text-[#10B981] border-[#10B981]/30"
                    : "bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/30"
                )}
              >
                {githubStatus?.configured ? "TOKEN DETECTED" : "UNCONFIGURED"}
              </span>
            </div>

            <p className="text-xs text-ink-secondary leading-relaxed">
              {githubStatus?.reason || "Checking backend GitHub authentication status..."}
            </p>

            <ul className="mt-4 space-y-2 text-xs text-ink-secondary">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981] shrink-0" />
                Never pushes directly to <code className="font-mono">main</code> — always targets a feature branch &amp; PR.
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981] shrink-0" />
                Requires explicit confirmation dialog before any API write.
              </li>
              <li className="flex items-center gap-2">
                <Lock className="h-3.5 w-3.5 text-accent-violet shrink-0" />
                Zero simulated PR success when unauthenticated.
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => setGithubModalOpen(true)}
            className="mt-5 w-full rounded-lg border border-border-strong hover:border-accent-cyan bg-surface-elevated py-2 text-xs font-semibold text-ink-primary transition-colors"
          >
            Inspect GitHub Confirmation Dialog
          </button>
        </div>
      </div>

      {/* Explicit Approval GitHub Confirmation Modal */}
      {githubModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setGithubModalOpen(false)}
            className="fixed inset-0 bg-black/65 backdrop-blur-xs"
          />
          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-border-strong bg-surface shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Github className="h-4 w-4 text-ink-primary" />
                <h3 className="text-sm font-semibold">Apply Migration to GitHub (Pull Request)</h3>
              </div>
              <button
                type="button"
                onClick={() => setGithubModalOpen(false)}
                className="p-1 rounded-lg text-ink-muted hover:text-ink-primary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              {!githubStatus?.configured && (
                <div className="flex items-start gap-2.5 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-3 text-ink-secondary">
                  <AlertTriangle className="h-4 w-4 text-[#F59E0B] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-ink-primary block">Repository Writes Disabled</strong>
                    <span>
                      GitHub authentication (<code className="font-mono">GITHUB_TOKEN</code>) is not configured on this server. You can preview the PR manifest below, or use <strong>Download Migrated Project</strong> to apply changes locally.
                    </span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-mono text-ink-muted mb-1">
                    Repository
                  </label>
                  <input
                    type="text"
                    value={repoInput}
                    onChange={(e) => setRepoInput(e.target.value)}
                    className="w-full rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-xs text-ink-primary"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono text-ink-muted mb-1">
                    New Target Branch (PR)
                  </label>
                  <input
                    type="text"
                    value={targetBranch}
                    onChange={(e) => setTargetBranch(e.target.value)}
                    className="w-full rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-xs text-ink-primary"
                  />
                </div>
              </div>

              <div>
                <div className="text-[11px] font-mono text-ink-muted mb-1.5">
                  Files Being Changed ({acceptedFiles.length})
                </div>
                <div className="max-h-32 overflow-y-auto rounded-lg border border-border bg-canvas p-2.5 space-y-1 font-mono text-[11px]">
                  {acceptedFiles.map((f) => (
                    <div key={f.path} className="flex justify-between text-ink-secondary">
                      <span className="truncate">{f.path}</span>
                      <span className="text-[#10B981]">
                        +{f.additions} / -{f.deletions}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-border bg-surface-elevated/50 p-3">
                <div className="text-[11px] font-mono text-ink-muted mb-1">Migration Summary</div>
                <p className="text-ink-secondary leading-relaxed">{migration.summaryText}</p>
              </div>

              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={approvedCheckbox}
                  onChange={(e) => setApprovedCheckbox(e.target.checked)}
                  className="mt-0.5 rounded border-border accent-accent-violet"
                />
                <span className="text-ink-secondary">
                  I have reviewed the diffs and explicitly approve creating branch{" "}
                  <code className="font-mono text-ink-primary">{targetBranch}</code> and opening a pull request.
                </span>
              </label>

              {githubApplyMsg && (
                <div className="rounded-lg border border-[#FB7185]/40 bg-[#FB7185]/10 p-2.5 text-[#FB7185]">
                  {githubApplyMsg}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-border bg-surface-elevated/40 px-5 py-3">
              <button
                type="button"
                onClick={() => setGithubModalOpen(false)}
                className="rounded-lg border border-border px-3.5 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink-primary"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!githubStatus?.configured || !approvedCheckbox}
                onClick={() => void handleApplyGithub()}
                title={
                  !githubStatus?.configured
                    ? "Disabled until GITHUB_TOKEN is configured on the server"
                    : "Create pull request"
                }
                className="rounded-lg bg-accent-violet hover:bg-accent-violet/90 disabled:opacity-40 disabled:cursor-not-allowed text-white px-4 py-1.5 text-xs font-semibold transition-colors"
              >
                {githubStatus?.configured ? "Create Pull Request" : "Disabled (No GitHub Auth)"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

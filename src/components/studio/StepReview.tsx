"use client";

import { useState } from "react";
import {
  GitCompare,
  Check,
  X,
  Copy,
  Download,
  FileCode2,
  ArrowRight,
  Columns2,
  AlignJustify,
} from "lucide-react";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import { DiffEditorPane } from "@/components/studio/CodeEditorPane";
import { cn, getLanguageFromPath } from "@/lib/utils";

export function StepReview() {
  const migration = useWorkspaceStore((s) => s.migration);
  const setFileReviewDecision = useWorkspaceStore((s) => s.setFileReviewDecision);
  const setViewingStep = useWorkspaceStore((s) => s.setViewingStep);

  const changedFiles = migration?.files.filter((f) => f.changed) ?? [];
  const [selectedPath, setSelectedPath] = useState<string>(
    changedFiles[0]?.path || migration?.files[0]?.path || ""
  );
  const [sideBySide, setSideBySide] = useState(true);
  const [copied, setCopied] = useState(false);

  if (!migration) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-10 text-center">
        <GitCompare className="h-8 w-8 text-accent-violet mx-auto mb-3" />
        <h3 className="text-base font-semibold">No Code Diff Available Yet</h3>
        <p className="mt-1.5 text-xs text-ink-secondary max-w-md mx-auto">
          Complete Step 04 (Migrate) to compare original code against migrated code in Monaco DiffEditor.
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

  const activeFile =
    migration.files.find((f) => f.path === selectedPath) ||
    changedFiles[0] ||
    migration.files[0];

  const acceptedCount = changedFiles.filter((f) => f.reviewDecision === "accepted").length;
  const rejectedCount = changedFiles.filter((f) => f.reviewDecision === "rejected").length;

  const handleCopy = async () => {
    if (!activeFile) return;
    await navigator.clipboard.writeText(activeFile.migratedContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadSingle = () => {
    if (!activeFile) return;
    const blob = new Blob([activeFile.migratedContent], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = activeFile.path.split("/").pop() || "migrated.ts";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Impact Summary Bar */}
      <div className="rounded-2xl border border-border bg-surface p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-accent-violet">
            STEP 06 · BEFORE &amp; AFTER CODE REVIEW
          </div>
          <h2 className="mt-0.5 text-base font-semibold text-ink-primary">
            {changedFiles.length} Modified Files · {acceptedCount} Accepted · {rejectedCount} Rejected
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSideBySide((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-elevated px-3 py-1.5 text-xs text-ink-secondary hover:text-ink-primary"
          >
            {sideBySide ? <Columns2 className="h-3.5 w-3.5" /> : <AlignJustify className="h-3.5 w-3.5" />}
            {sideBySide ? "Side-by-Side" : "Inline Diff"}
          </button>
          <button
            type="button"
            onClick={() => setViewingStep(7)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent-violet hover:bg-accent-violet/90 text-white px-4 py-1.5 text-xs font-semibold"
          >
            Proceed to Export <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Main Monaco Diff Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-border bg-surface overflow-hidden">
        {/* Left Modified Files Rail */}
        <div className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-border flex flex-col max-h-[540px]">
          <div className="px-3.5 py-2.5 border-b border-border bg-surface-elevated/40 text-[11px] font-mono uppercase text-ink-muted">
            Changed Files ({changedFiles.length})
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {changedFiles.map((file) => {
              const selected = activeFile?.path === file.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={cn(
                    "w-full rounded-lg p-2.5 text-left transition-colors border",
                    selected
                      ? "border-accent-violet/50 bg-accent-violet/10"
                      : "border-transparent hover:bg-surface-elevated"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-mono text-xs text-ink-primary truncate">
                      <FileCode2 className="h-3.5 w-3.5 text-accent-violet shrink-0" />
                      <span className="truncate">{file.path.split("/").pop()}</span>
                    </span>
                    <span
                      className={cn(
                        "rounded px-1.5 py-0.5 text-[9px] font-mono uppercase shrink-0",
                        file.reviewDecision === "accepted"
                          ? "bg-[#10B981]/15 text-[#10B981]"
                          : file.reviewDecision === "rejected"
                          ? "bg-[#FB7185]/15 text-[#FB7185]"
                          : "bg-surface-elevated text-ink-muted"
                      )}
                    >
                      {file.reviewDecision}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-ink-muted">
                    <span className="truncate max-w-[140px]">{file.path}</span>
                    <span>
                      <span className="text-[#10B981]">+{file.additions}</span>{" "}
                      <span className="text-[#FB7185]">-{file.deletions}</span>
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Diff Editor + File Controls */}
        <div className="lg:col-span-9 flex flex-col">
          {activeFile ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-elevated/40 px-4 py-2.5">
                <div className="flex items-center gap-2 text-xs font-mono text-ink-primary min-w-0">
                  <span className="truncate">{activeFile.path}</span>
                  <span className="hidden sm:inline text-[11px] text-ink-muted">
                    (Left: Original · Right: Migrated)
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void setFileReviewDecision(activeFile.path, "accepted")}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                      activeFile.reviewDecision === "accepted"
                        ? "border-[#10B981] bg-[#10B981]/15 text-[#10B981]"
                        : "border-border text-ink-secondary hover:border-[#10B981]"
                    )}
                  >
                    <Check className="h-3.5 w-3.5" /> Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => void setFileReviewDecision(activeFile.path, "rejected")}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                      activeFile.reviewDecision === "rejected"
                        ? "border-[#FB7185] bg-[#FB7185]/15 text-[#FB7185]"
                        : "border-border text-ink-secondary hover:border-[#FB7185]"
                    )}
                  >
                    <X className="h-3.5 w-3.5" /> Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopy()}
                    className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs text-ink-secondary hover:text-ink-primary"
                  >
                    <Copy className="h-3.5 w-3.5" /> {copied ? "Copied" : "Copy"}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadSingle}
                    className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs text-ink-secondary hover:text-ink-primary"
                  >
                    <Download className="h-3.5 w-3.5" /> Save
                  </button>
                </div>
              </div>

              <DiffEditorPane
                original={activeFile.originalContent}
                modified={activeFile.migratedContent}
                language={getLanguageFromPath(activeFile.path)}
                height="460px"
                renderSideBySide={sideBySide}
              />

              {/* Per-file Impact Explanations Footer */}
              <div className="border-t border-border bg-surface-elevated/30 px-4 py-2.5 text-xs text-ink-secondary flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong className="text-ink-primary">{activeFile.explanations.length} deterministic transformation(s)</strong> applied in this file. Rejecting a file reverts it to original and updates validation checks automatically.
                </span>
              </div>
            </>
          ) : (
            <div className="h-[460px] flex items-center justify-center text-xs text-ink-muted">
              No modified files to compare.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

"use client";

import { useRef, useState } from "react";
import {
  FileCode2,
  Upload,
  FolderArchive,
  ClipboardPaste,
  Github,
  Sparkles,
  Play,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Info,
} from "lucide-react";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import { CodeEditorPane } from "@/components/studio/CodeEditorPane";
import { cn, formatBytes, getLanguageFromPath, inferModuleName } from "@/lib/utils";
import type { ProjectFile } from "@/types";

type ImportTab = "explorer" | "paste" | "upload" | "zip" | "github";

const SAMPLE_PASTE_SNIPPET = `// Paste your code snippet here to analyze real API calls
import { PaymentSDK } from "@payflow/sdk-v1";

const payment = new PaymentSDK({
  baseUrl: "https://api.payflow.dev/v1",
  api_key: process.env.PAYFLOW_API_KEY || "",
});

export async function checkoutOrder(amount: number) {
  const charge = await payment.createCharge({
    amount,
    currency: "INR",
    source_token: "tok_visa_demo",
  });
  return { id: charge.charge_id, paid: charge.amount_charged };
}`;

export function StepImport() {
  const files = useWorkspaceStore((s) => s.files);
  const projectName = useWorkspaceStore((s) => s.projectName);
  const isDemoProject = useWorkspaceStore((s) => s.isDemoProject);
  const selectedFilePath = useWorkspaceStore((s) => s.selectedFilePath);
  const setSelectedFilePath = useWorkspaceStore((s) => s.setSelectedFilePath);
  const updateFileContent = useWorkspaceStore((s) => s.updateFileContent);
  const setUploadedProject = useWorkspaceStore((s) => s.setUploadedProject);
  const loadDemoWorkspace = useWorkspaceStore((s) => s.loadDemoWorkspace);
  const startPipeline = useWorkspaceStore((s) => s.startPipeline);
  const jobState = useWorkspaceStore((s) => s.jobState);

  const [activeTab, setActiveTab] = useState<ImportTab>("explorer");
  const [pasteFileName, setPasteFileName] = useState("src/checkout.ts");
  const [pasteCode, setPasteCode] = useState(SAMPLE_PASTE_SNIPPET);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadNote, setUploadNote] = useState<string | null>(null);
  const [githubRepoUrl, setGithubRepoUrl] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const zipInputRef = useRef<HTMLInputElement>(null);

  const selectedFile = files.find((f) => f.path === selectedFilePath) || files[0];
  const isRunning = jobState?.status === "running";

  const handleFilesUpload = async (fileList: FileList | null, expectedMode: "files" | "zip") => {
    if (!fileList || fileList.length === 0) return;
    setUploadError(null);
    setUploadNote(null);
    setUploading(true);

    try {
      const formData = new FormData();
      Array.from(fileList).forEach((f) => formData.append("files", f));

      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to process uploaded files.");
      }

      const uploaded: ProjectFile[] = data.files;
      const inferredName =
        expectedMode === "zip"
          ? fileList[0].name.replace(/\.zip$/i, "")
          : uploaded.length === 1
          ? uploaded[0].name.replace(/\.[^.]+$/, "")
          : `uploaded-${uploaded.length}-files`;

      setUploadedProject(inferredName, uploaded);
      setUploadNote(
        `Safely loaded ${uploaded.length} source file(s)${
          data.skipped?.length ? ` (${data.skipped.length} non-code/ignored files skipped)` : ""
        }.`
      );
      setActiveTab("explorer");
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      setIsDragging(false);
    }
  };

  const handleLoadPastedCode = () => {
    if (!pasteCode.trim()) {
      setUploadError("Paste some code before importing.");
      return;
    }
    const cleanPath = pasteFileName.trim() || "src/snippet.ts";
    const pastedFile: ProjectFile = {
      path: cleanPath,
      name: cleanPath.split("/").pop() || cleanPath,
      language: getLanguageFromPath(cleanPath),
      content: pasteCode,
      size: pasteCode.length,
      module: inferModuleName(cleanPath),
    };
    setUploadedProject("pasted-code-project", [pastedFile]);
    setUploadError(null);
    setUploadNote(`Imported pasted file "${cleanPath}". Ready to analyze.`);
    setActiveTab("explorer");
  };

  return (
    <div className="space-y-4">
      {/* Header Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "explorer", label: `Project Explorer (${files.length})`, icon: FileCode2 },
              { id: "paste", label: "Paste Code", icon: ClipboardPaste },
              { id: "upload", label: "Upload Files", icon: Upload },
              { id: "zip", label: "Upload ZIP", icon: FolderArchive },
              { id: "github", label: "GitHub (Optional)", icon: Github },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setActiveTab(t.id);
                  setUploadError(null);
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                  activeTab === t.id
                    ? "border-accent-violet bg-accent-violet/15 text-ink-primary"
                    : "border-border bg-surface-elevated/40 text-ink-secondary hover:text-ink-primary"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isDemoProject && (
            <button
              type="button"
              onClick={() => {
                loadDemoWorkspace();
                setUploadNote("Loaded Demo E-Commerce Project (nexcart-commerce-web).");
                setActiveTab("explorer");
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface-elevated px-3 py-2 text-xs font-medium text-ink-primary hover:border-accent-cyan transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5 text-accent-cyan" />
              Load Demo Project
            </button>
          )}
          <button
            type="button"
            disabled={isRunning || files.length === 0}
            onClick={() => void startPipeline("analyze")}
            className="inline-flex items-center gap-2 rounded-lg border border-accent-violet/50 bg-accent-violet/15 hover:bg-accent-violet/25 disabled:opacity-50 text-accent-violet px-3.5 py-2 text-xs font-semibold transition-colors"
          >
            {isRunning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
            Analyze Project
          </button>
          <button
            type="button"
            disabled={isRunning || files.length === 0}
            onClick={() => void startPipeline("full")}
            className="inline-flex items-center gap-2 rounded-lg bg-accent-violet hover:bg-accent-violet/90 disabled:opacity-50 text-white px-4 py-2 text-xs font-semibold transition-colors"
          >
            {isRunning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            Analyze &amp; Run Full Migration
          </button>
        </div>
      </div>

      {uploadError && (
        <div className="flex items-center gap-2 rounded-xl border border-[#FB7185]/40 bg-[#FB7185]/10 px-4 py-2.5 text-xs text-[#FB7185]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      {uploadNote && (
        <div className="flex items-center gap-2 rounded-xl border border-[#10B981]/40 bg-[#10B981]/10 px-4 py-2.5 text-xs text-[#10B981]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{uploadNote}</span>
        </div>
      )}

      {/* TAB: Explorer + Monaco Editor */}
      {activeTab === "explorer" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-border bg-surface overflow-hidden">
          {/* File Explorer Tree */}
          <div className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-border flex flex-col max-h-[470px]">
            <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-border bg-surface-elevated/50">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted truncate">
                {projectName}
              </span>
              <span className="font-mono text-[10px] text-ink-muted">{files.length} files</span>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
              {files.map((file) => {
                const selected = selectedFile?.path === file.path;
                return (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => setSelectedFilePath(file.path)}
                    className={cn(
                      "w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors",
                      selected
                        ? "bg-accent-violet/15 text-ink-primary font-medium"
                        : "text-ink-secondary hover:bg-surface-elevated"
                    )}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <FileCode2 className={cn("h-3.5 w-3.5 shrink-0", selected ? "text-accent-violet" : "text-ink-muted")} />
                      <span className="font-mono truncate">{file.path}</span>
                    </span>
                    <span className="font-mono text-[10px] text-ink-muted shrink-0">
                      {formatBytes(file.size)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Monaco Code Inspector */}
          <div className="lg:col-span-9 flex flex-col">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-border bg-surface-elevated/40 text-xs">
              <div className="flex items-center gap-2 font-mono text-ink-primary min-w-0">
                <FileCode2 className="h-3.5 w-3.5 text-accent-cyan shrink-0" />
                <span className="truncate">{selectedFile?.path || "No file selected"}</span>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-mono text-ink-muted shrink-0">
                <span>{selectedFile?.module || "Core"}</span>
                <span>{selectedFile?.language || "text"}</span>
              </div>
            </div>
            {selectedFile ? (
              <CodeEditorPane
                value={selectedFile.content}
                language={selectedFile.language}
                height="430px"
                onChange={(val) => updateFileContent(selectedFile.path, val)}
              />
            ) : (
              <div className="h-[430px] flex items-center justify-center text-sm text-ink-muted">
                Upload files or load the Demo Project to inspect code.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: Paste Code */}
      {activeTab === "paste" && (
        <div className="rounded-2xl border border-border bg-surface p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-ink-primary">Paste Source Code Directly</h3>
              <p className="text-xs text-ink-secondary mt-0.5">
                Analyze any TypeScript, JavaScript, Python, or config snippet without uploading files.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={pasteFileName}
                onChange={(e) => setPasteFileName(e.target.value)}
                placeholder="src/checkout.ts"
                className="rounded-lg border border-border bg-canvas px-3 py-1.5 font-mono text-xs text-ink-primary focus:border-accent-violet focus:outline-none"
              />
              <button
                type="button"
                onClick={handleLoadPastedCode}
                className="rounded-lg bg-accent-violet hover:bg-accent-violet/90 text-white px-4 py-1.5 text-xs font-semibold transition-colors"
              >
                Import Snippet
              </button>
            </div>
          </div>
          <div className="rounded-xl border border-border overflow-hidden">
            <CodeEditorPane
              value={pasteCode}
              language={getLanguageFromPath(pasteFileName)}
              height="340px"
              onChange={setPasteCode}
            />
          </div>
        </div>
      )}

      {/* TAB: Upload Individual Files or ZIP */}
      {(activeTab === "upload" || activeTab === "zip") && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            void handleFilesUpload(e.dataTransfer.files, activeTab === "zip" ? "zip" : "files");
          }}
          className={cn(
            "rounded-2xl border-2 border-dashed p-12 text-center transition-colors bg-surface",
            isDragging ? "border-accent-violet bg-accent-violet/8" : "border-border-strong"
          )}
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-surface-elevated text-accent-cyan mb-4">
            {uploading ? (
              <Loader2 className="h-6 w-6 animate-spin text-accent-violet" />
            ) : activeTab === "zip" ? (
              <FolderArchive className="h-6 w-6" />
            ) : (
              <Upload className="h-6 w-6" />
            )}
          </div>
          <h3 className="text-base font-semibold text-ink-primary">
            {activeTab === "zip"
              ? "Drag & drop a project .ZIP archive"
              : "Drag & drop individual source files"}
          </h3>
          <p className="mt-1.5 text-xs text-ink-secondary max-w-md mx-auto leading-relaxed">
            {activeTab === "zip"
              ? "Validated on the server with zip-slip path sanitization, binary filtering, and a 5 MB uncompressed safety limit. Uploaded code is never executed."
              : "Supports .ts, .tsx, .js, .jsx, .py, .json, .yaml, .go, .java, and .env files. Analyzed privately in your local workspace."}
          </p>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".ts,.tsx,.js,.jsx,.mjs,.py,.json,.yaml,.yml,.md,.env,.go,.java"
            className="hidden"
            onChange={(e) => void handleFilesUpload(e.target.files, "files")}
          />
          <input
            ref={zipInputRef}
            type="file"
            accept=".zip,application/zip"
            className="hidden"
            onChange={(e) => void handleFilesUpload(e.target.files, "zip")}
          />

          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              disabled={uploading}
              onClick={() =>
                activeTab === "zip"
                  ? zipInputRef.current?.click()
                  : fileInputRef.current?.click()
              }
              className="inline-flex items-center gap-2 rounded-lg bg-accent-violet hover:bg-accent-violet/90 text-white px-4 py-2 text-xs font-semibold transition-colors"
            >
              {activeTab === "zip" ? "Choose ZIP Archive" : "Select Source Files"}
            </button>
          </div>
        </div>
      )}

      {/* TAB: Optional GitHub Connect */}
      {activeTab === "github" && (
        <div className="rounded-2xl border border-border bg-surface p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface-elevated text-ink-primary shrink-0">
              <Github className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-ink-primary">
                  Optional GitHub Repository Import
                </h3>
                <span className="rounded px-2 py-0.5 text-[10px] font-mono bg-surface-elevated text-ink-muted border border-border">
                  NEVER MANDATORY
                </span>
              </div>
              <p className="mt-1 text-xs text-ink-secondary max-w-2xl leading-relaxed">
                You can run every API Guardian feature using Paste Code, File Upload, ZIP Import, or Demo Mode without connecting GitHub. To enable repository cloning or pull requests, set{" "}
                <code className="font-mono text-accent-cyan">GITHUB_TOKEN</code> in your server environment.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 max-w-xl">
            <input
              type="text"
              value={githubRepoUrl}
              onChange={(e) => setGithubRepoUrl(e.target.value)}
              placeholder="owner/repository (e.g. acme/nexcart-web)"
              className="flex-1 rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-xs text-ink-primary focus:border-accent-violet focus:outline-none"
            />
            <button
              type="button"
              disabled
              className="rounded-lg border border-border bg-surface-elevated px-4 py-2 text-xs font-medium text-ink-muted cursor-not-allowed"
            >
              OAuth / Token Required
            </button>
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-accent-cyan/30 bg-accent-cyan/8 p-3 text-xs text-ink-secondary">
            <Info className="h-4 w-4 text-accent-cyan shrink-0 mt-0.5" />
            <span>
              Want to test the entire 7-step workflow right now? Use the preloaded Demo E-Commerce project or drop a local ZIP archive — no GitHub credentials needed.
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import {
  Settings,
  ShieldCheck,
  Cpu,
  Github,
  Sun,
  Moon,
  Sparkles,
  Lock,
} from "lucide-react";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import { cn } from "@/lib/utils";

export default function SettingsPage() {
  const theme = useWorkspaceStore((s) => s.theme);
  const setTheme = useWorkspaceStore((s) => s.setTheme);
  const authMode = useWorkspaceStore((s) => s.authMode);
  const userEmail = useWorkspaceStore((s) => s.userEmail);
  const privacyAllowExternalAI = useWorkspaceStore((s) => s.privacyAllowExternalAI);
  const setPrivacyAllowExternalAI = useWorkspaceStore((s) => s.setPrivacyAllowExternalAI);
  const loadDemoWorkspace = useWorkspaceStore((s) => s.loadDemoWorkspace);

  const [githubConfigured, setGithubConfigured] = useState(false);

  useEffect(() => {
    fetch("/api/github/status")
      .then((r) => r.json())
      .then((d) => setGithubConfigured(Boolean(d.configured)))
      .catch(() => setGithubConfigured(false));
  }, []);

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-ink-muted">
          <Settings className="h-3.5 w-3.5 text-accent-violet" />
          <span>Workspace Configuration</span>
        </div>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink-primary">
          Settings, Privacy &amp; Integrations
        </h1>
      </div>

      {/* Appearance */}
      <div className="rounded-2xl border border-border bg-surface p-5 space-y-4">
        <h2 className="text-sm font-semibold text-ink-primary">Appearance</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(["dark", "light"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setTheme(mode)}
              className={cn(
                "flex items-center justify-between rounded-xl border p-4 text-left transition-colors",
                theme === mode
                  ? "border-accent-violet bg-accent-violet/10"
                  : "border-border bg-surface-elevated/40 hover:border-border-strong"
              )}
            >
              <div className="flex items-center gap-3">
                {mode === "dark" ? (
                  <Moon className="h-4 w-4 text-accent-cyan" />
                ) : (
                  <Sun className="h-4 w-4 text-accent-violet" />
                )}
                <div>
                  <div className="text-xs font-semibold capitalize text-ink-primary">
                    {mode} Mode
                  </div>
                  <div className="text-[11px] text-ink-muted">
                    {mode === "dark"
                      ? "Deep graphite #0B0D12 · Default developer theme"
                      : "Warm off-white #F7F8FC · High-contrast daylight"}
                  </div>
                </div>
              </div>
              {theme === mode && (
                <span className="font-mono text-[10px] text-accent-violet">ACTIVE</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* AI Migration Engine & Privacy */}
      <div className="rounded-2xl border border-border bg-surface p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Cpu className="h-4 w-4 text-accent-cyan" />
          <h2 className="text-sm font-semibold text-ink-primary">
            Migration Engine &amp; Code Privacy
          </h2>
        </div>

        <div className="rounded-xl border border-border bg-surface-elevated/45 p-4 text-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-ink-primary">
              Active Engine: Deterministic Rule Engine (Local)
            </span>
            <span className="rounded bg-[#10B981]/15 text-[#10B981] px-2 py-0.5 font-mono text-[10px]">
              OFFLINE READY
            </span>
          </div>
          <p className="text-ink-secondary leading-relaxed">
            Secrets are never stored in browser storage or hardcoded in client bundles. To connect an external LLM provider, configure{" "}
            <code className="font-mono text-accent-cyan">API_GUARDIAN_AI_API_KEY</code> and{" "}
            <code className="font-mono text-accent-cyan">API_GUARDIAN_AI_ENDPOINT</code> strictly on the Node.js backend.
          </p>
        </div>

        <label className="flex items-start justify-between gap-4 rounded-xl border border-border p-4 cursor-pointer">
          <div className="flex items-start gap-3">
            <Lock className="h-4 w-4 text-accent-violet shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-semibold text-ink-primary">
                Allow sending uploaded snippets to server-configured AI provider
              </div>
              <div className="text-[11px] text-ink-muted mt-0.5">
                Disabled by default. Uploaded source code remains strictly local unless you explicitly opt in and configure a backend AI endpoint.
              </div>
            </div>
          </div>
          <input
            type="checkbox"
            checked={privacyAllowExternalAI}
            onChange={(e) => setPrivacyAllowExternalAI(e.target.checked)}
            className="mt-1 h-4 w-4 accent-accent-violet"
          />
        </label>
      </div>

      {/* Optional GitHub & Session Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-border bg-surface p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Github className="h-4 w-4 text-ink-primary" />
              <h2 className="text-sm font-semibold">GitHub Integration</h2>
            </div>
            <span
              className={cn(
                "rounded px-2 py-0.5 font-mono text-[10px]",
                githubConfigured
                  ? "bg-[#10B981]/15 text-[#10B981]"
                  : "bg-[#F59E0B]/15 text-[#F59E0B]"
              )}
            >
              {githubConfigured ? "CONFIGURED" : "OPTIONAL · UNSET"}
            </span>
          </div>
          <p className="text-xs text-ink-secondary leading-relaxed">
            GitHub is completely optional. Configure <code className="font-mono">GITHUB_TOKEN</code> on the server if you want to enable approval-gated pull requests.
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#10B981]" />
              <h2 className="text-sm font-semibold">Session Context</h2>
            </div>
            <span className="font-mono text-[10px] uppercase text-accent-cyan">
              {authMode}
            </span>
          </div>
          <p className="text-xs text-ink-secondary">
            Signed in locally as <span className="font-mono text-ink-primary">{userEmail}</span>.
          </p>
          <button
            type="button"
            onClick={loadDemoWorkspace}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface-elevated hover:border-accent-cyan px-3 py-1.5 text-xs font-medium text-ink-primary"
          >
            <Sparkles className="h-3.5 w-3.5 text-accent-cyan" /> Reset Demo Workspace
          </button>
        </div>
      </div>
    </div>
  );
}

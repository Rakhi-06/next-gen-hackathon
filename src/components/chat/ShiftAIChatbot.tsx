"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Terminal,
  X,
  Send,
  Maximize2,
  Minimize2,
  Trash2,
  Sparkles,
  ShieldCheck,
  Loader2,
  Database,
  AlertTriangle,
  WifiOff,
} from "lucide-react";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import { MarkdownRenderer } from "@/components/chat/MarkdownRenderer";
import { cn } from "@/lib/utils";
import type { ShiftAIPageContext, ShiftAIProjectContext } from "@/lib/shift-ai-guard";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  mode?: "welcome" | "live-ai" | "scope-guard" | "offline-inspector" | "error" | "greeting";
  timestamp: string;
}

const WELCOME_MESSAGE = `Hey! I'm Shift AI 👋

Your coding and API migration assistant.

I can help you understand code, fix errors,
manage GitHub, and navigate API Shift.

What are you working on?`;

const QUICK_ACTIONS = [
  { label: "Explain API Migration", prompt: "Explain API Migration in simple terms." },
  { label: "Help Me Fix an Error", prompt: "Help me fix an API error in my code." },
  { label: "How to Push to GitHub", prompt: "How do I push my code to GitHub?" },
  { label: "Explain My Migration", prompt: "Explain my current project's migration risk and status." },
  { label: "How to Use API Shift", prompt: "How do I use API Shift on this page?" },
];

function getPageLabel(pathname: string): string {
  if (pathname === "/") return "Landing Page";
  if (pathname.startsWith("/login")) return "Login & Demo Entry";
  if (pathname === "/workspace") return "Workspace Overview";
  if (pathname.includes("migration-studio")) return "Migration Studio";
  if (pathname.includes("dependency-xray")) return "Dependency X-Ray";
  if (pathname.includes("risk-radar")) return "Risk Radar";
  if (pathname.includes("cost-optimizer")) return "Cost Optimizer";
  if (pathname.includes("alternatives")) return "API Alternatives";
  if (pathname.includes("watchtower")) return "Deprecation Watchtower";
  if (pathname.includes("history")) return "Migration History";
  if (pathname.includes("settings")) return "Workspace Settings";
  return "API Shift Workspace";
}

function timeNow() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function ShiftAIChatbot() {
  const pathname = usePathname() || "/";

  const projectName = useWorkspaceStore((s) => s.projectName);
  const isDemoProject = useWorkspaceStore((s) => s.isDemoProject);
  const analysis = useWorkspaceStore((s) => s.analysis);
  const migration = useWorkspaceStore((s) => s.migration);
  const validation = useWorkspaceStore((s) => s.validation);
  const viewingStep = useWorkspaceStore((s) => s.viewingStep);
  const activeProcessingStep = useWorkspaceStore((s) => s.activeProcessingStep);
  const pipelineError = useWorkspaceStore((s) => s.pipelineError);

  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Privacy: default to true for public Demo projects; false for private uploaded projects until user consents
  const [shareProjectContext, setShareProjectContext] = useState(true);
  const [providerStatus, setProviderStatus] = useState<{
    configured: boolean;
    provider: string;
    model: string | null;
  } | null>(null);
  const [useOfflineInspector, setUseOfflineInspector] = useState(false);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content: WELCOME_MESSAGE,
      mode: "welcome",
      timestamp: "",
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Sync default privacy consent whenever switching between Demo vs Custom private project
  useEffect(() => {
    setShareProjectContext(isDemoProject);
  }, [isDemoProject]);

  // Check backend AI provider status when opened
  useEffect(() => {
    if (!isOpen) return;
    fetch("/api/chat/status")
      .then((r) => r.json())
      .then((d) => {
        setProviderStatus({
          configured: Boolean(d.configured),
          provider: d.provider || "Not Configured",
          model: d.model || null,
        });
        if (d.configured) {
          setUseOfflineInspector(false);
        }
      })
      .catch(() => {
        setProviderStatus({ configured: false, provider: "Not Configured", model: null });
      });
  }, [isOpen]);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading, isOpen]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 140);
    }
  }, [isOpen]);

  const pageContext = useMemo<ShiftAIPageContext>(
    () => ({
      pathname,
      pageLabel: getPageLabel(pathname),
      workflowStep: pathname.includes("migration-studio") ? viewingStep : undefined,
      activeProcessingStep: pathname.includes("migration-studio")
        ? activeProcessingStep
        : undefined,
    }),
    [pathname, viewingStep, activeProcessingStep]
  );

  const projectContext = useMemo<ShiftAIProjectContext>(
    () => ({
      projectName,
      isDemoProject,
      hasAnalysis: Boolean(analysis),
      detectedApisCount: analysis?.detectedApisCount,
      breakingCount: analysis?.breakingCount,
      providersDetected: analysis?.providersDetected,
      detectedApis: analysis?.usages.slice(0, 10).map((u) => ({
        apiName: u.apiName,
        version: u.version,
        endpoint: u.endpoint,
        filePath: u.filePath,
        status: u.status,
        issueSummary: u.issueSummary,
      })),
      impactSummary: analysis?.dependencyGraph.impactSummary.headline,
      affectedModules: analysis?.dependencyGraph.impactSummary.affectedModules,
      riskScore: analysis?.riskAssessment.overallScore,
      riskLevel: analysis?.riskAssessment.level,
      riskReasons: analysis?.riskAssessment.reasons,
      migrationSummary: migration
        ? {
            targetMigration: migration.targetMigration,
            filesModified: migration.filesModified,
            totalRulesApplied: migration.totalRulesApplied,
            changedFiles: migration.files
              .filter((f) => f.changed)
              .slice(0, 8)
              .map((f) => ({
                path: f.path,
                rules: f.explanations.slice(0, 4).map((e) => e.title),
              })),
          }
        : undefined,
      validationSummary: validation
        ? {
            passed: validation.passed,
            failed: validation.failed,
            warnings: validation.warnings,
            failedChecks: validation.checks
              .filter((c) => c.status === "failed")
              .map((c) => ({ name: c.name, details: c.details })),
            warningsList: validation.compatibilityWarnings,
          }
        : undefined,
      pipelineError,
    }),
    [projectName, isDemoProject, analysis, migration, validation, pipelineError]
  );

  const sendMessage = async (textOverride?: string) => {
    const rawText = (textOverride ?? input).trim();
    if (!rawText || isLoading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: rawText,
      timestamp: timeNow(),
    };

    const historyForApi = messages
      .filter((m) => m.id !== "welcome" && m.mode !== "error")
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    if (!textOverride) setInput("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: rawText,
          history: historyForApi,
          pageContext,
          projectContext: shareProjectContext ? projectContext : null,
          includeProjectContext: shareProjectContext,
          requestedMode: useOfflineInspector ? "offline-inspector" : "live-ai",
        }),
      });

      const contentType = res.headers.get("content-type") || "";

      // Handle streaming live AI response
      if (res.ok && contentType.includes("text/plain") && res.body) {
        const assistantId = `ai-${Date.now()}`;
        setMessages((prev) => [
          ...prev,
          {
            id: assistantId,
            role: "assistant",
            content: "",
            mode: "live-ai",
            timestamp: timeNow(),
          },
        ]);

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let accumulated = "";

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          accumulated += decoder.decode(value, { stream: true });
          const snapshot = accumulated;
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantId ? { ...m, content: snapshot } : m))
          );
        }
        return;
      }

      // Handle JSON response (scope-guard, greeting, offline-inspector, or error)
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: "assistant",
            content:
              data.error ||
              "Shift AI is currently unavailable.\nPlease contact the administrator.",
            mode: "error",
            timestamp: timeNow(),
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: "assistant",
          content: data.reply || "",
          mode: data.mode || "live-ai",
          timestamp: timeNow(),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content:
            "Shift AI is currently unavailable.\nPlease contact the administrator.",
          mode: "error",
          timestamp: timeNow(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetChat = () => {
    setMessages([
      {
        id: "welcome",
        role: "assistant",
        content: WELCOME_MESSAGE,
        mode: "welcome",
        timestamp: "",
      },
    ]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage();
    }
  };

  return (
    <>
      {/* Floating Developer Chatbot Launcher */}
      <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5">
        <AnimatePresence>
          {!isOpen && (
            <motion.button
              type="button"
              onClick={() => setIsOpen(true)}
              initial={{ opacity: 0, scale: 0.85, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.85, y: 12 }}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              aria-label="Open Shift AI developer assistant"
              className="group relative flex items-center gap-2.5 rounded-2xl border border-accent-violet/50 bg-surface/95 backdrop-blur-md pl-3 pr-4 py-2.5 shadow-2xl hover:border-accent-cyan transition-colors"
            >
              <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-accent-violet to-accent-cyan text-white shadow-sm">
                <Terminal className="h-4 w-4" />
                <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[#10B981] ring-2 ring-surface" />
              </span>
              <div className="text-left leading-tight">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-ink-primary">
                  <span>Shift AI</span>
                  <Sparkles className="h-3 w-3 text-accent-cyan" />
                </div>
                <div className="font-mono text-[10px] text-ink-muted">
                  Dev &amp; API Assistant
                </div>
              </div>
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* Chat Panel / Expandable Workspace */}
      <AnimatePresence>
        {isOpen && (
          <motion.section
            aria-label="Shift AI Developer Assistant"
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className={cn(
              "fixed bottom-5 right-5 z-50 flex flex-col rounded-2xl border border-border-strong bg-surface shadow-2xl overflow-hidden transition-[width,height] duration-200",
              isExpanded
                ? "w-[min(94vw,760px)] h-[min(86vh,760px)]"
                : "w-[min(94vw,410px)] h-[min(80vh,590px)]"
            )}
          >
            {/* Accent Hairline */}
            <div className="h-[2px] w-full bg-gradient-to-r from-accent-violet via-accent-cyan to-accent-violet" />

            {/* Header */}
            <div className="flex items-center justify-between gap-2 border-b border-border bg-surface-elevated/70 px-4 py-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-accent-violet to-accent-cyan text-white">
                  <Terminal className="h-4 w-4" />
                </span>
                <div className="min-w-0 leading-tight">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-semibold text-ink-primary">Shift AI</h2>
                    <span
                      className={cn(
                        "rounded px-1.5 py-0.5 font-mono text-[9.5px] uppercase border",
                        providerStatus?.configured
                          ? "border-[#10B981]/35 bg-[#10B981]/12 text-[#10B981]"
                          : useOfflineInspector
                          ? "border-accent-cyan/40 bg-accent-cyan/12 text-accent-cyan"
                          : "border-[#F59E0B]/40 bg-[#F59E0B]/12 text-[#F59E0B]"
                      )}
                    >
                      {providerStatus?.configured
                        ? `Live · ${providerStatus.provider}`
                        : useOfflineInspector
                        ? "Offline Inspector"
                        : "AI Unconfigured"}
                    </span>
                  </div>
                  <div className="mt-0.5 font-mono text-[10px] text-ink-muted truncate">
                    {pageContext.pageLabel}
                    {pageContext.workflowStep ? ` · Step 0${pageContext.workflowStep}` : ""}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsExpanded((v) => !v)}
                  title={isExpanded ? "Compact chat" : "Expand chat workspace"}
                  className="p-1.5 rounded-lg text-ink-muted hover:text-ink-primary hover:bg-surface transition-colors"
                >
                  {isExpanded ? (
                    <Minimize2 className="h-4 w-4" />
                  ) : (
                    <Maximize2 className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleResetChat}
                  title="Clear conversation"
                  className="p-1.5 rounded-lg text-ink-muted hover:text-ink-primary hover:bg-surface transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close Shift AI"
                  className="p-1.5 rounded-lg text-ink-muted hover:text-ink-primary hover:bg-surface transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Project Context & Privacy Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-canvas/70 px-3.5 py-2 text-[11px]">
              <button
                type="button"
                onClick={() => setShareProjectContext((v) => !v)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono transition-colors",
                  shareProjectContext
                    ? "border-accent-violet/45 bg-accent-violet/12 text-ink-primary"
                    : "border-border bg-surface text-ink-muted"
                )}
                title="Toggle whether current project analysis metadata is shared with Shift AI"
              >
                <Database className="h-3 w-3 text-accent-violet" />
                <span>
                  Context: {shareProjectContext ? projectName : "Off (Private)"}
                </span>
              </button>

              <span className="inline-flex items-center gap-1 font-mono text-[10px] text-ink-muted">
                <ShieldCheck className="h-3 w-3 text-[#10B981]" />
                Dev-only · Secrets redacted
              </span>
            </div>

            {/* Unconfigured AI Notice Banner (Honest, never pretends offline mode is Live AI) */}
            {providerStatus && !providerStatus.configured && (
              <div className="border-b border-[#F59E0B]/30 bg-[#F59E0B]/8 px-3.5 py-2 text-[11px] flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-ink-secondary">
                  <WifiOff className="h-3.5 w-3.5 text-[#F59E0B] shrink-0" />
                  <span>
                    {useOfflineInspector
                      ? "Offline Local Inspector active (deterministic · not Live AI)."
                      : "No AI API key configured on server."}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setUseOfflineInspector((v) => !v)}
                  className="font-mono text-[10px] font-semibold text-accent-violet hover:underline"
                >
                  {useOfflineInspector
                    ? "Back to Live AI Mode"
                    : "Use Offline Project Inspector (Not AI)"}
                </button>
              </div>
            )}

            {/* Scrollable Message History */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 bg-canvas/40"
            >
              {messages.map((msg) => {
                const isUser = msg.role === "user";
                return (
                  <div
                    key={msg.id}
                    className={cn("flex flex-col", isUser ? "items-end" : "items-start")}
                  >
                    <div
                      className={cn(
                        "max-w-[90%] rounded-2xl px-3.5 py-2.5 border",
                        isUser
                          ? "bg-accent-violet text-white border-accent-violet rounded-br-sm"
                          : msg.mode === "error"
                          ? "bg-[#FB7185]/10 border-[#FB7185]/40 text-ink-primary rounded-bl-sm"
                          : msg.mode === "scope-guard"
                          ? "bg-[#F59E0B]/10 border-[#F59E0B]/35 text-ink-primary rounded-bl-sm"
                          : "bg-surface border-border text-ink-secondary rounded-bl-sm"
                      )}
                    >
                      {!isUser && msg.mode === "offline-inspector" && (
                        <div className="mb-1.5 inline-flex items-center gap-1 rounded bg-accent-cyan/12 px-1.5 py-0.5 font-mono text-[9.5px] uppercase text-accent-cyan">
                          Local Deterministic Inspector · Not Live AI
                        </div>
                      )}
                      {!isUser && msg.mode === "error" && (
                        <div className="mb-1.5 inline-flex items-center gap-1 font-mono text-[10px] uppercase text-[#FB7185]">
                          <AlertTriangle className="h-3 w-3" /> Service Notice
                        </div>
                      )}

                      {isUser ? (
                        <p className="text-[12.5px] leading-relaxed whitespace-pre-wrap">
                          {msg.content}
                        </p>
                      ) : (
                        <MarkdownRenderer content={msg.content} />
                      )}
                    </div>

                    {/* Quick Action Buttons right under the Welcome Message */}
                    {msg.id === "welcome" && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5 max-w-[95%]">
                        {QUICK_ACTIONS.map((qa) => (
                          <button
                            key={qa.label}
                            type="button"
                            disabled={isLoading}
                            onClick={() => void sendMessage(qa.prompt)}
                            className="rounded-lg border border-border-strong bg-surface hover:border-accent-violet hover:bg-accent-violet/10 px-2.5 py-1.5 text-[11px] font-medium text-ink-primary transition-colors"
                          >
                            {qa.label}
                          </button>
                        ))}
                      </div>
                    )}

                    {msg.timestamp && (
                      <span className="mt-1 px-1 font-mono text-[9.5px] text-ink-muted">
                        {isUser ? "You" : "Shift AI"} · {msg.timestamp}
                      </span>
                    )}
                  </div>
                );
              })}

              {isLoading && (
                <div className="flex items-start">
                  <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border border-border bg-surface px-3.5 py-2.5 text-xs text-ink-muted">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-accent-violet" />
                    <span className="font-mono text-[11px]">Shift AI is thinking...</span>
                  </div>
                </div>
              )}
            </div>

            {/* Composer Input */}
            <div className="border-t border-border bg-surface p-3">
              <div className="flex items-end gap-2 rounded-xl border border-border-strong bg-canvas px-3 py-2 focus-within:border-accent-violet transition-colors">
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask about coding, APIs, errors, GitHub, or your migration..."
                  className="flex-1 max-h-28 resize-none bg-transparent text-xs text-ink-primary placeholder:text-ink-muted focus:outline-none py-1 leading-relaxed"
                />
                <button
                  type="button"
                  disabled={!input.trim() || isLoading}
                  onClick={() => void sendMessage()}
                  aria-label="Send message"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-violet hover:bg-accent-violet/90 disabled:opacity-40 text-white transition-colors"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-1.5 flex items-center justify-between px-1 font-mono text-[10px] text-ink-muted">
                <span>Enter to send · Shift+Enter for new line</span>
                <span>Never auto-modifies repos</span>
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}

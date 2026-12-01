"use client";

import { create } from "zustand";
import type {
  ThemeMode,
  AuthMode,
  ProjectFile,
  WorkflowStepId,
  StepStatus,
  AnalysisResult,
  MigrationSummary,
  ValidationReport,
  PipelineJobState,
  DeprecationEntry,
  MigrationHistoryItem,
} from "@/types";
import {
  DEMO_PROJECT_FILES,
  DEMO_PROJECT_NAME,
  DEMO_SCENARIOS,
  SAMPLE_DEPRECATIONS,
  SAMPLE_MIGRATION_HISTORY,
  type DemoScenario,
} from "@/lib/demo-data";
import { analyzeProjectFiles } from "@/lib/analyzer";

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  severity: "info" | "warning" | "critical" | "success";
  timestamp: string;
  read: boolean;
}

interface WorkspaceState {
  theme: ThemeMode;
  authMode: AuthMode;
  userEmail: string;
  userName: string;
  sidebarCollapsed: boolean;
  commandPaletteOpen: boolean;

  // Project state
  projectName: string;
  isDemoProject: boolean;
  demoScenarioId: string | null;
  files: ProjectFile[];
  selectedFilePath: string | null;

  // Independent workflow navigation vs active backend job execution
  activeJobId: string | null;
  jobState: PipelineJobState | null;
  activeProcessingStep: WorkflowStepId | null;
  viewingStep: WorkflowStepId;
  stepStatuses: Record<WorkflowStepId, StepStatus>;

  // Pipeline results
  analysis: AnalysisResult | null;
  migration: MigrationSummary | null;
  validation: ValidationReport | null;
  pipelineError: string | null;

  // Watchtower, notifications, history & preferences
  deprecations: DeprecationEntry[];
  history: MigrationHistoryItem[];
  notifications: NotificationItem[];
  notificationPrefs: {
    breakingChanges: boolean;
    sunset30Days: boolean;
    weeklyDigest: boolean;
    costAnomalies: boolean;
  };
  privacyAllowExternalAI: boolean;

  // Actions
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setSession: (mode: AuthMode, email?: string, name?: string) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setCommandPaletteOpen: (open: boolean) => void;

  loadDemoWorkspace: () => void;
  loadNextDemoWorkspace: () => DemoScenario;
  loadDemoScenarioById: (scenarioId: string) => void;
  setUploadedProject: (projectName: string, files: ProjectFile[]) => void;
  setSelectedFilePath: (path: string | null) => void;
  updateFileContent: (path: string, content: string) => void;

  setViewingStep: (step: WorkflowStepId) => void;
  jumpToProcessingStep: () => void;
  startPipeline: (mode: "analyze" | "migrate" | "full") => Promise<void>;
  setFileReviewDecision: (path: string, decision: "accepted" | "rejected") => Promise<void>;
  markExportCompleted: () => void;

  toggleWatchApi: (id: string) => void;
  addWatchApi: (entry: Omit<DeprecationEntry, "id">) => void;
  updateNotificationPref: (key: keyof WorkspaceState["notificationPrefs"], val: boolean) => void;
  markAllNotificationsRead: () => void;
  setPrivacyAllowExternalAI: (allow: boolean) => void;
}

let activePollTimer: ReturnType<typeof setInterval> | null = null;

function stopPolling() {
  if (activePollTimer) {
    clearInterval(activePollTimer);
    activePollTimer = null;
  }
}

const INITIAL_DEMO_ANALYSIS = analyzeProjectFiles(
  DEMO_PROJECT_FILES,
  DEMO_PROJECT_NAME,
  true
);

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "notif-1",
    title: "PayFlow Payment API v1 Deprecated (Sample)",
    body: "5 modules in nexcart-commerce-web rely on removed /v1/charges endpoints.",
    severity: "critical",
    timestamp: "Just now",
    read: false,
  },
  {
    id: "notif-2",
    title: "ShipGrid v2.1 Field Deprecation Notice (Sample)",
    body: "dest_zip field scheduled for replacement in ShipGrid v3.0.",
    severity: "warning",
    timestamp: "2h ago",
    read: false,
  },
  {
    id: "notif-3",
    title: "Demo Workspace Initialized",
    body: "Deterministic Payment API v1 → v2 migration rules ready in Migration Studio.",
    severity: "info",
    timestamp: "Session start",
    read: true,
  },
];

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  theme: "dark",
  authMode: "demo",
  userEmail: "demo@apiguardian.dev",
  userName: "Demo Engineer",
  sidebarCollapsed: false,
  commandPaletteOpen: false,

  projectName: DEMO_PROJECT_NAME,
  isDemoProject: true,
  demoScenarioId: DEMO_SCENARIOS[0].id,
  files: DEMO_PROJECT_FILES,
  selectedFilePath: DEMO_PROJECT_FILES[1].path,

  activeJobId: null,
  jobState: null,
  activeProcessingStep: null,
  viewingStep: 1,
  stepStatuses: {
    1: "completed",
    2: "completed",
    3: "completed",
    4: "pending",
    5: "pending",
    6: "pending",
    7: "pending",
  },

  analysis: INITIAL_DEMO_ANALYSIS,
  migration: null,
  validation: null,
  pipelineError: null,

  deprecations: SAMPLE_DEPRECATIONS,
  history: SAMPLE_MIGRATION_HISTORY,
  notifications: INITIAL_NOTIFICATIONS,
  notificationPrefs: {
    breakingChanges: true,
    sunset30Days: true,
    weeklyDigest: false,
    costAnomalies: true,
  },
  privacyAllowExternalAI: false,

  setTheme: (theme) => {
    set({ theme });
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("dark", theme === "dark");
      try {
        localStorage.setItem("api-guardian-theme", theme);
      } catch {
        // ignore storage errors
      }
    }
  },

  toggleTheme: () => {
    const next = get().theme === "dark" ? "light" : "dark";
    get().setTheme(next);
  },

  setSession: (mode, email, name) => {
    set({
      authMode: mode,
      userEmail: email || (mode === "demo" ? "demo@apiguardian.dev" : "developer@local"),
      userName: name || (mode === "demo" ? "Demo Engineer" : "Local Developer"),
    });
  },

  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),

  loadDemoWorkspace: () => {
    get().loadDemoScenarioById(DEMO_SCENARIOS[0].id);
  },

  loadNextDemoWorkspace: () => {
    let nextIdx = 0;
    if (typeof window !== "undefined") {
      try {
        const stored = window.localStorage.getItem("api-guardian-demo-cursor");
        if (stored !== null) {
          const parsed = Number.parseInt(stored, 10);
          if (!Number.isNaN(parsed)) {
            nextIdx = (parsed + 1) % DEMO_SCENARIOS.length;
          }
        }
        window.localStorage.setItem("api-guardian-demo-cursor", String(nextIdx));
      } catch {
        const currentIdx = DEMO_SCENARIOS.findIndex((s) => s.id === get().demoScenarioId);
        nextIdx = (currentIdx + 1) % DEMO_SCENARIOS.length;
      }
    }
    const scenario = DEMO_SCENARIOS[nextIdx] || DEMO_SCENARIOS[0];
    get().loadDemoScenarioById(scenario.id);
    return scenario;
  },

  loadDemoScenarioById: (scenarioId) => {
    stopPolling();
    const scenario = DEMO_SCENARIOS.find((s) => s.id === scenarioId) || DEMO_SCENARIOS[0];
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("api-guardian-demo-cursor", String(scenario.index));
      } catch {
        // ignore storage error
      }
    }
    const analysis = analyzeProjectFiles(scenario.files, scenario.projectName, true);
    set((prev) => ({
      authMode: "demo",
      projectName: scenario.projectName,
      isDemoProject: true,
      demoScenarioId: scenario.id,
      files: scenario.files,
      selectedFilePath: scenario.files[1]?.path || scenario.files[0]?.path || null,
      activeJobId: null,
      jobState: null,
      activeProcessingStep: null,
      viewingStep: 1,
      stepStatuses: {
        1: "completed",
        2: "pending",
        3: "pending",
        4: "pending",
        5: "pending",
        6: "pending",
        7: "pending",
      },
      analysis,
      migration: null,
      validation: null,
      pipelineError: null,
      notifications: [
        {
          id: `notif-demo-${Date.now()}`,
          title: `Loaded Demo ${scenario.index + 1}/${DEMO_SCENARIOS.length}: ${scenario.badge}`,
          body: `${scenario.projectName} — ${scenario.description}`,
          severity:
            scenario.outcomeType === "validation-failure"
              ? "critical"
              : scenario.outcomeType === "all-healthy"
              ? "success"
              : "info",
          timestamp: "Just now",
          read: false,
        },
        ...prev.notifications.slice(0, 6),
      ],
    }));
  },

  setUploadedProject: (projectName, files) => {
    stopPolling();
    const analysis = analyzeProjectFiles(files, projectName, false);
    set({
      projectName,
      isDemoProject: false,
      demoScenarioId: null,
      files,
      selectedFilePath: files[0]?.path || null,
      activeJobId: null,
      jobState: null,
      activeProcessingStep: null,
      viewingStep: 1,
      stepStatuses: {
        1: "completed",
        2: "pending",
        3: "pending",
        4: "pending",
        5: "pending",
        6: "pending",
        7: "pending",
      },
      analysis,
      migration: null,
      validation: null,
      pipelineError: null,
      notifications: [
        {
          id: `notif-${Date.now()}`,
          title: `Loaded "${projectName}" (${files.length} files)`,
          body: `Detected ${analysis.detectedApisCount} API references locally. Ready for analysis in Migration Studio.`,
          severity: "success",
          timestamp: "Just now",
          read: false,
        },
        ...get().notifications,
      ],
    });
  },

  setSelectedFilePath: (path) => set({ selectedFilePath: path }),

  updateFileContent: (path, content) => {
    const files = get().files.map((f) =>
      f.path === path ? { ...f, content, size: content.length } : f
    );
    set({ files });
  },

  setViewingStep: (step) => {
    // CRITICAL: Never cancels, pauses, or restarts activeProcessingStep or polling!
    set({ viewingStep: step });
  },

  jumpToProcessingStep: () => {
    const active = get().activeProcessingStep;
    if (active) {
      set({ viewingStep: active });
    }
  },

  startPipeline: async (mode) => {
    const { files, projectName, isDemoProject, analysis } = get();
    if (!files.length) {
      set({ pipelineError: "Import or paste at least one source file before starting." });
      return;
    }

    stopPolling();
    set({ pipelineError: null });

    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectName,
          files,
          isDemoProject,
          mode,
          existingAnalysis: mode === "migrate" ? analysis : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.job) {
        throw new Error(data.error || "Unable to start backend migration job.");
      }

      const job: PipelineJobState = data.job;

      // Serverless mode: server already completed real analysis/migration/validation cleanly
      if (job.status === "completed") {
        const hasFailures = (job.validation?.failed ?? 0) > 0;
        const targetStep: WorkflowStepId =
          mode === "analyze" ? 3 : hasFailures ? 5 : 6;

        set((prev) => {
          const nextHistory = [...prev.history];
          if (job.migration) {
            const riskBefore = job.analysis?.riskAssessment.overallScore ?? 78;
            const riskAfter = hasFailures
              ? Math.round(riskBefore * 0.55)
              : Math.max(12, Math.round(riskBefore * 0.2));
            const historyEntry: MigrationHistoryItem = {
              id: `mig-${job.id}`,
              projectName: prev.projectName,
              migrationTitle: job.migration.targetMigration,
              timestamp: new Date().toLocaleString(),
              status: "In Review",
              riskBefore,
              riskAfter,
              filesModified: job.migration.filesModified,
              checksPassed: job.validation?.passed ?? 0,
              checksTotal: job.validation?.totalChecks ?? 0,
              isSampleRecord: false,
              engineUsed: job.migration.engineName,
            };
            nextHistory.unshift(historyEntry);
          }

          return {
            activeJobId: job.id,
            jobState: job,
            activeProcessingStep: null,
            viewingStep: targetStep,
            stepStatuses: job.stepStatuses,
            analysis: job.analysis ?? prev.analysis,
            migration: job.migration ?? prev.migration,
            validation: job.validation ?? prev.validation,
            pipelineError: job.error ?? null,
            history: nextHistory,
          };
        });
        return;
      }

      set({
        activeJobId: job.id,
        jobState: job,
        activeProcessingStep: job.activeStep,
        viewingStep: job.activeStep,
        stepStatuses: job.stepStatuses,
      });

      // Poll real backend job state every 450ms without interfering with viewingStep
      activePollTimer = setInterval(async () => {
        const currentJobId = get().activeJobId;
        if (!currentJobId) {
          stopPolling();
          return;
        }
        try {
          const pollRes = await fetch(`/api/jobs/${currentJobId}`, { cache: "no-store" });
          if (!pollRes.ok) return;
          const pollData = await pollRes.json();
          const updated: PipelineJobState = pollData.job;

          set((prev) => {
            // Only auto-advance viewingStep if user is still following the previous processing step
            const wasFollowing = prev.viewingStep === prev.activeProcessingStep;
            const nextViewingStep =
              wasFollowing && updated.status === "running"
                ? updated.activeStep
                : wasFollowing && updated.status === "completed"
                ? mode === "analyze"
                  ? 3
                  : (updated.validation?.failed ?? 0) > 0
                  ? 5
                  : 6
                : prev.viewingStep;

            return {
              jobState: updated,
              activeProcessingStep: updated.status === "running" ? updated.activeStep : null,
              viewingStep: nextViewingStep,
              stepStatuses: updated.stepStatuses,
              analysis: updated.analysis ?? prev.analysis,
              migration: updated.migration ?? prev.migration,
              validation: updated.validation ?? prev.validation,
              pipelineError: updated.error ?? null,
            };
          });

          if (updated.status === "completed" || updated.status === "failed") {
            stopPolling();

            if (updated.status === "completed" && updated.migration) {
              const riskBefore = updated.analysis?.riskAssessment.overallScore ?? 78;
              const failedChecks = updated.validation?.failed ?? 0;
              const riskAfter = failedChecks === 0 ? Math.max(12, Math.round(riskBefore * 0.2)) : Math.round(riskBefore * 0.55);

              const historyEntry: MigrationHistoryItem = {
                id: `mig-${updated.id}`,
                projectName: get().projectName,
                migrationTitle: updated.migration.targetMigration,
                timestamp: new Date().toLocaleString(),
                status: "In Review",
                riskBefore,
                riskAfter,
                filesModified: updated.migration.filesModified,
                checksPassed: updated.validation?.passed ?? 0,
                checksTotal: updated.validation?.totalChecks ?? 0,
                isSampleRecord: false,
                engineUsed: updated.migration.engineName,
              };

              set((prev) => ({
                history: [historyEntry, ...prev.history.filter((h) => h.id !== historyEntry.id)],
                notifications: [
                  {
                    id: `notif-${Date.now()}`,
                    title: "Migration Pipeline Completed",
                    body: `${updated.migration?.filesModified ?? 0} files transformed & validated. Ready for before/after code review.`,
                    severity: failedChecks > 0 ? "warning" : "success",
                    timestamp: "Just now",
                    read: false,
                  },
                  ...prev.notifications,
                ],
              }));
            }
          }
        } catch {
          // transient poll failure; retry next tick
        }
      }, 450);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to start pipeline.";
      set({ pipelineError: msg, activeProcessingStep: null });
    }
  },

  setFileReviewDecision: async (path, decision) => {
    const currentMigration = get().migration;
    if (!currentMigration) return;

    const updatedFiles = currentMigration.files.map((f) =>
      f.path === path ? { ...f, reviewDecision: decision } : f
    );
    const updatedMigration: MigrationSummary = {
      ...currentMigration,
      files: updatedFiles,
    };

    const allReviewed = updatedFiles
      .filter((f) => f.changed)
      .every((f) => f.reviewDecision === "accepted" || f.reviewDecision === "rejected");

    set((prev) => ({
      migration: updatedMigration,
      stepStatuses: {
        ...prev.stepStatuses,
        6: allReviewed ? "completed" : "pending",
      },
    }));

    // Re-run real deterministic validation against the updated accepted/rejected selection
    try {
      const res = await fetch("/api/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ migration: updatedMigration }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.validation) {
          set((prev) => ({
            validation: data.validation,
            stepStatuses: {
              ...prev.stepStatuses,
              5: data.validation.failed > 0 ? "failed" : "completed",
            },
          }));
        }
      }
    } catch {
      // ignore
    }
  },

  markExportCompleted: () => {
    set((prev) => {
      const updatedHistory = prev.history.map((item, idx) =>
        idx === 0 && !item.isSampleRecord ? { ...item, status: "Exported" as const } : item
      );
      return {
        stepStatuses: { ...prev.stepStatuses, 6: "completed", 7: "completed" },
        history: updatedHistory,
      };
    });
  },

  toggleWatchApi: (id) => {
    set((prev) => ({
      deprecations: prev.deprecations.map((d) =>
        d.id === id ? { ...d, watched: !d.watched } : d
      ),
    }));
  },

  addWatchApi: (entry) => {
    const newEntry: DeprecationEntry = {
      ...entry,
      id: `dep-custom-${Date.now()}`,
    };
    set((prev) => ({
      deprecations: [newEntry, ...prev.deprecations],
    }));
  },

  updateNotificationPref: (key, val) => {
    set((prev) => ({
      notificationPrefs: { ...prev.notificationPrefs, [key]: val },
    }));
  },

  markAllNotificationsRead: () => {
    set((prev) => ({
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  },

  setPrivacyAllowExternalAI: (allow) => set({ privacyAllowExternalAI: allow }),
}));

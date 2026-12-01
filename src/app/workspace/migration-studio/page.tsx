"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Wand2, Sparkles, AlertCircle, Shuffle, CheckCircle2, ShieldAlert } from "lucide-react";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import { DEMO_SCENARIOS } from "@/lib/demo-data";
import { cn } from "@/lib/utils";
import { WorkflowNavigator } from "@/components/studio/WorkflowNavigator";
import { StepImport } from "@/components/studio/StepImport";
import { StepAnalyze, StepRisk } from "@/components/studio/StepAnalyzeAndRisk";
import { StepMigrate, StepTest } from "@/components/studio/StepMigrateAndTest";
import { StepReview } from "@/components/studio/StepReview";
import { StepExport } from "@/components/studio/StepExport";

export default function MigrationStudioPage() {
  const projectName = useWorkspaceStore((s) => s.projectName);
  const isDemoProject = useWorkspaceStore((s) => s.isDemoProject);
  const demoScenarioId = useWorkspaceStore((s) => s.demoScenarioId);
  const viewingStep = useWorkspaceStore((s) => s.viewingStep);
  const activeProcessingStep = useWorkspaceStore((s) => s.activeProcessingStep);
  const stepStatuses = useWorkspaceStore((s) => s.stepStatuses);
  const jobState = useWorkspaceStore((s) => s.jobState);
  const pipelineError = useWorkspaceStore((s) => s.pipelineError);
  const setViewingStep = useWorkspaceStore((s) => s.setViewingStep);
  const loadNextDemoWorkspace = useWorkspaceStore((s) => s.loadNextDemoWorkspace);
  const loadDemoScenarioById = useWorkspaceStore((s) => s.loadDemoScenarioById);

  const activeScenario = isDemoProject
    ? DEMO_SCENARIOS.find((s) => s.id === demoScenarioId) || DEMO_SCENARIOS[0]
    : null;

  return (
    <div className="space-y-5">
      {/* Studio Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-ink-muted">
            <Wand2 className="h-3.5 w-3.5 text-accent-violet" />
            <span>Migration Studio</span>
            <span>/</span>
            <span className="text-ink-primary">{projectName}</span>
            {isDemoProject && (
              <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] bg-accent-cyan/15 text-accent-cyan">
                <Sparkles className="h-2.5 w-2.5" /> Demo Mode
              </span>
            )}
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink-primary">
            Interactive API Migration Pipeline
          </h1>
        </div>

        <div className="text-xs font-mono text-ink-muted flex items-center gap-3">
          <span>
            Viewing: <strong className="text-ink-primary">Step 0{viewingStep}</strong>
          </span>
          {activeProcessingStep !== null && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-cyan/40 bg-accent-cyan/10 px-2.5 py-0.5 text-accent-cyan">
              <span className="h-1.5 w-1.5 rounded-full bg-accent-cyan animate-pulse" />
              Processing: Step 0{activeProcessingStep} ({jobState?.progress ?? 0}%)
            </span>
          )}
        </div>
      </div>

      {/* Active Demo Scenario Switcher Banner */}
      {activeScenario && (
        <div
          className={cn(
            "rounded-2xl border px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3",
            activeScenario.outcomeType === "validation-failure"
              ? "border-[#FB7185]/40 bg-[#FB7185]/8"
              : activeScenario.outcomeType === "all-healthy"
              ? "border-[#10B981]/40 bg-[#10B981]/8"
              : "border-accent-violet/40 bg-accent-violet/8"
          )}
        >
          <div className="flex items-start gap-2.5 text-xs">
            {activeScenario.outcomeType === "validation-failure" ? (
              <ShieldAlert className="h-4 w-4 text-[#FB7185] shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2
                className={cn(
                  "h-4 w-4 shrink-0 mt-0.5",
                  activeScenario.outcomeType === "all-healthy"
                    ? "text-[#10B981]"
                    : "text-accent-violet"
                )}
              />
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[10px] uppercase tracking-wider font-semibold text-ink-primary">
                  DEMO {activeScenario.index + 1} / {DEMO_SCENARIOS.length} · {activeScenario.badge}
                </span>
                <span className="font-semibold text-ink-primary">{activeScenario.title}</span>
              </div>
              <p className="mt-0.5 text-ink-secondary">{activeScenario.description}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {DEMO_SCENARIOS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => loadDemoScenarioById(sc.id)}
                className={cn(
                  "rounded-lg border px-2.5 py-1 text-[11px] font-mono transition-colors",
                  sc.id === activeScenario.id
                    ? "border-accent-violet bg-surface text-ink-primary font-semibold"
                    : "border-border bg-surface/60 text-ink-muted hover:text-ink-primary"
                )}
              >
                #{sc.index + 1}{" "}
                {sc.outcomeType === "validation-failure"
                  ? "Fail Case"
                  : sc.outcomeType === "all-healthy"
                  ? "Healthy"
                  : "Migrate Pass"}
              </button>
            ))}
            <button
              type="button"
              onClick={() => loadNextDemoWorkspace()}
              className="inline-flex items-center gap-1 rounded-lg border border-border-strong bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-primary hover:border-accent-cyan transition-colors"
            >
              <Shuffle className="h-3 w-3 text-accent-cyan" /> Next Demo
            </button>
          </div>
        </div>
      )}

      {/* 7-Step Horizontal Interactive Workflow Navigator */}
      <WorkflowNavigator
        viewingStep={viewingStep}
        activeProcessingStep={activeProcessingStep}
        stepStatuses={stepStatuses}
        progress={jobState?.progress}
        onSelectStep={setViewingStep}
      />

      {pipelineError && (
        <div className="flex items-center gap-2 rounded-xl border border-[#FB7185]/40 bg-[#FB7185]/10 px-4 py-3 text-xs text-[#FB7185]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{pipelineError}</span>
        </div>
      )}

      {/* Active Viewed Step Panel */}
      <AnimatePresence mode="wait">
        <motion.div
          key={viewingStep}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.16 }}
        >
          {viewingStep === 1 && <StepImport />}
          {viewingStep === 2 && <StepAnalyze />}
          {viewingStep === 3 && <StepRisk />}
          {viewingStep === 4 && <StepMigrate />}
          {viewingStep === 5 && <StepTest />}
          {viewingStep === 6 && <StepReview />}
          {viewingStep === 7 && <StepExport />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

"use client";

import { motion } from "framer-motion";
import {
  Upload,
  ScanSearch,
  ShieldAlert,
  Wand2,
  FlaskConical,
  GitCompare,
  PackageCheck,
  Check,
  AlertCircle,
  Loader2,
  Eye,
} from "lucide-react";
import type { WorkflowStepId, StepStatus } from "@/types";
import { cn } from "@/lib/utils";

const STEPS: Array<{
  id: WorkflowStepId;
  num: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 1, num: "01", label: "Import", icon: Upload },
  { id: 2, num: "02", label: "Analyze", icon: ScanSearch },
  { id: 3, num: "03", label: "Risk Assessment", icon: ShieldAlert },
  { id: 4, num: "04", label: "Migrate", icon: Wand2 },
  { id: 5, num: "05", label: "Test", icon: FlaskConical },
  { id: 6, num: "06", label: "Review", icon: GitCompare },
  { id: 7, num: "07", label: "Export / GitHub", icon: PackageCheck },
];

interface WorkflowNavigatorProps {
  viewingStep: WorkflowStepId;
  activeProcessingStep: WorkflowStepId | null;
  stepStatuses: Record<WorkflowStepId, StepStatus>;
  progress?: number;
  onSelectStep: (step: WorkflowStepId) => void;
}

export function WorkflowNavigator({
  viewingStep,
  activeProcessingStep,
  stepStatuses,
  progress = 0,
  onSelectStep,
}: WorkflowNavigatorProps) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-3 sm:p-4 overflow-x-auto">
      <div className="min-w-[760px] flex items-center justify-between gap-1">
        {STEPS.map((step, idx) => {
          const Icon = step.icon;
          const status =
            activeProcessingStep === step.id ? "processing" : stepStatuses[step.id];
          const isViewing = viewingStep === step.id;
          const isProcessing = activeProcessingStep === step.id;
          const isCompleted = status === "completed";
          const isFailed = status === "failed";

          const connectorDone =
            idx < STEPS.length - 1 &&
            (isCompleted ||
              (activeProcessingStep !== null && step.id < activeProcessingStep));

          return (
            <div key={step.id} className="flex items-center flex-1 last:flex-none">
              <button
                type="button"
                onClick={() => onSelectStep(step.id)}
                className={cn(
                  "group relative flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-all focus:outline-none focus:ring-2 focus:ring-accent-violet/40",
                  isViewing
                    ? "border-accent-violet bg-accent-violet/10 shadow-sm"
                    : isProcessing
                    ? "border-accent-cyan/50 bg-accent-cyan/8"
                    : isCompleted
                    ? "border-[#10B981]/30 bg-surface-elevated/40 hover:border-[#10B981]/60"
                    : isFailed
                    ? "border-[#FB7185]/45 bg-[#FB7185]/8"
                    : "border-border bg-surface hover:border-border-strong"
                )}
              >
                {/* Node Status Badge */}
                <span
                  className={cn(
                    "relative flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-colors",
                    isProcessing
                      ? "border-accent-cyan/60 bg-accent-violet/20 text-accent-cyan"
                      : isCompleted
                      ? "border-[#10B981]/50 bg-[#10B981]/15 text-[#10B981]"
                      : isFailed
                      ? "border-[#FB7185]/60 bg-[#FB7185]/15 text-[#FB7185]"
                      : isViewing
                      ? "border-accent-violet/50 bg-accent-violet/15 text-accent-violet"
                      : "border-border bg-surface-elevated text-ink-muted"
                  )}
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span className="absolute inset-0 rounded-lg border border-accent-cyan/60 animate-pulse-ring" />
                    </>
                  ) : isCompleted ? (
                    <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                  ) : isFailed ? (
                    <AlertCircle className="h-3.5 w-3.5" />
                  ) : (
                    <Icon className="h-3.5 w-3.5" />
                  )}
                </span>

                {/* Step Meta */}
                <div className="leading-tight min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[10px] text-ink-muted">{step.num}</span>
                    {isProcessing && (
                      <span className="font-mono text-[9px] text-accent-cyan font-semibold">
                        {progress}%
                      </span>
                    )}
                    {isViewing && !isProcessing && (
                      <Eye className="h-2.5 w-2.5 text-accent-violet" />
                    )}
                  </div>
                  <div
                    className={cn(
                      "text-xs font-semibold whitespace-nowrap mt-0.5",
                      isViewing
                        ? "text-ink-primary"
                        : isCompleted || isProcessing
                        ? "text-ink-primary"
                        : "text-ink-muted group-hover:text-ink-secondary"
                    )}
                  >
                    {step.label}
                  </div>
                </div>
              </button>

              {/* Connecting Timeline Track */}
              {idx < STEPS.length - 1 && (
                <div className="relative flex-1 h-[2px] mx-1.5 bg-border rounded-full overflow-hidden min-w-[14px]">
                  {connectorDone && (
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.3 }}
                      style={{ transformOrigin: "left" }}
                      className="absolute inset-0 bg-gradient-to-r from-[#10B981] to-accent-cyan"
                    />
                  )}
                  {isProcessing && (
                    <div className="absolute inset-0 bg-gradient-to-r from-accent-violet via-accent-cyan to-transparent animate-beam-slide" />
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

"use client";

import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, ArrowUpRight } from "lucide-react";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";

const STEP_LABELS: Record<number, string> = {
  1: "Import",
  2: "Analyze",
  3: "Risk Assessment",
  4: "Migration",
  5: "Validation",
  6: "Review",
  7: "Export",
};

export function FloatingJobIndicator() {
  const pathname = usePathname();
  const router = useRouter();
  const jobState = useWorkspaceStore((s) => s.jobState);
  const activeProcessingStep = useWorkspaceStore((s) => s.activeProcessingStep);
  const viewingStep = useWorkspaceStore((s) => s.viewingStep);
  const jumpToProcessingStep = useWorkspaceStore((s) => s.jumpToProcessingStep);

  const isRunning = jobState?.status === "running" && activeProcessingStep !== null;
  // Show when running and user is either on another page or inspecting a different workflow step
  const shouldShow =
    isRunning &&
    (pathname !== "/workspace/migration-studio" || viewingStep !== activeProcessingStep);

  const handleJump = () => {
    jumpToProcessingStep();
    if (pathname !== "/workspace/migration-studio") {
      router.push("/workspace/migration-studio");
    }
  };

  return (
    <AnimatePresence>
      {shouldShow && jobState && activeProcessingStep && (
        <motion.button
          type="button"
          onClick={handleJump}
          initial={{ opacity: 0, y: 24, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.94 }}
          transition={{ duration: 0.2 }}
          className="fixed bottom-24 right-5 z-40 group flex items-center gap-3 rounded-xl border border-accent-violet/45 bg-surface/95 backdrop-blur-md px-4 py-2.5 shadow-2xl hover:border-accent-cyan transition-colors"
        >
          <span className="relative flex h-7 w-7 items-center justify-center rounded-lg bg-accent-violet/15 text-accent-violet">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-accent-cyan animate-ping" />
          </span>
          <div className="text-left">
            <div className="flex items-center gap-2 text-xs font-semibold text-ink-primary">
              <span>
                {STEP_LABELS[activeProcessingStep]} running — {jobState.progress}%
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 text-accent-cyan group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>
            <p className="text-[11px] font-mono text-ink-muted max-w-[230px] truncate">
              Click to return to Step 0{activeProcessingStep}
            </p>
          </div>
        </motion.button>
      )}
    </AnimatePresence>
  );
}

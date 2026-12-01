"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Search,
  LayoutDashboard,
  Wand2,
  Network,
  ShieldAlert,
  Coins,
  Compass,
  Radar,
  History,
  Settings,
  Sun,
  Moon,
  Play,
  FileCode2,
  ArrowRight,
  Command,
} from "lucide-react";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type { WorkflowStepId } from "@/types";

interface PaletteItem {
  id: string;
  label: string;
  category: string;
  shortcut?: string;
  icon: React.ReactNode;
  action: () => void;
}

export function CommandPalette() {
  const router = useRouter();
  const open = useWorkspaceStore((s) => s.commandPaletteOpen);
  const setOpen = useWorkspaceStore((s) => s.setCommandPaletteOpen);
  const theme = useWorkspaceStore((s) => s.theme);
  const toggleTheme = useWorkspaceStore((s) => s.toggleTheme);
  const loadDemoWorkspace = useWorkspaceStore((s) => s.loadDemoWorkspace);
  const setViewingStep = useWorkspaceStore((s) => s.setViewingStep);
  const files = useWorkspaceStore((s) => s.files);
  const setSelectedFilePath = useWorkspaceStore((s) => s.setSelectedFilePath);

  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!open);
      } else if (e.key === "Escape" && open) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, setOpen]);

  const items = useMemo<PaletteItem[]>(() => {
    const go = (path: string) => {
      router.push(path);
      setOpen(false);
    };
    const goStep = (step: WorkflowStepId) => {
      setViewingStep(step);
      router.push("/workspace/migration-studio");
      setOpen(false);
    };

    const base: PaletteItem[] = [
      { id: "nav-overview", label: "Overview Command Center", category: "Navigation", icon: <LayoutDashboard className="h-4 w-4" />, action: () => go("/workspace") },
      { id: "nav-studio", label: "Migration Studio", category: "Navigation", shortcut: "M", icon: <Wand2 className="h-4 w-4 text-accent-violet" />, action: () => go("/workspace/migration-studio") },
      { id: "nav-xray", label: "Dependency X-Ray", category: "Navigation", icon: <Network className="h-4 w-4 text-accent-cyan" />, action: () => go("/workspace/dependency-xray") },
      { id: "nav-risk", label: "API Risk Radar", category: "Navigation", icon: <ShieldAlert className="h-4 w-4 text-[#F59E0B]" />, action: () => go("/workspace/risk-radar") },
      { id: "nav-cost", label: "API Cost Optimizer", category: "Navigation", icon: <Coins className="h-4 w-4 text-[#10B981]" />, action: () => go("/workspace/cost-optimizer") },
      { id: "nav-alt", label: "Smart API Alternative Finder", category: "Navigation", icon: <Compass className="h-4 w-4 text-accent-cyan" />, action: () => go("/workspace/alternatives") },
      { id: "nav-watch", label: "Deprecation Watchtower", category: "Navigation", icon: <Radar className="h-4 w-4 text-[#FB7185]" />, action: () => go("/workspace/watchtower") },
      { id: "nav-history", label: "Migration History", category: "Navigation", icon: <History className="h-4 w-4" />, action: () => go("/workspace/history") },
      { id: "nav-settings", label: "Workspace Settings", category: "Navigation", icon: <Settings className="h-4 w-4" />, action: () => go("/workspace/settings") },

      { id: "act-demo", label: "Load Demo E-Commerce Project (Payment API v1)", category: "Actions", icon: <Play className="h-4 w-4 text-[#10B981]" />, action: () => { loadDemoWorkspace(); router.push("/workspace/migration-studio"); setOpen(false); } },
      { id: "act-theme", label: `Switch to ${theme === "dark" ? "Light" : "Dark"} Theme`, category: "Actions", icon: theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />, action: () => { toggleTheme(); setOpen(false); } },

      { id: "step-1", label: "Step 01 — Import Code & Files", category: "Migration Workflow", icon: <ArrowRight className="h-3.5 w-3.5" />, action: () => goStep(1) },
      { id: "step-2", label: "Step 02 — Analyze API Dependencies", category: "Migration Workflow", icon: <ArrowRight className="h-3.5 w-3.5" />, action: () => goStep(2) },
      { id: "step-3", label: "Step 03 — Risk Assessment", category: "Migration Workflow", icon: <ArrowRight className="h-3.5 w-3.5" />, action: () => goStep(3) },
      { id: "step-4", label: "Step 04 — Migrate with Engine", category: "Migration Workflow", icon: <ArrowRight className="h-3.5 w-3.5" />, action: () => goStep(4) },
      { id: "step-5", label: "Step 05 — Deterministic Validation", category: "Migration Workflow", icon: <ArrowRight className="h-3.5 w-3.5" />, action: () => goStep(5) },
      { id: "step-6", label: "Step 06 — Before & After Diff Review", category: "Migration Workflow", icon: <ArrowRight className="h-3.5 w-3.5" />, action: () => goStep(6) },
      { id: "step-7", label: "Step 07 — Export ZIP / Optional GitHub", category: "Migration Workflow", icon: <ArrowRight className="h-3.5 w-3.5" />, action: () => goStep(7) },
    ];

    const fileItems: PaletteItem[] = files.slice(0, 8).map((f) => ({
      id: `file-${f.path}`,
      label: f.path,
      category: "Project Files",
      icon: <FileCode2 className="h-4 w-4 text-ink-muted" />,
      action: () => {
        setSelectedFilePath(f.path);
        setViewingStep(1);
        router.push("/workspace/migration-studio");
        setOpen(false);
      },
    }));

    return [...base, ...fileItems];
  }, [router, setOpen, theme, toggleTheme, loadDemoWorkspace, setViewingStep, files, setSelectedFilePath]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, open]);

  const handleListKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => Math.min(prev + 1, Math.max(0, filtered.length - 1)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => Math.max(0, prev - 1));
    } else if (e.key === "Enter" && filtered[selectedIndex]) {
      e.preventDefault();
      filtered[selectedIndex].action();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ duration: 0.15 }}
            onKeyDown={handleListKeyDown}
            className="relative z-10 w-full max-w-xl rounded-xl border border-border-strong bg-surface shadow-2xl overflow-hidden"
          >
            <div className="flex items-center gap-3 border-b border-border px-4 py-3">
              <Search className="h-4 w-4 text-ink-muted shrink-0" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to workspace, workflow step, file, or action..."
                className="w-full bg-transparent text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none"
              />
              <kbd className="hidden sm:inline-flex items-center gap-1 rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">
                ESC
              </kbd>
            </div>

            <div className="max-h-[380px] overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <div className="py-10 text-center text-sm text-ink-muted">
                  No matching commands or files for &ldquo;{query}&rdquo;.
                </div>
              ) : (
                filtered.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={item.action}
                    className={`w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                      idx === selectedIndex
                        ? "bg-accent-violet/15 text-ink-primary"
                        : "text-ink-secondary hover:bg-surface-elevated"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="shrink-0">{item.icon}</span>
                      <span className="truncate font-medium">{item.label}</span>
                    </div>
                    <span className="shrink-0 text-[11px] font-mono text-ink-muted">
                      {item.category}
                    </span>
                  </button>
                ))
              )}
            </div>

            <div className="flex items-center justify-between border-t border-border bg-surface-elevated/60 px-4 py-2 text-[11px] text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <Command className="h-3 w-3" /> API Guardian Command Palette
              </span>
              <span className="font-mono">↑↓ navigate · ↵ select</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

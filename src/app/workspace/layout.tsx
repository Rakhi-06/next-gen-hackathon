"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Wand2,
  Network,
  ShieldAlert,
  Coins,
  Compass,
  Radar,
  History,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Bell,
  ChevronDown,
  Menu,
  X,
  FolderGit2,
  Sparkles,
  CheckCheck,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { CommandPalette } from "@/components/CommandPalette";
import { FloatingJobIndicator } from "@/components/FloatingJobIndicator";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import { DEMO_SCENARIOS } from "@/lib/demo-data";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/workspace", label: "Overview", icon: LayoutDashboard },
  { href: "/workspace/migration-studio", label: "Migration Studio", icon: Wand2, badge: "Core" },
  { href: "/workspace/dependency-xray", label: "Dependency X-Ray", icon: Network },
  { href: "/workspace/risk-radar", label: "Risk Radar", icon: ShieldAlert },
  { href: "/workspace/cost-optimizer", label: "Cost Optimizer", icon: Coins },
  { href: "/workspace/alternatives", label: "API Alternatives", icon: Compass },
  { href: "/workspace/watchtower", label: "Deprecation Watchtower", icon: Radar },
  { href: "/workspace/history", label: "Migration History", icon: History },
  { href: "/workspace/settings", label: "Settings", icon: Settings },
];

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const sidebarCollapsed = useWorkspaceStore((s) => s.sidebarCollapsed);
  const setSidebarCollapsed = useWorkspaceStore((s) => s.setSidebarCollapsed);
  const setCommandPaletteOpen = useWorkspaceStore((s) => s.setCommandPaletteOpen);
  const projectName = useWorkspaceStore((s) => s.projectName);
  const isDemoProject = useWorkspaceStore((s) => s.isDemoProject);
  const demoScenarioId = useWorkspaceStore((s) => s.demoScenarioId);
  const authMode = useWorkspaceStore((s) => s.authMode);
  const userName = useWorkspaceStore((s) => s.userName);
  const loadDemoScenarioById = useWorkspaceStore((s) => s.loadDemoScenarioById);
  const notifications = useWorkspaceStore((s) => s.notifications);
  const markAllNotificationsRead = useWorkspaceStore((s) => s.markAllNotificationsRead);
  const jobState = useWorkspaceStore((s) => s.jobState);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [projectMenuOpen, setProjectMenuOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="min-h-screen flex bg-canvas text-ink-primary">
      <CommandPalette />
      <FloatingJobIndicator />

      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          "hidden lg:flex flex-col shrink-0 border-r border-border bg-surface transition-all duration-200 sticky top-0 h-screen z-30",
          sidebarCollapsed ? "w-[68px]" : "w-[244px]"
        )}
      >
        <div className="h-14 flex items-center justify-between px-3.5 border-b border-border">
          <Link href="/" className="focus:outline-none">
            <BrandLogo compact={sidebarCollapsed} />
          </Link>
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              title="Collapse sidebar"
              className="p-1.5 rounded-md text-ink-muted hover:text-ink-primary hover:bg-surface-elevated transition-colors"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/workspace"
                ? pathname === "/workspace"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                title={sidebarCollapsed ? item.label : undefined}
                className={cn(
                  "group relative flex items-center gap-3 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors",
                  active
                    ? "bg-accent-violet/12 text-ink-primary"
                    : "text-ink-secondary hover:bg-surface-elevated hover:text-ink-primary"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-active-pill"
                    className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-r-full bg-accent-violet"
                  />
                )}
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0 transition-colors",
                    active ? "text-accent-violet" : "text-ink-muted group-hover:text-ink-primary"
                  )}
                />
                {!sidebarCollapsed && (
                  <>
                    <span className="truncate flex-1">{item.label}</span>
                    {item.badge && (
                      <span className="rounded px-1.5 py-0.5 text-[10px] font-mono uppercase tracking-wider bg-accent-violet/15 text-accent-violet border border-accent-violet/25">
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-2.5 border-t border-border space-y-2">
          {sidebarCollapsed ? (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              title="Expand sidebar"
              className="w-full flex items-center justify-center p-2 rounded-lg text-ink-muted hover:text-ink-primary hover:bg-surface-elevated transition-colors"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          ) : (
            <div className="rounded-lg border border-border bg-surface-elevated/70 p-2.5">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-ink-muted">MODE</span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold",
                    isDemoProject
                      ? "bg-accent-cyan/15 text-accent-cyan"
                      : "bg-[#10B981]/15 text-[#10B981]"
                  )}
                >
                  <Sparkles className="h-2.5 w-2.5" />
                  {isDemoProject ? "DEMO" : "CUSTOM"}
                </span>
              </div>
              <p className="mt-1.5 text-[11px] text-ink-secondary leading-relaxed">
                {isDemoProject
                  ? "Interactive PayFlow v1→v2 storefront loaded locally."
                  : "Custom files analyzed locally without external keys."}
              </p>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ duration: 0.18 }}
              className="relative z-10 w-[260px] bg-surface border-r border-border flex flex-col h-full"
            >
              <div className="h-14 flex items-center justify-between px-4 border-b border-border">
                <BrandLogo />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 rounded-lg text-ink-muted hover:text-ink-primary"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto p-3 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === "/workspace"
                      ? pathname === "/workspace"
                      : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium",
                        active
                          ? "bg-accent-violet/15 text-ink-primary"
                          : "text-ink-secondary hover:bg-surface-elevated"
                      )}
                    >
                      <Icon className={cn("h-4 w-4", active ? "text-accent-violet" : "text-ink-muted")} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Right Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Command Bar */}
        <header className="sticky top-0 z-20 h-14 border-b border-border bg-surface/85 backdrop-blur-md px-3 sm:px-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 rounded-lg border border-border text-ink-secondary hover:text-ink-primary"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>

            {/* Project Selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProjectMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-lg border border-border bg-surface-elevated/70 hover:border-border-strong px-2.5 py-1.5 text-xs transition-colors"
              >
                <FolderGit2 className="h-3.5 w-3.5 text-accent-violet shrink-0" />
                <span className="font-mono font-medium text-ink-primary truncate max-w-[140px] sm:max-w-[200px]">
                  {projectName}
                </span>
                <span
                  className={cn(
                    "hidden sm:inline-block h-1.5 w-1.5 rounded-full",
                    isDemoProject ? "bg-accent-cyan" : "bg-[#10B981]"
                  )}
                />
                <ChevronDown className="h-3.5 w-3.5 text-ink-muted" />
              </button>

              {projectMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setProjectMenuOpen(false)}
                  />
                  <div className="absolute left-0 mt-1.5 w-80 rounded-xl border border-border-strong bg-surface shadow-xl p-1.5 z-20">
                    <div className="px-2.5 py-1.5 text-[10px] font-mono uppercase tracking-wider text-ink-muted">
                      Demo Scenarios (Start Fresh)
                    </div>
                    {DEMO_SCENARIOS.map((sc) => {
                      const active = isDemoProject && demoScenarioId === sc.id;
                      return (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() => {
                            loadDemoScenarioById(sc.id);
                            setProjectMenuOpen(false);
                          }}
                          className={cn(
                            "w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors",
                            active ? "bg-accent-violet/12" : "hover:bg-surface-elevated"
                          )}
                        >
                          <div className="min-w-0">
                            <div className="font-mono font-medium text-ink-primary truncate">
                              {sc.projectName}
                            </div>
                            <div className="text-[11px] text-ink-muted truncate">{sc.badge}</div>
                          </div>
                          {active && (
                            <span className="text-[10px] font-mono text-accent-cyan shrink-0">
                              ACTIVE
                            </span>
                          )}
                        </button>
                      );
                    })}
                    <Link
                      href="/workspace/migration-studio"
                      onClick={() => setProjectMenuOpen(false)}
                      className="mt-1 block border-t border-border pt-2 rounded-lg px-2.5 py-2 text-xs text-accent-violet hover:bg-accent-violet/10 transition-colors font-medium"
                    >
                      + Import custom files or ZIP in Studio
                    </Link>
                  </div>
                </>
              )}
            </div>

            {jobState?.status === "running" && (
              <Link
                href="/workspace/migration-studio"
                className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-accent-violet/40 bg-accent-violet/10 px-2.5 py-1 text-[11px] font-mono text-accent-violet"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-accent-cyan animate-pulse" />
                Job {jobState.progress}%
              </Link>
            )}
          </div>

          {/* Center Global Search / Command Palette Trigger */}
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            className="hidden sm:flex items-center justify-between gap-4 w-full max-w-sm rounded-lg border border-border bg-surface-elevated/60 hover:border-border-strong px-3 py-1.5 text-xs text-ink-muted transition-colors"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Search className="h-3.5 w-3.5" />
              Search files, APIs, workflow steps...
            </span>
            <kbd className="inline-flex items-center gap-0.5 rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px] text-ink-secondary">
              Ctrl K
            </kbd>
          </button>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              className="sm:hidden p-1.5 rounded-lg border border-border text-ink-secondary hover:text-ink-primary"
              aria-label="Open command palette"
            >
              <Search className="h-4 w-4" />
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifications"
                className="relative inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface hover:bg-surface-elevated text-ink-secondary hover:text-ink-primary transition-colors"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-[#FB7185]" />
                )}
              </button>

              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 mt-2 w-80 rounded-xl border border-border-strong bg-surface shadow-2xl z-20 overflow-hidden">
                    <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-border">
                      <span className="text-xs font-semibold">Telemetry Alerts</span>
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="inline-flex items-center gap-1 text-[11px] text-accent-violet hover:underline"
                      >
                        <CheckCheck className="h-3 w-3" /> Mark all read
                      </button>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-border">
                      {notifications.map((n) => (
                        <div
                          key={n.id}
                          className={cn("px-3.5 py-2.5 text-xs", !n.read && "bg-accent-violet/5")}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-ink-primary">{n.title}</span>
                            <span className="text-[10px] font-mono text-ink-muted shrink-0">
                              {n.timestamp}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-ink-secondary leading-relaxed">
                            {n.body}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            <ThemeToggle />

            {/* User / Demo Session Avatar */}
            <Link
              href="/login"
              title="Switch session or Demo mode"
              className="flex items-center gap-2 rounded-lg border border-border bg-surface-elevated/60 hover:border-border-strong pl-1.5 pr-2.5 py-1 transition-colors"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-accent-violet/20 text-[11px] font-mono font-bold text-accent-violet">
                {authMode === "demo" ? "DM" : userName.slice(0, 2).toUpperCase()}
              </span>
              <span className="hidden md:flex flex-col leading-none">
                <span className="text-[11px] font-medium text-ink-primary">{userName}</span>
                <span className="text-[9px] font-mono uppercase text-accent-cyan mt-0.5">
                  {authMode === "demo" ? "Demo Access" : "Local Session"}
                </span>
              </span>
            </Link>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

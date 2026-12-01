"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  Wand2,
  ShieldAlert,
  Network,
  Radar,
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Terminal,
  Sparkles,
  FileCode2,
} from "lucide-react";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import { cn, getRiskBadgeClasses } from "@/lib/utils";

export default function WorkspaceOverviewPage() {
  const router = useRouter();
  const projectName = useWorkspaceStore((s) => s.projectName);
  const isDemoProject = useWorkspaceStore((s) => s.isDemoProject);
  const analysis = useWorkspaceStore((s) => s.analysis);
  const migration = useWorkspaceStore((s) => s.migration);
  const deprecations = useWorkspaceStore((s) => s.deprecations);
  const history = useWorkspaceStore((s) => s.history);
  const notifications = useWorkspaceStore((s) => s.notifications);
  const startPipeline = useWorkspaceStore((s) => s.startPipeline);

  const [hoveredNode, setHoveredNode] = useState<string | null>("payflow");

  const riskScore = analysis?.riskAssessment.overallScore ?? 0;
  const riskLevel = analysis?.riskAssessment.level ?? "Low";
  const breakingCount = analysis?.breakingCount ?? 0;
  const detectedCount = analysis?.detectedApisCount ?? 0;
  const affectedModules = analysis?.dependencyGraph.impactSummary.affectedModules ?? [];

  const ecosystemNodes = [
    {
      id: "payflow",
      name: "PayFlow Payment API",
      version: "v1 → v2",
      status: breakingCount > 0 ? "critical" : "healthy",
      x: 110,
      y: 120,
      modules: affectedModules.length || 5,
      detail:
        breakingCount > 0
          ? `${breakingCount} breaking call sites across Checkout, Refunds, Orders, Invoices, Webhooks.`
          : "All payment calls aligned.",
    },
    {
      id: "shipgrid",
      name: "ShipGrid Fulfillment",
      version: "v2.1",
      status: "warning",
      x: 410,
      y: 66,
      modules: 1,
      detail: "dest_zip field scheduled for deprecation in v3.0 (211d remaining).",
    },
    {
      id: "mailpulse",
      name: "MailPulse Email",
      version: "v3.2",
      status: "healthy",
      x: 410,
      y: 186,
      modules: 1,
      detail: "Healthy LTS channel — 0 breaking changes detected.",
    },
  ];

  const moduleTargets = [
    { id: "m-checkout", label: "Checkout", x: 258, y: 42, status: "critical" },
    { id: "m-refunds", label: "Refunds", x: 258, y: 94, status: "critical" },
    { id: "m-orders", label: "Order History", x: 258, y: 146, status: "critical" },
    { id: "m-invoices", label: "Invoices", x: 258, y: 198, status: "critical" },
  ];

  const selectedEcosystem = ecosystemNodes.find((n) => n.id === hoveredNode) || ecosystemNodes[0];

  const handleQuickMigrate = () => {
    router.push("/workspace/migration-studio");
    void startPipeline("full");
  };

  return (
    <div className="space-y-5">
      {/* Top Telemetry Strip — Asymmetric Command Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-border">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-ink-muted">
            <Terminal className="h-3.5 w-3.5 text-accent-violet" />
            <span>Developer Command Center</span>
            <span className="text-border-strong">/</span>
            <span className="text-ink-secondary">{projectName}</span>
            {isDemoProject && (
              <span className="ml-1 rounded px-1.5 py-0.5 text-[10px] bg-accent-cyan/15 text-accent-cyan border border-accent-cyan/30">
                Sample Demo Data
              </span>
            )}
          </div>
          <h1 className="mt-1.5 text-2xl sm:text-[26px] font-semibold tracking-tight text-ink-primary">
            API Ecosystem Telemetry
          </h1>
        </div>

        {/* Inline Health Strip (not repetitive metric boxes) */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center divide-x divide-border rounded-xl border border-border bg-surface px-1 py-1.5">
            <div className="px-3.5">
              <div className="text-[10px] font-mono uppercase text-ink-muted">Risk Index</div>
              <div className="mt-0.5 flex items-center gap-1.5">
                <span className="text-base font-semibold font-mono text-ink-primary">{riskScore}/100</span>
                <span className={cn("rounded border px-1.5 py-0.5 text-[10px] font-mono font-medium", getRiskBadgeClasses(riskLevel))}>
                  {riskLevel}
                </span>
              </div>
            </div>
            <div className="px-3.5">
              <div className="text-[10px] font-mono uppercase text-ink-muted">Breaking Calls</div>
              <div className="mt-0.5 text-base font-semibold font-mono text-[#FB7185]">{breakingCount}</div>
            </div>
            <div className="px-3.5">
              <div className="text-[10px] font-mono uppercase text-ink-muted">API Refs</div>
              <div className="mt-0.5 text-base font-semibold font-mono text-accent-cyan">{detectedCount}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleQuickMigrate}
            className="inline-flex items-center gap-2 rounded-xl bg-accent-violet hover:bg-accent-violet/90 text-white px-4 py-2.5 text-xs font-semibold transition-colors shadow-sm"
          >
            <Wand2 className="h-3.5 w-3.5" />
            Run Live Migration
          </button>
        </div>
      </div>

      {/* Main Asymmetric Split: Large Central Ecosystem Canvas (8 cols) + Compact Live Feed (4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Central API Ecosystem Visualization */}
        <div className="xl:col-span-8 rounded-2xl border border-border bg-surface overflow-hidden flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-border bg-surface-elevated/40">
            <div className="flex items-center gap-2.5">
              <Network className="h-4 w-4 text-accent-cyan" />
              <span className="text-sm font-semibold">Live API Dependency Topology</span>
              <span className="text-[11px] font-mono text-ink-muted">
                · {analysis?.providersDetected.length ?? 0} providers · {analysis?.totalFiles ?? 0} files
              </span>
            </div>
            <Link
              href="/workspace/dependency-xray"
              className="inline-flex items-center gap-1 text-xs font-medium text-accent-violet hover:underline"
            >
              Open Full Dependency X-Ray <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="relative flex-1 min-h-[290px] bg-tech-grid p-4 flex flex-col justify-between">
            <svg
              viewBox="0 0 540 240"
              className="w-full h-[230px] sm:h-[250px] select-none"
              role="img"
              aria-label="API Ecosystem Dependency Topology"
            >
              <defs>
                <linearGradient id="edgeCrit" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#FB7185" stopOpacity="0.85" />
                  <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0.85" />
                </linearGradient>
                <linearGradient id="edgeCyan" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.7" />
                  <stop offset="100%" stopColor="#10B981" stopOpacity="0.7" />
                </linearGradient>
              </defs>

              {/* Edges from PayFlow to 4 impacted modules */}
              {moduleTargets.map((m, idx) => (
                <g key={m.id}>
                  <path
                    d={`M 164 120 C 204 120, 206 ${m.y}, 244 ${m.y}`}
                    fill="none"
                    stroke="url(#edgeCrit)"
                    strokeWidth="1.6"
                    strokeDasharray="4 4"
                    opacity={hoveredNode === "payflow" ? 1 : 0.35}
                  />
                  <motion.circle
                    r="2.8"
                    fill="#FB7185"
                    initial={{ opacity: 0.9 }}
                    animate={{
                      cx: [164, 204, 244],
                      cy: [120, (120 + m.y) / 2, m.y],
                    }}
                    transition={{
                      duration: 2.2 + idx * 0.25,
                      repeat: Infinity,
                      ease: "linear",
                    }}
                  />
                </g>
              ))}

              {/* Edges from Modules to ShipGrid / MailPulse */}
              <path
                d="M 326 94 C 362 94, 362 66, 396 66"
                fill="none"
                stroke="#F59E0B"
                strokeWidth="1.5"
                strokeDasharray="3 3"
                opacity="0.75"
              />
              <path
                d="M 326 198 C 362 198, 362 186, 396 186"
                fill="none"
                stroke="url(#edgeCyan)"
                strokeWidth="1.5"
                opacity="0.85"
              />

              {/* Left Primary Provider Node */}
              <g
                onMouseEnter={() => setHoveredNode("payflow")}
                onClick={() => router.push("/workspace/dependency-xray")}
                className="cursor-pointer"
              >
                <rect
                  x="16"
                  y="90"
                  width="148"
                  height="60"
                  rx="10"
                  className="fill-surface stroke-[#FB7185]"
                  strokeWidth={hoveredNode === "payflow" ? "2" : "1.2"}
                />
                <circle cx="32" cy="112" r="4" fill="#FB7185" />
                <text x="44" y="116" className="fill-ink-primary text-[11px] font-semibold">
                  Payment API v1
                </text>
                <text x="32" y="136" className="fill-ink-muted text-[9.5px] font-mono">
                  POST /v1/charges · CRIT
                </text>
              </g>

              {/* Center App Modules */}
              {moduleTargets.map((m) => (
                <g
                  key={m.id}
                  onMouseEnter={() => setHoveredNode("payflow")}
                  onClick={() => router.push("/workspace/dependency-xray")}
                  className="cursor-pointer"
                >
                  <rect
                    x="244"
                    y={m.y - 17}
                    width="96"
                    height="34"
                    rx="8"
                    className="fill-surface-elevated stroke-border-strong"
                    strokeWidth="1"
                  />
                  <circle cx="256" cy={m.y} r="3" fill="#8B5CF6" />
                  <text x="266" y={m.y + 3.5} className="fill-ink-primary text-[10.5px] font-medium">
                    {m.label}
                  </text>
                </g>
              ))}

              {/* Right Secondary Providers */}
              <g
                onMouseEnter={() => setHoveredNode("shipgrid")}
                onClick={() => router.push("/workspace/watchtower")}
                className="cursor-pointer"
              >
                <rect
                  x="396"
                  y="42"
                  width="132"
                  height="48"
                  rx="10"
                  className="fill-surface stroke-[#F59E0B]"
                  strokeWidth={hoveredNode === "shipgrid" ? "2" : "1.2"}
                />
                <circle cx="410" cy="60" r="3.5" fill="#F59E0B" />
                <text x="420" y="63" className="fill-ink-primary text-[10.5px] font-semibold">
                  ShipGrid v2.1
                </text>
                <text x="410" y="79" className="fill-ink-muted text-[9px] font-mono">
                  Sunset Warning
                </text>
              </g>

              <g
                onMouseEnter={() => setHoveredNode("mailpulse")}
                onClick={() => router.push("/workspace/dependency-xray")}
                className="cursor-pointer"
              >
                <rect
                  x="396"
                  y="162"
                  width="132"
                  height="48"
                  rx="10"
                  className="fill-surface stroke-[#10B981]"
                  strokeWidth={hoveredNode === "mailpulse" ? "2" : "1.2"}
                />
                <circle cx="410" cy="180" r="3.5" fill="#10B981" />
                <text x="420" y="183" className="fill-ink-primary text-[10.5px] font-semibold">
                  MailPulse v3.2
                </text>
                <text x="410" y="199" className="fill-ink-muted text-[9px] font-mono">
                  Healthy · LTS
                </text>
              </g>
            </svg>

            {/* Bottom Interactive Telemetry Inspector Bar */}
            <div className="mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-border bg-surface/95 px-4 py-2.5 text-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={cn(
                    "h-2 w-2 rounded-full shrink-0",
                    selectedEcosystem.status === "critical"
                      ? "bg-[#FB7185]"
                      : selectedEcosystem.status === "warning"
                      ? "bg-[#F59E0B]"
                      : "bg-[#10B981]"
                  )}
                />
                <span className="font-semibold text-ink-primary shrink-0">
                  {selectedEcosystem.name}
                </span>
                <span className="font-mono text-[11px] text-ink-muted shrink-0">
                  ({selectedEcosystem.version})
                </span>
                <span className="text-ink-secondary truncate hidden sm:inline">
                  — {selectedEcosystem.detail}
                </span>
              </div>
              <Link
                href="/workspace/migration-studio"
                className="shrink-0 font-mono text-[11px] text-accent-cyan hover:underline"
              >
                Inspect in Studio →
              </Link>
            </div>
          </div>
        </div>

        {/* Right Rail: Compact Live Activity Feed & API Health Breakdown */}
        <div className="xl:col-span-4 flex flex-col gap-5">
          {/* Live Activity Feed */}
          <div className="rounded-2xl border border-border bg-surface p-4 flex-1 flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-accent-violet" />
                <h2 className="text-sm font-semibold">Live Workspace Feed</h2>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-mono text-[#10B981]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#10B981] animate-pulse" />
                LOCAL ENGINE
              </span>
            </div>

            <div className="mt-3 space-y-3 flex-1 overflow-y-auto max-h-[220px] pr-1">
              {notifications.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="flex items-start gap-2.5 rounded-lg border border-border/70 bg-surface-elevated/40 p-2.5 text-xs"
                >
                  <span
                    className={cn(
                      "mt-1 h-2 w-2 rounded-full shrink-0",
                      item.severity === "critical"
                        ? "bg-[#FB7185]"
                        : item.severity === "warning"
                        ? "bg-[#F59E0B]"
                        : item.severity === "success"
                        ? "bg-[#10B981]"
                        : "bg-accent-cyan"
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-ink-primary truncate">{item.title}</span>
                      <span className="text-[10px] font-mono text-ink-muted shrink-0">
                        {item.timestamp}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-ink-secondary leading-relaxed">
                      {item.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* API Health Overview Compact Strip */}
          <div className="rounded-2xl border border-border bg-surface p-4">
            <div className="flex items-center justify-between text-xs mb-3">
              <span className="font-semibold text-ink-primary">API Health Distribution</span>
              <span className="font-mono text-[11px] text-ink-muted">
                {migration ? "Post-migration" : "Pre-migration"}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-surface-elevated">
              <div className="bg-[#FB7185] h-full" style={{ width: migration ? "10%" : "62%" }} />
              <div className="bg-[#F59E0B] h-full" style={{ width: "18%" }} />
              <div className="bg-[#10B981] h-full" style={{ width: migration ? "72%" : "20%" }} />
            </div>
            <div className="mt-2.5 flex items-center justify-between text-[11px] font-mono">
              <span className="text-[#FB7185]">Critical: {migration ? 0 : 1}</span>
              <span className="text-[#F59E0B]">Warning: 1</span>
              <span className="text-[#10B981]">Healthy: {migration ? 2 : 1}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Lower Asymmetric 3-Column Intelligence Band */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Detected Risks */}
        <div className="lg:col-span-5 rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between mb-3.5">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-[#F59E0B]" />
              <h2 className="text-sm font-semibold">Detected Risks</h2>
            </div>
            <Link href="/workspace/risk-radar" className="text-xs text-accent-violet hover:underline">
              Open Risk Radar →
            </Link>
          </div>
          <div className="space-y-2.5">
            {(analysis?.riskAssessment.reasons ?? []).slice(0, 4).map((reason, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2.5 rounded-lg border border-border bg-surface-elevated/40 px-3 py-2.5 text-xs"
              >
                <AlertTriangle className="h-3.5 w-3.5 text-[#F59E0B] shrink-0 mt-0.5" />
                <span className="text-ink-secondary leading-relaxed">{reason}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Deprecations */}
        <div className="lg:col-span-4 rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between mb-3.5">
            <div className="flex items-center gap-2">
              <Radar className="h-4 w-4 text-[#FB7185]" />
              <h2 className="text-sm font-semibold">Upcoming Deprecations</h2>
            </div>
            <Link href="/workspace/watchtower" className="text-xs text-accent-violet hover:underline">
              Watchtower →
            </Link>
          </div>
          <div className="space-y-2.5">
            {deprecations.slice(0, 3).map((dep) => (
              <div
                key={dep.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-elevated/40 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <div className="text-xs font-medium text-ink-primary truncate">
                    {dep.apiName} <span className="font-mono text-ink-muted">{dep.currentVersion}</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-ink-muted truncate">
                    EOS: {dep.endOfSupportDate}
                  </div>
                </div>
                <span
                  className={cn(
                    "shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-mono",
                    dep.status === "Deprecated"
                      ? "bg-[#FB7185]/15 text-[#FB7185] border-[#FB7185]/30"
                      : dep.status === "Healthy"
                      ? "bg-[#10B981]/15 text-[#10B981] border-[#10B981]/30"
                      : "bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/30"
                  )}
                >
                  {dep.daysRemaining}d
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Migration Activity */}
        <div className="lg:col-span-3 rounded-2xl border border-border bg-surface p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3.5">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-accent-cyan" />
                <h2 className="text-sm font-semibold">Recent Migrations</h2>
              </div>
              <Link href="/workspace/history" className="text-xs text-accent-violet hover:underline">
                All →
              </Link>
            </div>
            <div className="space-y-2.5">
              {history.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-border bg-surface-elevated/40 p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-ink-primary truncate">{item.migrationTitle}</span>
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981] shrink-0" />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[10px] font-mono text-ink-muted">
                    <span>{item.filesModified} files</span>
                    <span>
                      Risk {item.riskBefore} → {item.riskAfter}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Link
            href="/workspace/migration-studio"
            className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-lg border border-border-strong hover:border-accent-violet bg-surface-elevated px-3 py-2 text-xs font-medium text-ink-primary transition-colors"
          >
            <FileCode2 className="h-3.5 w-3.5 text-accent-violet" />
            Open Migration Studio
          </Link>
        </div>
      </div>

      {/* Quick Intelligence Jump Strip */}
      <div className="rounded-2xl border border-border bg-surface p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs text-ink-secondary">
          <Sparkles className="h-4 w-4 text-accent-violet shrink-0" />
          <span>
            <strong className="text-ink-primary">Tip:</strong> Press{" "}
            <kbd className="rounded border border-border px-1.5 py-0.5 font-mono text-[10px]">Ctrl+K</kbd>{" "}
            anywhere to jump directly to any module, file, or workflow step.
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Link href="/workspace/cost-optimizer" className="rounded-lg border border-border hover:border-border-strong px-3 py-1.5 text-ink-secondary hover:text-ink-primary transition-colors">
            Cost Optimizer
          </Link>
          <Link href="/workspace/alternatives" className="rounded-lg border border-border hover:border-border-strong px-3 py-1.5 text-ink-secondary hover:text-ink-primary transition-colors">
            Compare Alternatives
          </Link>
        </div>
      </div>
    </div>
  );
}

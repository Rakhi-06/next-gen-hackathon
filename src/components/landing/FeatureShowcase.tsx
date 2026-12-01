"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Network,
  ShieldAlert,
  Coins,
  Compass,
  Radar,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";

const FEATURES = [
  {
    id: "xray",
    num: "01",
    title: "API Dependency X-Ray",
    subtitle: "Blast-radius mapping across providers, endpoints, modules & files",
    href: "/workspace/dependency-xray",
    icon: Network,
    accent: "text-accent-cyan",
    summary:
      "Scans your codebase to trace every external API provider and endpoint into exact application modules and source lines — before you touch production.",
    metrics: [
      { label: "Providers Mapped", value: "3 Active" },
      { label: "Impacted Modules", value: "5 Critical" },
      { label: "Graph Engine", value: "React Flow" },
    ],
  },
  {
    id: "risk",
    num: "02",
    title: "API Risk Radar",
    subtitle: "Rule-based 0–100 migration risk scoring across 7 engineering vectors",
    href: "/workspace/risk-radar",
    icon: ShieldAlert,
    accent: "text-[#F59E0B]",
    summary:
      "Evaluates breaking endpoints, auth changes, response schema renames, cross-module coupling, and contract test gaps with transparent line-level evidence.",
    metrics: [
      { label: "Demo Risk Score", value: "78 / 100" },
      { label: "Risk Dimensions", value: "7 Scored" },
      { label: "Evidence Trace", value: "File + Line" },
    ],
  },
  {
    id: "cost",
    num: "03",
    title: "API Cost Optimizer",
    subtitle: "12-month usage projection and sample provider cost modeling",
    href: "/workspace/cost-optimizer",
    icon: Coins,
    accent: "text-[#10B981]",
    summary:
      "Model monthly request volumes, compound traffic growth, overage tiers, and compare estimated annual spend across upgrade paths with transparent labeling.",
    metrics: [
      { label: "Projection Horizon", value: "12 Months" },
      { label: "Sample Savings", value: "~34% Est." },
      { label: "Custom Inputs", value: "Live Calc" },
    ],
  },
  {
    id: "alternatives",
    num: "04",
    title: "Smart Alternative Finder",
    subtitle: "Evidence-backed API comparison & migration plan generator",
    href: "/workspace/alternatives",
    icon: Compass,
    accent: "text-accent-violet",
    summary:
      "Compare replacement APIs across compatibility, authentication, latency, documentation quality, and migration effort — then generate an actionable migration plan.",
    metrics: [
      { label: "Top Match (Demo)", value: "94% Fit" },
      { label: "Comparison Matrix", value: "Multi-API" },
      { label: "Plan Export", value: "1-Click" },
    ],
  },
  {
    id: "watchtower",
    num: "05",
    title: "Deprecation Watchtower",
    subtitle: "API lifecycle timeline, sunset countdowns & changelog alerts",
    href: "/workspace/watchtower",
    icon: Radar,
    accent: "text-[#FB7185]",
    summary:
      "Track API version timelines, end-of-support deadlines, breaking release notes, and maintain a custom watchlist with tailored notification controls.",
    metrics: [
      { label: "Nearest Sunset", value: "89 Days" },
      { label: "Watchlist", value: "Customizable" },
      { label: "Release Notes", value: "Indexed" },
    ],
  },
];

export function FeatureShowcase() {
  const [selectedId, setSelectedId] = useState("xray");
  const active = FEATURES.find((f) => f.id === selectedId) || FEATURES[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Left Interactive Technical Selector Rail */}
      <div className="lg:col-span-5 flex flex-col gap-2">
        {FEATURES.map((feat) => {
          const Icon = feat.icon;
          const isSelected = feat.id === selectedId;
          return (
            <button
              key={feat.id}
              type="button"
              onClick={() => setSelectedId(feat.id)}
              className={cn(
                "group text-left rounded-xl border p-4 transition-all",
                isSelected
                  ? "border-accent-violet/50 bg-surface shadow-sm"
                  : "border-border bg-surface/40 hover:bg-surface hover:border-border-strong"
              )}
            >
              <div className="flex items-start gap-3.5">
                <span
                  className={cn(
                    "font-mono text-xs mt-0.5",
                    isSelected ? "text-accent-violet font-semibold" : "text-ink-muted"
                  )}
                >
                  {feat.num}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-ink-primary flex items-center gap-2">
                      <Icon className={cn("h-4 w-4", feat.accent)} />
                      {feat.title}
                    </span>
                    <ArrowRight
                      className={cn(
                        "h-3.5 w-3.5 transition-transform",
                        isSelected
                          ? "text-accent-violet translate-x-0.5"
                          : "text-ink-muted opacity-0 group-hover:opacity-100"
                      )}
                    />
                  </div>
                  <p className="mt-1 text-xs text-ink-secondary leading-relaxed">
                    {feat.subtitle}
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Right Interactive Preview Stage */}
      <div className="lg:col-span-7 rounded-2xl border border-border-strong bg-surface overflow-hidden flex flex-col">
        <AnimatePresence mode="wait">
          <motion.div
            key={active.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="flex-1 flex flex-col justify-between p-6"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-border">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs rounded-md bg-accent-violet/15 text-accent-violet px-2 py-0.5">
                    MODULE {active.num}
                  </span>
                  <h3 className="text-lg font-semibold text-ink-primary">{active.title}</h3>
                </div>
                <Link
                  href={active.href}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-cyan hover:underline"
                >
                  Launch Interactive View <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <p className="mt-4 text-sm text-ink-secondary leading-relaxed">{active.summary}</p>

              {/* Dynamic Visual Stage Specific to Selected Feature */}
              <div className="mt-5 rounded-xl border border-border bg-canvas/70 bg-tech-grid p-5 min-h-[215px] flex flex-col justify-center">
                {active.id === "xray" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-[11px] font-mono text-ink-muted">
                      <span>IMPACT BLAST RADIUS</span>
                      <span className="text-[#FB7185]">4 MODULES COUPLED</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                      <div className="rounded-lg border border-[#FB7185]/40 bg-surface p-3">
                        <div className="text-xs font-semibold text-ink-primary">Payment API v1</div>
                        <div className="text-[11px] font-mono text-[#FB7185] mt-0.5">POST /v1/charges</div>
                      </div>
                      <div className="hidden sm:flex items-center justify-center font-mono text-[11px] text-ink-muted">
                        ─── 14 refs ───▶
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {["Checkout", "Refunds", "Orders", "Invoices"].map((mod) => (
                          <div key={mod} className="rounded-lg border border-border bg-surface px-2.5 py-2 text-xs font-medium text-ink-primary text-center">
                            {mod}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {active.id === "risk" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs text-ink-muted">COMPOSITE MIGRATION RISK</span>
                      <span className="rounded-md border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#F59E0B]">
                        78 / 100 — High
                      </span>
                    </div>
                    {[
                      { label: "Authentication Changes (X-API-Key → Bearer)", pct: 88, color: "bg-[#FB7185]" },
                      { label: "Response Schema Renames (charge_id, amount_charged)", pct: 82, color: "bg-[#F59E0B]" },
                      { label: "Cross-Module Coupling (5 Modules)", pct: 76, color: "bg-accent-violet" },
                    ].map((row) => (
                      <div key={row.label} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-ink-secondary">{row.label}</span>
                          <span className="font-mono text-ink-primary">{row.pct}</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-surface-elevated overflow-hidden">
                          <div className={cn("h-full rounded-full", row.color)} style={{ width: `${row.pct}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {active.id === "cost" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                    <div className="space-y-2">
                      <div className="text-[11px] font-mono text-ink-muted">SAMPLE ANNUAL PROJECTION (250K REQ/MO)</div>
                      <div className="text-2xl font-mono font-semibold text-[#10B981]">$3,612 / yr est. savings</div>
                      <p className="text-xs text-ink-secondary">
                        Upgrading from PayFlow v1 legacy sample tier to v2 reduces overage multipliers and base fee.
                      </p>
                    </div>
                    <div className="flex items-end gap-4 h-28 pt-4">
                      <div className="flex-1 flex flex-col items-center gap-1.5">
                        <span className="font-mono text-[11px] text-[#FB7185]">$9.7k</span>
                        <div className="w-full h-20 rounded-t-lg bg-[#FB7185]/30 border border-[#FB7185]/50" />
                        <span className="text-[11px] font-mono text-ink-muted">v1 Sample</span>
                      </div>
                      <div className="flex-1 flex flex-col items-center gap-1.5">
                        <span className="font-mono text-[11px] text-[#10B981]">$6.1k</span>
                        <div className="w-full h-12 rounded-t-lg bg-[#10B981]/30 border border-[#10B981]/50" />
                        <span className="text-[11px] font-mono text-ink-muted">v2 Sample</span>
                      </div>
                    </div>
                  </div>
                )}

                {active.id === "alternatives" && (
                  <div className="space-y-2.5">
                    {[
                      { name: "PayFlow API v2", fit: "94% Fit", diff: "Low lift", best: true },
                      { name: "ClearPay Unified v3", fit: "79% Fit", diff: "Medium lift", best: false },
                      { name: "LedgerCore Direct v4", fit: "68% Fit", diff: "High lift", best: false },
                    ].map((alt) => (
                      <div
                        key={alt.name}
                        className={cn(
                          "flex items-center justify-between rounded-lg border px-3.5 py-2.5 bg-surface text-xs",
                          alt.best ? "border-accent-violet/50" : "border-border"
                        )}
                      >
                        <div className="flex items-center gap-2 font-medium text-ink-primary">
                          <CheckCircle2 className={cn("h-3.5 w-3.5", alt.best ? "text-[#10B981]" : "text-ink-muted")} />
                          {alt.name}
                        </div>
                        <div className="flex items-center gap-3 font-mono text-[11px]">
                          <span className="text-ink-muted">{alt.diff}</span>
                          <span className="text-accent-cyan font-semibold">{alt.fit}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {active.id === "watchtower" && (
                  <div className="space-y-3">
                    {[
                      { name: "PayFlow Payment API v1", date: "2027-02-28 (Sample)", status: "Deprecated", tone: "text-[#FB7185]" },
                      { name: "ShipGrid API v2.1", date: "2027-06-30 (Sample)", status: "Sunset Scheduled", tone: "text-[#F59E0B]" },
                      { name: "MailPulse API v3.2", date: "LTS 2028 (Sample)", status: "Healthy", tone: "text-[#10B981]" },
                    ].map((row) => (
                      <div key={row.name} className="flex items-center justify-between rounded-lg border border-border bg-surface px-3.5 py-2.5 text-xs">
                        <div className="flex items-center gap-2">
                          <AlertTriangle className={cn("h-3.5 w-3.5", row.tone)} />
                          <span className="font-medium text-ink-primary">{row.name}</span>
                        </div>
                        <div className="flex items-center gap-3 font-mono text-[11px]">
                          <span className="text-ink-muted hidden sm:inline">{row.date}</span>
                          <span className={row.tone}>{row.status}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Key Telemetry Row */}
            <div className="mt-5 pt-4 border-t border-border grid grid-cols-3 gap-3">
              {active.metrics.map((m) => (
                <div key={m.label}>
                  <div className="text-[10px] font-mono uppercase tracking-wider text-ink-muted">
                    {m.label}
                  </div>
                  <div className="mt-0.5 text-sm font-semibold font-mono text-ink-primary">
                    {m.value}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

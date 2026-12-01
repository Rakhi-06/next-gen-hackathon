"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Tooltip,
} from "recharts";
import {
  ShieldAlert,
  AlertTriangle,
  Wand2,
  CheckCircle2,
  Info,
} from "lucide-react";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import { cn, getRiskBadgeClasses } from "@/lib/utils";

function heatCellClass(val: number): string {
  if (val >= 80) return "bg-[#FB7185]/25 text-[#FB7185] border-[#FB7185]/40";
  if (val >= 60) return "bg-[#F59E0B]/22 text-[#F59E0B] border-[#F59E0B]/40";
  if (val >= 35) return "bg-[#22D3EE]/18 text-[#0891B2] dark:text-[#22D3EE] border-[#22D3EE]/35";
  return "bg-[#10B981]/18 text-[#10B981] border-[#10B981]/35";
}

export default function RiskRadarPage() {
  const analysis = useWorkspaceStore((s) => s.analysis);
  const projectName = useWorkspaceStore((s) => s.projectName);
  const theme = useWorkspaceStore((s) => s.theme);

  const risk = analysis?.riskAssessment;
  const [selectedDimKey, setSelectedDimKey] = useState<string>(
    risk?.dimensions[0]?.key || "breaking"
  );

  if (!risk) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-10 text-center">
        <ShieldAlert className="h-8 w-8 text-[#F59E0B] mx-auto mb-3" />
        <h2 className="text-base font-semibold">No Risk Analysis Loaded</h2>
        <p className="mt-1 text-xs text-ink-secondary">
          Import code or load the Demo Workspace in Migration Studio to score migration risk.
        </p>
      </div>
    );
  }

  const radarData = risk.dimensions.map((d) => ({
    subject: d.label.replace(" Changes", "").replace(" Status", ""),
    score: d.score,
    fullMark: 100,
  }));

  const activeDim =
    risk.dimensions.find((d) => d.key === selectedDimKey) || risk.dimensions[0];

  const gridStroke = theme === "dark" ? "rgba(255,255,255,0.12)" : "rgba(21,25,35,0.12)";
  const tickColor = theme === "dark" ? "#A6B0C3" : "#4B5565";

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-ink-muted">
            <ShieldAlert className="h-3.5 w-3.5 text-[#F59E0B]" />
            <span>Feature 02 · API Risk Radar</span>
            <span>/</span>
            <span className="text-ink-primary">{projectName}</span>
            {risk.isSampleData ? (
              <span className="rounded px-1.5 py-0.5 text-[10px] border border-accent-cyan/35 bg-accent-cyan/10 text-accent-cyan">
                Sample Demo Data
              </span>
            ) : (
              <span className="rounded px-1.5 py-0.5 text-[10px] border border-[#10B981]/35 bg-[#10B981]/10 text-[#10B981]">
                Live Static Analysis
              </span>
            )}
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink-primary">
            Risk Score: {risk.overallScore}/100 — {risk.level}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={cn(
              "rounded-xl border px-3.5 py-2 text-xs font-mono font-semibold",
              getRiskBadgeClasses(risk.level)
            )}
          >
            {risk.level.toUpperCase()} RISK ({risk.overallScore}/100)
          </span>
          <Link
            href="/workspace/migration-studio"
            className="inline-flex items-center gap-2 rounded-xl bg-accent-violet hover:bg-accent-violet/90 text-white px-4 py-2 text-xs font-semibold"
          >
            <Wand2 className="h-3.5 w-3.5" /> Mitigate in Studio
          </Link>
        </div>
      </div>

      {/* Main Split: Interactive Radar Chart (7 cols) + Primary Risk Explanations (5 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-semibold text-ink-primary">
                7-Vector Migration Risk Radar
              </h2>
              <p className="text-xs text-ink-muted">
                Rule-weighted exposure across breaking contracts, auth, schema, coupling, tests, and deprecation.
              </p>
            </div>
            <span className="font-mono text-[11px] text-ink-muted">Scale 0–100</span>
          </div>

          <div className="h-[330px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="74%">
                <PolarGrid stroke={gridStroke} />
                <PolarAngleAxis
                  dataKey="subject"
                  tick={{ fill: tickColor, fontSize: 11, fontFamily: "var(--font-jetbrains-mono)" }}
                />
                <PolarRadiusAxis
                  angle={90}
                  domain={[0, 100]}
                  tick={{ fill: tickColor, fontSize: 10 }}
                  axisLine={false}
                />
                <Radar
                  name="Risk Exposure"
                  dataKey="score"
                  stroke="#8B5CF6"
                  strokeWidth={2}
                  fill="#8B5CF6"
                  fillOpacity={0.28}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: theme === "dark" ? "#121620" : "#FFFFFF",
                    borderColor: gridStroke,
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Explanations & Interactive Dimension Evidence */}
        <div className="xl:col-span-5 rounded-2xl border border-border bg-surface p-5 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-ink-primary mb-3">
              Why This Score Was Assigned
            </h2>
            <div className="space-y-2">
              {risk.reasons.map((reason, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-elevated/45 px-3.5 py-2.5 text-xs text-ink-secondary"
                >
                  <AlertTriangle className="h-3.5 w-3.5 text-[#F59E0B] shrink-0 mt-0.5" />
                  <span>{reason}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Clickable Dimension Evidence Explorer */}
          <div className="pt-3 border-t border-border">
            <div className="text-[11px] font-mono uppercase text-ink-muted mb-2">
              Inspect Factor Evidence
            </div>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {risk.dimensions.map((d) => (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => setSelectedDimKey(d.key)}
                  className={cn(
                    "rounded-md border px-2 py-1 text-[11px] font-mono transition-colors",
                    selectedDimKey === d.key
                      ? "border-accent-violet bg-accent-violet/15 text-ink-primary"
                      : "border-border bg-surface-elevated/40 text-ink-muted hover:text-ink-primary"
                  )}
                >
                  {d.label.split(" ")[0]} ({d.score})
                </button>
              ))}
            </div>

            {activeDim && (
              <div className="rounded-xl border border-border bg-canvas p-3.5 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-ink-primary">{activeDim.label}</span>
                  <span className={cn("rounded border px-2 py-0.5 font-mono text-[10px]", getRiskBadgeClasses(activeDim.severity))}>
                    {activeDim.score}/100 · {activeDim.severity}
                  </span>
                </div>
                <p className="text-ink-secondary">{activeDim.finding}</p>
                <div className="space-y-1 pt-1">
                  {activeDim.evidence.map((ev, i) => (
                    <div key={i} className="font-mono text-[11px] text-accent-cyan truncate">
                      → {ev}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Module × Risk Matrix Heatmap */}
      <div className="rounded-2xl border border-border bg-surface overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border bg-surface-elevated/40 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-ink-primary">
              Module Impact Risk Matrix
            </h2>
            <p className="text-xs text-ink-muted">
              Heatmap of risk severity across detected application modules.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-ink-muted">
            <Info className="h-3.5 w-3.5" /> Low (&lt;35) · Medium (35–59) · High (60–79) · Critical (80+)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-surface-elevated/25 text-[11px] font-mono uppercase text-ink-muted">
              <tr>
                <th className="px-4 py-3">Module</th>
                <th className="px-4 py-3">Breaking Calls</th>
                <th className="px-4 py-3">Auth Impact</th>
                <th className="px-4 py-3">Schema Impact</th>
                <th className="px-4 py-3">Test Gap</th>
                <th className="px-4 py-3">Overall</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {risk.moduleMatrix.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-ink-muted">
                    <CheckCircle2 className="h-5 w-5 text-[#10B981] mx-auto mb-1.5" />
                    No impacted modules detected in this snapshot.
                  </td>
                </tr>
              ) : (
                risk.moduleMatrix.map((row) => (
                  <tr key={row.moduleName} className="hover:bg-surface-elevated/35">
                    <td className="px-4 py-3 font-semibold text-ink-primary">{row.moduleName}</td>
                    {[row.breakingChanges, row.authImpact, row.schemaImpact, row.testCoverageGap].map(
                      (val, idx) => (
                        <td key={idx} className="px-4 py-2.5">
                          <span
                            className={cn(
                              "inline-block min-w-[48px] text-center rounded-md border px-2 py-1 font-mono text-[11px] font-semibold",
                              heatCellClass(val)
                            )}
                          >
                            {val}
                          </span>
                        </td>
                      )
                    )}
                    <td className="px-4 py-2.5">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-md border px-2.5 py-1 font-mono text-[11px] font-semibold",
                          getRiskBadgeClasses(row.level)
                        )}
                      >
                        {row.overallScore} · {row.level}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

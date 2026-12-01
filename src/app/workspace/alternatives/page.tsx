"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Compass,
  Search,
  CheckCircle2,
  XCircle,
  Sparkles,
  Scale,
  FileText,
  ArrowRight,
  X,
  Wand2,
} from "lucide-react";
import { SAMPLE_API_ALTERNATIVES } from "@/lib/demo-data";
import type { ApiAlternativeItem } from "@/types";
import { cn } from "@/lib/utils";

export default function ApiAlternativesPage() {
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [compareIds, setCompareIds] = useState<string[]>(["payflow-v2", "clearpay-unified"]);
  const [showCompareTable, setShowCompareTable] = useState(false);
  const [compatDrawer, setCompatDrawer] = useState<ApiAlternativeItem | null>(null);
  const [planDrawer, setPlanDrawer] = useState<ApiAlternativeItem | null>(null);

  const categories = ["All", "Payments", "Fulfillment"];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SAMPLE_API_ALTERNATIVES.filter((item) => {
      const catOk = category === "All" || item.category === category;
      const textOk =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.vendor.toLowerCase().includes(q) ||
        item.whyRecommended.toLowerCase().includes(q) ||
        item.authMethod.toLowerCase().includes(q);
      return catOk && textOk;
    });
  }, [search, category]);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length < 3
        ? [...prev, id]
        : [...prev.slice(1), id]
    );
  };

  const comparedItems = SAMPLE_API_ALTERNATIVES.filter((a) => compareIds.includes(a.id));

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-ink-muted">
            <Compass className="h-3.5 w-3.5 text-accent-cyan" />
            <span>Feature 04 · Smart API Alternative Finder</span>
            <span className="rounded px-1.5 py-0.5 text-[10px] border border-accent-cyan/35 bg-accent-cyan/10 text-accent-cyan">
              Demo Sample Catalog
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink-primary">
            Evidence-Backed API Discovery &amp; Comparison
          </h1>
        </div>

        <button
          type="button"
          disabled={comparedItems.length < 2}
          onClick={() => setShowCompareTable((v) => !v)}
          className="inline-flex items-center gap-2 rounded-xl bg-accent-violet hover:bg-accent-violet/90 disabled:opacity-45 text-white px-4 py-2 text-xs font-semibold transition-colors"
        >
          <Scale className="h-3.5 w-3.5" />
          {showCompareTable
            ? "Hide Comparison Matrix"
            : `Compare APIs (${comparedItems.length} selected)`}
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-3.5">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search replacement APIs, auth methods, capabilities..."
            className="w-full rounded-lg border border-border bg-canvas pl-9 pr-3 py-2 text-xs text-ink-primary placeholder:text-ink-muted focus:border-accent-violet focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-1.5">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                category === c
                  ? "border-accent-violet bg-accent-violet/15 text-ink-primary"
                  : "border-border bg-surface-elevated/40 text-ink-secondary hover:text-ink-primary"
              )}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Side-by-Side Comparison Matrix */}
      {showCompareTable && comparedItems.length >= 2 && (
        <div className="rounded-2xl border border-accent-violet/45 bg-surface overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b border-border bg-accent-violet/8">
            <span className="text-xs font-semibold text-ink-primary">
              Side-by-Side API Comparison Matrix (Sample Evidence)
            </span>
            <button
              type="button"
              onClick={() => setShowCompareTable(false)}
              className="text-xs text-ink-muted hover:text-ink-primary"
            >
              Close
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-surface-elevated/40 font-mono text-[11px] text-ink-muted">
                <tr>
                  <th className="px-4 py-3">Criterion</th>
                  {comparedItems.map((item) => (
                    <th key={item.id} className="px-4 py-3 text-ink-primary font-semibold">
                      {item.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr>
                  <td className="px-4 py-2.5 text-ink-muted font-mono">Compatibility</td>
                  {comparedItems.map((item) => (
                    <td key={item.id} className="px-4 py-2.5 font-mono font-semibold text-accent-cyan">
                      {item.compatibilityScore}% (evidence-backed)
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-ink-muted font-mono">Authentication</td>
                  {comparedItems.map((item) => (
                    <td key={item.id} className="px-4 py-2.5 text-ink-primary">{item.authMethod}</td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-ink-muted font-mono">Sample Pricing</td>
                  {comparedItems.map((item) => (
                    <td key={item.id} className="px-4 py-2.5 font-mono text-ink-secondary">{item.pricingTier}</td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-ink-muted font-mono">Avg Latency (p95)</td>
                  {comparedItems.map((item) => (
                    <td key={item.id} className="px-4 py-2.5 font-mono text-ink-primary">{item.avgLatencyMs} ms</td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-ink-muted font-mono">Documentation</td>
                  {comparedItems.map((item) => (
                    <td key={item.id} className="px-4 py-2.5 text-ink-primary">{item.docsQuality}</td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-ink-muted font-mono">Migration Difficulty</td>
                  {comparedItems.map((item) => (
                    <td key={item.id} className="px-4 py-2.5 font-semibold text-ink-primary">{item.migrationDifficulty}</td>
                  ))}
                </tr>
                {Object.keys(comparedItems[0].supportedFeatures).map((featKey) => (
                  <tr key={featKey}>
                    <td className="px-4 py-2 text-ink-muted">{featKey}</td>
                    {comparedItems.map((item) => (
                      <td key={item.id} className="px-4 py-2">
                        {item.supportedFeatures[featKey] ? (
                          <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                        ) : (
                          <XCircle className="h-4 w-4 text-ink-muted/60" />
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Alternatives Detailed Comparison Workspace */}
      <div className="space-y-4">
        {filtered.map((alt) => {
          const isCompared = compareIds.includes(alt.id);
          return (
            <div
              key={alt.id}
              className={cn(
                "rounded-2xl border bg-surface p-5 transition-colors",
                isCompared ? "border-accent-violet/50" : "border-border"
              )}
            >
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-4 border-b border-border">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-ink-primary">{alt.name}</h2>
                    <span className="font-mono text-[11px] text-ink-muted">v{alt.version}</span>
                    <span className="rounded border border-border bg-surface-elevated px-2 py-0.5 font-mono text-[10px] text-ink-secondary">
                      {alt.category}
                    </span>
                    <span
                      className={cn(
                        "rounded border px-2 py-0.5 font-mono text-[10px]",
                        alt.migrationDifficulty === "Low"
                          ? "border-[#10B981]/35 bg-[#10B981]/12 text-[#10B981]"
                          : alt.migrationDifficulty === "Medium"
                          ? "border-[#F59E0B]/35 bg-[#F59E0B]/12 text-[#F59E0B]"
                          : "border-[#FB7185]/35 bg-[#FB7185]/12 text-[#FB7185]"
                      )}
                    >
                      {alt.migrationDifficulty} Migration Lift
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-ink-muted">
                    {alt.vendor} · Auth: <span className="text-ink-secondary">{alt.authMethod}</span> ·{" "}
                    <span className="font-mono">{alt.avgLatencyMs}ms p95</span> · {alt.pricingTier}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div className="rounded-lg border border-accent-cyan/35 bg-accent-cyan/10 px-3 py-1.5 text-center">
                    <div className="font-mono text-sm font-bold text-accent-cyan">
                      {alt.compatibilityScore}%
                    </div>
                    <div className="font-mono text-[9px] uppercase text-ink-muted">
                      Fit Score
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleCompare(alt.id)}
                    className={cn(
                      "rounded-lg border px-3 py-2 text-xs font-medium transition-colors",
                      isCompared
                        ? "border-accent-violet bg-accent-violet/15 text-accent-violet"
                        : "border-border bg-surface-elevated text-ink-secondary hover:text-ink-primary"
                    )}
                  >
                    {isCompared ? "Selected to Compare" : "Compare APIs"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompatDrawer(alt)}
                    className="rounded-lg border border-border-strong bg-surface-elevated hover:border-accent-cyan px-3 py-2 text-xs font-medium text-ink-primary"
                  >
                    View Compatibility
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlanDrawer(alt)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-accent-violet hover:bg-accent-violet/90 text-white px-3.5 py-2 text-xs font-semibold"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Generate Migration Plan
                  </button>
                </div>
              </div>

              {/* Why This Alternative Is Recommended */}
              <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-6 rounded-xl border border-accent-violet/25 bg-accent-violet/6 p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase text-accent-violet mb-1">
                    <Sparkles className="h-3.5 w-3.5" />
                    Why this alternative is recommended
                  </div>
                  <p className="text-xs text-ink-secondary leading-relaxed">
                    {alt.whyRecommended}
                  </p>
                </div>

                <div className="lg:col-span-3 space-y-1.5 text-xs">
                  <div className="font-mono text-[10px] uppercase text-[#10B981]">Strengths</div>
                  {alt.strengths.map((s, i) => (
                    <div key={i} className="flex items-start gap-1.5 text-ink-secondary">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981] shrink-0 mt-0.5" />
                      <span>{s}</span>
                    </div>
                  ))}
                </div>

                <div className="lg:col-span-3 space-y-1.5 text-xs">
                  <div className="font-mono text-[10px] uppercase text-[#F59E0B]">Tradeoffs</div>
                  {alt.tradeoffs.map((t, i) => (
                    <div key={i} className="flex items-start gap-1.5 text-ink-secondary">
                      <span className="text-[#F59E0B] font-mono mt-0.5">•</span>
                      <span>{t}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Compatibility Evidence Modal */}
      {compatDrawer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setCompatDrawer(null)} className="fixed inset-0 bg-black/60 backdrop-blur-xs" />
          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-border-strong bg-surface p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <span className="font-mono text-[10px] text-accent-cyan uppercase">
                  COMPATIBILITY EVIDENCE
                </span>
                <h3 className="text-base font-semibold text-ink-primary">{compatDrawer.name}</h3>
              </div>
              <button type="button" onClick={() => setCompatDrawer(null)} className="p-1 text-ink-muted hover:text-ink-primary">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              {compatDrawer.compatibilityEvidence.map((ev, i) => (
                <div key={i} className="flex items-start gap-2 rounded-lg border border-border bg-surface-elevated/50 p-3 text-ink-secondary">
                  <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
                  <span>{ev}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setCompatDrawer(null)}
                className="rounded-lg bg-accent-violet text-white px-4 py-1.5 text-xs font-semibold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Migration Plan Modal */}
      {planDrawer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setPlanDrawer(null)} className="fixed inset-0 bg-black/60 backdrop-blur-xs" />
          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-border-strong bg-surface p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <span className="font-mono text-[10px] text-accent-violet uppercase">
                  GENERATED MIGRATION PLAN
                </span>
                <h3 className="text-base font-semibold text-ink-primary">
                  Migrate to {planDrawer.name}
                </h3>
              </div>
              <button type="button" onClick={() => setPlanDrawer(null)} className="p-1 text-ink-muted hover:text-ink-primary">
                <X className="h-4 w-4" />
              </button>
            </div>

            <ol className="space-y-2 text-xs">
              {planDrawer.migrationSteps.map((step, i) => (
                <li key={i} className="flex items-start gap-3 rounded-lg border border-border bg-surface-elevated/45 p-3">
                  <span className="font-mono text-accent-cyan font-bold">0{i + 1}</span>
                  <span className="text-ink-secondary">{step}</span>
                </li>
              ))}
            </ol>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPlanDrawer(null)}
                className="rounded-lg border border-border px-3.5 py-2 text-xs text-ink-secondary"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlanDrawer(null);
                  router.push("/workspace/migration-studio");
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent-violet text-white px-4 py-2 text-xs font-semibold"
              >
                <Wand2 className="h-3.5 w-3.5" />
                Execute in Migration Studio <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

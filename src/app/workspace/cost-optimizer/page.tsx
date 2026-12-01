"use client";

import { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { Coins, TrendingDown, Calculator, Info, CheckCircle2 } from "lucide-react";
import { SAMPLE_COST_PROVIDERS } from "@/lib/demo-data";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import { cn, formatCurrency, formatCompactNumber } from "@/lib/utils";
import type { CostProviderOption } from "@/types";

function calcMonthlyCost(
  requests: number,
  baseFee: number,
  perThousand: number,
  included: number,
  overageMultiplier = 1
): number {
  const billable = Math.max(0, requests - included);
  return baseFee + (billable / 1000) * perThousand * overageMultiplier;
}

export default function CostOptimizerPage() {
  const theme = useWorkspaceStore((s) => s.theme);

  const [selectedProviderId, setSelectedProviderId] = useState<string>(SAMPLE_COST_PROVIDERS[0].id);
  const [useCustomPricing, setUseCustomPricing] = useState(false);
  const [customProviderName, setCustomProviderName] = useState("Custom API Provider");
  const [customBaseFee, setCustomBaseFee] = useState(250);
  const [customPerThousand, setCustomPerThousand] = useState(1.65);

  const [monthlyRequests, setMonthlyRequests] = useState(250_000);
  const [monthlyGrowthPct, setMonthlyGrowthPct] = useState(8);

  const currentProvider: CostProviderOption = useMemo(() => {
    if (useCustomPricing) {
      return {
        id: "custom",
        name: customProviderName || "Custom Provider",
        category: "Custom",
        baseMonthlyFee: customBaseFee,
        perThousandRequests: customPerThousand,
        includedRequests: 0,
        overageMultiplier: 1,
        latencyMs: 150,
        sla: "Custom",
        isSamplePricing: false,
        notes: "User-entered custom pricing parameters.",
      };
    }
    return (
      SAMPLE_COST_PROVIDERS.find((p) => p.id === selectedProviderId) || SAMPLE_COST_PROVIDERS[0]
    );
  }, [useCustomPricing, customProviderName, customBaseFee, customPerThousand, selectedProviderId]);

  const analysis = useMemo(() => {
    const months = Array.from({ length: 12 }, (_, idx) => {
      const reqs = Math.round(monthlyRequests * Math.pow(1 + monthlyGrowthPct / 100, idx));
      const currentCost = calcMonthlyCost(
        reqs,
        currentProvider.baseMonthlyFee,
        currentProvider.perThousandRequests,
        currentProvider.includedRequests,
        currentProvider.overageMultiplier
      );

      const recommended = SAMPLE_COST_PROVIDERS[1]; // PayFlow v2 sample
      const altBest = SAMPLE_COST_PROVIDERS[3]; // LedgerCore sample

      const recommendedCost = calcMonthlyCost(
        reqs,
        recommended.baseMonthlyFee,
        recommended.perThousandRequests,
        recommended.includedRequests,
        recommended.overageMultiplier
      );
      const enterpriseCost = calcMonthlyCost(
        reqs,
        altBest.baseMonthlyFee,
        altBest.perThousandRequests,
        altBest.includedRequests,
        altBest.overageMultiplier
      );

      return {
        month: `M${idx + 1}`,
        requests: reqs,
        current: Math.round(currentCost),
        recommended: Math.round(recommendedCost),
        enterprise: Math.round(enterpriseCost),
      };
    });

    const currentMonthly = months[0].current;
    const annualCurrent = months.reduce((sum, m) => sum + m.current, 0);

    const providerComparisons = SAMPLE_COST_PROVIDERS.map((p) => {
      const annual = months.reduce(
        (sum, m) =>
          sum +
          calcMonthlyCost(
            m.requests,
            p.baseMonthlyFee,
            p.perThousandRequests,
            p.includedRequests,
            p.overageMultiplier
          ),
        0
      );
      return {
        ...p,
        month1Cost: Math.round(
          calcMonthlyCost(
            monthlyRequests,
            p.baseMonthlyFee,
            p.perThousandRequests,
            p.includedRequests,
            p.overageMultiplier
          )
        ),
        annualCost: Math.round(annual),
        annualSavings: Math.round(annualCurrent - annual),
      };
    }).sort((a, b) => a.annualCost - b.annualCost);

    const bestOption = providerComparisons[0];
    const potentialAnnualSavings = Math.max(0, annualCurrent - bestOption.annualCost);

    return {
      months,
      currentMonthly,
      annualCurrent,
      projectedMonth12: months[11].current,
      bestOption,
      potentialAnnualSavings,
      providerComparisons,
    };
  }, [monthlyRequests, monthlyGrowthPct, currentProvider]);

  const gridStroke = theme === "dark" ? "rgba(255,255,255,0.08)" : "rgba(21,25,35,0.08)";
  const axisColor = theme === "dark" ? "#8E98AC" : "#4B5565";

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-ink-muted">
            <Coins className="h-3.5 w-3.5 text-[#10B981]" />
            <span>Feature 03 · API Cost Optimizer</span>
            <span className="rounded px-1.5 py-0.5 text-[10px] border border-[#F59E0B]/35 bg-[#F59E0B]/10 text-[#F59E0B]">
              Estimated Values · Sample Fictional Pricing
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink-primary">
            API Spend &amp; Growth Projection Workbench
          </h1>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-[#10B981]/35 bg-[#10B981]/10 px-4 py-2 text-xs">
          <TrendingDown className="h-4 w-4 text-[#10B981]" />
          <span className="text-ink-secondary">Est. Annual Savings:</span>
          <strong className="font-mono text-[#10B981] text-sm">
            {formatCurrency(analysis.potentialAnnualSavings)}
          </strong>
        </div>
      </div>

      {/* Transparency Banner */}
      <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-elevated/40 px-4 py-3 text-xs text-ink-secondary">
        <Info className="h-4 w-4 text-accent-cyan shrink-0 mt-0.5" />
        <span>
          Demo comparisons use <strong className="text-ink-primary">fictional sample provider tiers</strong> (PayFlow, ClearPay, LedgerCore) so no real third-party pricing is fabricated. Toggle <strong>Enter Custom Pricing</strong> below to model your own verified contract rates.
        </span>
      </div>

      {/* Main Split: Left Calculator Controls (4 cols) + Right Charts & Summary (8 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Controls Panel */}
        <div className="xl:col-span-4 rounded-2xl border border-border bg-surface p-5 space-y-5">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <Calculator className="h-4 w-4 text-accent-violet" />
              <h2 className="text-sm font-semibold">Usage &amp; Pricing Inputs</h2>
            </div>
            <label className="inline-flex items-center gap-1.5 text-[11px] font-mono text-ink-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={useCustomPricing}
                onChange={(e) => setUseCustomPricing(e.target.checked)}
                className="accent-accent-violet"
              />
              Custom Pricing
            </label>
          </div>

          {!useCustomPricing ? (
            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1.5">
                Current API Provider (Sample Tier)
              </label>
              <select
                value={selectedProviderId}
                onChange={(e) => setSelectedProviderId(e.target.value)}
                className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-xs text-ink-primary focus:border-accent-violet focus:outline-none"
              >
                {SAMPLE_COST_PROVIDERS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-[11px] text-ink-muted">{currentProvider.notes}</p>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-ink-secondary mb-1">
                  Provider Name
                </label>
                <input
                  type="text"
                  value={customProviderName}
                  onChange={(e) => setCustomProviderName(e.target.value)}
                  className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-xs text-ink-primary"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-ink-secondary mb-1">
                    Base Fee ($/mo)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={customBaseFee}
                    onChange={(e) => setCustomBaseFee(Math.max(0, Number(e.target.value)))}
                    className="w-full rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-xs text-ink-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink-secondary mb-1">
                    Rate ($ / 1k req)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={0.05}
                    value={customPerThousand}
                    onChange={(e) => setCustomPerThousand(Math.max(0, Number(e.target.value)))}
                    className="w-full rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-xs text-ink-primary"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Monthly Requests */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label className="font-medium text-ink-secondary">Monthly API Requests</label>
              <span className="font-mono font-semibold text-accent-cyan">
                {monthlyRequests.toLocaleString()}
              </span>
            </div>
            <input
              type="range"
              min={25_000}
              max={2_000_000}
              step={25_000}
              value={monthlyRequests}
              onChange={(e) => setMonthlyRequests(Number(e.target.value))}
              className="w-full accent-accent-violet"
            />
            <div className="flex justify-between font-mono text-[10px] text-ink-muted mt-1">
              <span>25k</span>
              <span>500k</span>
              <span>1M</span>
              <span>2M</span>
            </div>
          </div>

          {/* Expected Monthly Growth */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label className="font-medium text-ink-secondary">Expected Monthly Growth</label>
              <span className="font-mono font-semibold text-accent-violet">
                +{monthlyGrowthPct}% / mo
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={25}
              step={1}
              value={monthlyGrowthPct}
              onChange={(e) => setMonthlyGrowthPct(Number(e.target.value))}
              className="w-full accent-accent-cyan"
            />
            <div className="flex justify-between font-mono text-[10px] text-ink-muted mt-1">
              <span>0% Flat</span>
              <span>10% Steady</span>
              <span>25% Hypergrowth</span>
            </div>
          </div>

          {/* Compact Output Ledger */}
          <div className="rounded-xl border border-border bg-surface-elevated/50 p-3.5 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-ink-muted">Month 1 Estimated Cost</span>
              <span className="font-mono font-semibold text-ink-primary">
                {formatCurrency(analysis.currentMonthly)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">Month 12 Projected Cost</span>
              <span className="font-mono font-semibold text-[#F59E0B]">
                {formatCurrency(analysis.projectedMonth12)}
              </span>
            </div>
            <div className="flex justify-between border-t border-border pt-2">
              <span className="font-medium text-ink-primary">12-Month Projected Total</span>
              <span className="font-mono font-bold text-ink-primary">
                {formatCurrency(analysis.annualCurrent)}
              </span>
            </div>
          </div>
        </div>

        {/* Right Visualizations */}
        <div className="xl:col-span-8 space-y-5">
          {/* 12-Month Compounding Curve */}
          <div className="rounded-2xl border border-border bg-surface p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-sm font-semibold text-ink-primary">
                  12-Month Projected API Spend Curve (Estimated)
                </h2>
                <p className="text-xs text-ink-muted">
                  Month 12 traffic reaches {formatCompactNumber(analysis.months[11].requests)} req/mo at +{monthlyGrowthPct}% compound growth.
                </p>
              </div>
              <span className="font-mono text-[11px] text-ink-muted">USD / Month</span>
            </div>

            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analysis.months}>
                  <defs>
                    <linearGradient id="currFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#FB7185" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#FB7185" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="optFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis dataKey="month" stroke={axisColor} fontSize={11} />
                  <YAxis stroke={axisColor} fontSize={11} tickFormatter={(v) => `$${v}`} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: theme === "dark" ? "#121620" : "#FFFFFF",
                      borderColor: gridStroke,
                      borderRadius: "10px",
                      fontSize: "12px",
                    }}
                    formatter={(val: number) => formatCurrency(val)}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Area
                    type="monotone"
                    dataKey="current"
                    name={`Current (${currentProvider.name.split(" ")[0]})`}
                    stroke="#FB7185"
                    strokeWidth={2}
                    fill="url(#currFill)"
                  />
                  <Area
                    type="monotone"
                    dataKey="recommended"
                    name="PayFlow v2 (Sample)"
                    stroke="#10B981"
                    strokeWidth={2}
                    fill="url(#optFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Annual Cost Comparison Bar + Recommendation Table */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 rounded-2xl border border-border bg-surface p-5">
              <h3 className="text-sm font-semibold text-ink-primary mb-3">
                Annual Cost Comparison (Sample Tiers)
              </h3>
              <div className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analysis.providerComparisons.map((p) => ({
                      name: p.name.split(" ")[0] + (p.id.includes("v1") ? " v1" : p.id.includes("v2") ? " v2" : ""),
                      annual: p.annualCost,
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                    <XAxis dataKey="name" stroke={axisColor} fontSize={11} />
                    <YAxis stroke={axisColor} fontSize={11} tickFormatter={(v) => `$${Math.round(v / 1000)}k`} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: theme === "dark" ? "#121620" : "#FFFFFF",
                        borderColor: gridStroke,
                        borderRadius: "10px",
                        fontSize: "12px",
                      }}
                      formatter={(val: number) => formatCurrency(val)}
                    />
                    <Bar dataKey="annual" name="Est. Annual Spend" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-6 rounded-2xl border border-border bg-surface p-5 space-y-2.5">
              <h3 className="text-sm font-semibold text-ink-primary">
                Estimated Provider Options
              </h3>
              {analysis.providerComparisons.map((opt, idx) => (
                <div
                  key={opt.id}
                  className={cn(
                    "rounded-xl border p-3 text-xs flex items-center justify-between gap-3",
                    idx === 0
                      ? "border-[#10B981]/50 bg-[#10B981]/8"
                      : "border-border bg-surface-elevated/35"
                  )}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 font-semibold text-ink-primary">
                      {idx === 0 && <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981] shrink-0" />}
                      <span className="truncate">{opt.name}</span>
                    </div>
                    <div className="font-mono text-[10px] text-ink-muted mt-0.5">
                      Est. {formatCurrency(opt.month1Cost)}/mo · {opt.latencyMs}ms p95 · SLA {opt.sla}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono font-semibold text-ink-primary">
                      {formatCurrency(opt.annualCost)}/yr
                    </div>
                    {opt.annualSavings > 0 ? (
                      <div className="font-mono text-[10px] text-[#10B981]">
                        Save {formatCurrency(opt.annualSavings)}
                      </div>
                    ) : (
                      <div className="font-mono text-[10px] text-ink-muted">Baseline</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

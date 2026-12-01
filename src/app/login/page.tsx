"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Play,
  Info,
  Mail,
  Lock,
  ShieldCheck,
  ArrowLeft,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";

export default function LoginPage() {
  const router = useRouter();
  const loadNextDemoWorkspace = useWorkspaceStore((s) => s.loadNextDemoWorkspace);
  const setSession = useWorkspaceStore((s) => s.setSession);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleLocalLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      setError("Enter a valid email address to start a local session.");
      return;
    }
    if (password.trim().length < 4) {
      setError("Enter at least 4 characters (stored only in memory for this local preview).");
      return;
    }
    setError(null);
    const displayName = email.split("@")[0].replace(/[^a-zA-Z0-9 ]/g, " ");
    setSession("local-session", email.trim(), displayName || "Developer");
    router.push("/workspace");
  };

  const handleContinueDemo = () => {
    loadNextDemoWorkspace();
    router.push("/workspace/migration-studio");
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-canvas text-ink-primary">
      {/* LEFT SIDE: Animated Developer API Connection Visualization */}
      <div className="lg:col-span-7 relative overflow-hidden border-b lg:border-b-0 lg:border-r border-border bg-surface flex flex-col justify-between p-6 sm:p-10">
        <div className="absolute inset-0 bg-tech-grid opacity-80 pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between">
          <Link href="/">
            <BrandLogo />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-ink-muted hover:text-ink-primary transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
          </Link>
        </div>

        {/* Center Animated API Graph Canvas */}
        <div className="relative z-10 my-10">
          <div className="max-w-lg mb-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-border-strong bg-canvas/80 px-3 py-1 text-[11px] font-mono text-accent-cyan mb-4">
              <span className="h-1.5 w-1.5 rounded-full bg-accent-cyan animate-pulse" />
              API DEPENDENCY TELEMETRY
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight leading-tight">
              Build Without Breaking.
            </h1>
            <p className="mt-3 text-sm sm:text-base text-ink-secondary leading-relaxed">
              Trace every external API contract, score breaking changes before deploy, and execute verified migrations in a single developer workspace.
            </p>
          </div>

          <div className="rounded-2xl border border-border-strong bg-canvas/90 p-5 shadow-xl">
            <svg viewBox="0 0 540 210" className="w-full h-[195px]">
              {/* Animated Connection Paths */}
              {[
                { x1: 118, y1: 105, x2: 230, y2: 45, color: "#8B5CF6" },
                { x1: 118, y1: 105, x2: 230, y2: 105, color: "#22D3EE" },
                { x1: 118, y1: 105, x2: 230, y2: 165, color: "#FB7185" },
                { x1: 334, y1: 45, x2: 422, y2: 75, color: "#10B981" },
                { x1: 334, y1: 105, x2: 422, y2: 75, color: "#22D3EE" },
                { x1: 334, y1: 165, x2: 422, y2: 145, color: "#8B5CF6" },
              ].map((edge, idx) => (
                <g key={idx}>
                  <path
                    d={`M ${edge.x1} ${edge.y1} C ${(edge.x1 + edge.x2) / 2} ${edge.y1}, ${(edge.x1 + edge.x2) / 2} ${edge.y2}, ${edge.x2} ${edge.y2}`}
                    fill="none"
                    stroke={edge.color}
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                    opacity="0.65"
                  />
                  <motion.circle
                    r="3.2"
                    fill={edge.color}
                    animate={{
                      cx: [edge.x1, (edge.x1 + edge.x2) / 2, edge.x2],
                      cy: [edge.y1, (edge.y1 + edge.y2) / 2, edge.y2],
                    }}
                    transition={{
                      duration: 2.1 + idx * 0.25,
                      repeat: Infinity,
                      ease: "linear",
                    }}
                  />
                </g>
              ))}

              {/* Gateway Node */}
              <rect x="14" y="76" width="104" height="58" rx="10" className="fill-surface stroke-accent-violet" strokeWidth="1.5" />
              <text x="28" y="102" className="fill-ink-primary text-[11px] font-semibold">API Guardian</text>
              <text x="28" y="120" className="fill-ink-muted text-[9.5px] font-mono">AST + Rules</text>

              {/* Middle Nodes */}
              {[
                { y: 24, label: "Dependency X-Ray", sub: "14 refs", col: "#8B5CF6" },
                { y: 84, label: "Risk Radar", sub: "Score 78", col: "#22D3EE" },
                { y: 144, label: "PayFlow v1→v2", sub: "6 files", col: "#FB7185" },
              ].map((n) => (
                <g key={n.label}>
                  <rect x="230" y={n.y} width="104" height="42" rx="8" className="fill-surface-elevated stroke-border-strong" />
                  <circle cx="242" cy={n.y + 16} r="3" fill={n.col} />
                  <text x="250" y={n.y + 19} className="fill-ink-primary text-[9.5px] font-semibold">{n.label}</text>
                  <text x="242" y={n.y + 33} className="fill-ink-muted text-[9px] font-mono">{n.sub}</text>
                </g>
              ))}

              {/* Output Verified Nodes */}
              <rect x="422" y="52" width="104" height="46" rx="9" className="fill-surface stroke-[#10B981]" strokeWidth="1.4" />
              <text x="436" y="73" className="fill-ink-primary text-[10px] font-semibold">Verified Diff</text>
              <text x="436" y="88" className="fill-[#10B981] text-[9px] font-mono">100% Checked</text>

              <rect x="422" y="122" width="104" height="46" rx="9" className="fill-surface stroke-accent-cyan" strokeWidth="1.4" />
              <text x="436" y="143" className="fill-ink-primary text-[10px] font-semibold">Safe Export</text>
              <text x="436" y="158" className="fill-accent-cyan text-[9px] font-mono">ZIP / Gated PR</text>
            </svg>
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-ink-muted">
          <span>Predict Breakage. Migrate Smarter. Deploy Safer.</span>
          <span className="inline-flex items-center gap-1.5 text-[#10B981]">
            <ShieldCheck className="h-3.5 w-3.5" /> Zero mandatory external API keys
          </span>
        </div>
      </div>

      {/* RIGHT SIDE: Login Form + Instant Demo Entry */}
      <div className="lg:col-span-5 flex flex-col justify-between p-6 sm:p-10">
        <div className="flex justify-end">
          <ThemeToggle />
        </div>

        <div className="w-full max-w-md mx-auto my-auto py-8">
          <div className="mb-7">
            <h2 className="text-2xl font-semibold tracking-tight text-ink-primary">
              Enter API Guardian
            </h2>
            <p className="mt-1.5 text-sm text-ink-secondary">
              Jump straight into the interactive Demo Workspace or open a local preview session.
            </p>
          </div>

          {/* Primary Instant Demo Access Card */}
          <div className="rounded-xl border border-accent-violet/40 bg-accent-violet/8 p-4 mb-6">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-ink-primary">Instant Demo Workspace</span>
              <span className="rounded px-1.5 py-0.5 text-[10px] font-mono uppercase bg-accent-cyan/15 text-accent-cyan">
                No Login Required
              </span>
            </div>
            <p className="text-xs text-ink-secondary leading-relaxed mb-3.5">
              Preloaded with the <span className="font-mono text-ink-primary">nexcart-commerce-web</span> e-commerce codebase using Payment API v1 → v2 migration rules.
            </p>
            <button
              type="button"
              onClick={handleContinueDemo}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-accent-violet hover:bg-accent-violet/90 text-white px-4 py-2.5 text-sm font-semibold transition-colors"
            >
              <Play className="h-4 w-4 fill-current" />
              Continue with Demo Workspace
            </button>
          </div>

          <div className="relative my-6 flex items-center">
            <div className="flex-1 border-t border-border" />
            <span className="px-3 text-[11px] font-mono uppercase text-ink-muted">
              or local session entry
            </span>
            <div className="flex-1 border-t border-border" />
          </div>

          {/* Honest Authentication Transparency Notice */}
          <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-[#F59E0B]/30 bg-[#F59E0B]/8 p-3 text-xs text-ink-secondary">
            <Info className="h-4 w-4 text-[#F59E0B] shrink-0 mt-0.5" />
            <span>
              <strong className="text-ink-primary">Preview Notice:</strong> Real backend authentication (OAuth / SSO) is not yet enabled in this local build. Submitting this form creates a local in-memory session only — distinct from production authentication.
            </span>
          </div>

          <form onSubmit={handleLocalLogin} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-xs font-medium text-ink-secondary mb-1.5">
                Developer Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@company.dev"
                  className="w-full rounded-lg border border-border bg-surface pl-9 pr-3 py-2.5 text-sm text-ink-primary placeholder:text-ink-muted focus:border-accent-violet focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-medium text-ink-secondary mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-border bg-surface pl-9 pr-3 py-2.5 text-sm text-ink-primary placeholder:text-ink-muted focus:border-accent-violet focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-[#FB7185]/40 bg-[#FB7185]/10 px-3 py-2 text-xs text-[#FB7185]">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface hover:bg-surface-elevated text-ink-primary px-4 py-2.5 text-sm font-semibold transition-colors"
            >
              Login (Local Session)
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        <div className="text-center text-[11px] font-mono text-ink-muted">
          Demo access &amp; local sessions keep all uploaded files strictly on your machine.
        </div>
      </div>
    </div>
  );
}

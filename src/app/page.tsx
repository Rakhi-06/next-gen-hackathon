"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Play,
  Terminal,
  ShieldCheck,
  Lock,
  GitBranch,
  Layers,
  Code2,
  CheckCircle2,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { HeroWorkspacePreview } from "@/components/landing/HeroWorkspacePreview";
import { FeatureShowcase } from "@/components/landing/FeatureShowcase";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";

const PIPELINE_STEPS = [
  { num: "01", name: "Import", desc: "Paste code, drag-drop files, upload a ZIP archive, or optionally link GitHub." },
  { num: "02", name: "Analyze", desc: "Static scanner extracts API providers, endpoints, auth headers, and module links." },
  { num: "03", name: "Risk Score", desc: "Deterministic 0–100 score across breaking changes, schema diffs, and test gaps." },
  { num: "04", name: "Migrate", desc: "Extensible migration engine transforms deprecated calls with line explanations." },
  { num: "05", name: "Validate", desc: "Runs real deterministic static & delimiter checks — zero fabricated test results." },
  { num: "06", name: "Review Diff", desc: "Inspect side-by-side Monaco Editor diffs and accept or reject changes per file." },
  { num: "07", name: "Export / PR", desc: "Download migrated ZIP + Markdown report, or review gated GitHub PR workflow." },
];

export default function LandingPage() {
  const router = useRouter();
  const loadNextDemoWorkspace = useWorkspaceStore((s) => s.loadNextDemoWorkspace);

  const handleTryDemo = () => {
    loadNextDemoWorkspace();
    router.push("/workspace/migration-studio");
  };

  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-border bg-canvas/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="focus:outline-none">
            <BrandLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-ink-secondary">
            <a href="#product" className="hover:text-ink-primary transition-colors">
              Product
            </a>
            <a href="#features" className="hover:text-ink-primary transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-ink-primary transition-colors">
              How It Works
            </a>
            <a href="#documentation" className="hover:text-ink-primary transition-colors">
              Documentation
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center rounded-lg border border-border hover:border-border-strong bg-surface px-3.5 py-1.5 text-xs font-medium text-ink-primary transition-colors"
            >
              Login
            </Link>
            <button
              type="button"
              onClick={handleTryDemo}
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent-violet hover:bg-accent-violet/90 text-white px-3.5 py-1.5 text-xs font-semibold transition-colors"
            >
              <Play className="h-3 w-3 fill-current" />
              Try Live Demo
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="product" className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0 bg-tech-grid opacity-70 pointer-events-none" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-14 pb-20 sm:pt-20 sm:pb-24">
          <div className="max-w-3xl">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="inline-flex items-center gap-2 rounded-full border border-border-strong bg-surface px-3 py-1 text-[11px] font-mono text-ink-secondary mb-6"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
              <span>API GUARDIAN · PREDICT BREAKAGE. MIGRATE SMARTER. DEPLOY SAFER.</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.38, delay: 0.05 }}
              className="text-4xl sm:text-5xl lg:text-[56px] font-semibold tracking-tight leading-[1.06] text-ink-primary"
            >
              Your APIs Evolve.
              <br />
              <span className="bg-gradient-to-r from-accent-violet via-accent-violet to-accent-cyan bg-clip-text text-transparent">
                Your Code Shouldn&apos;t Break.
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.38, delay: 0.12 }}
              className="mt-5 text-base sm:text-lg text-ink-secondary max-w-2xl leading-relaxed"
            >
              An intelligent workspace that detects API risks, maps dependencies, automates
              migrations, and helps developers ship safer integrations.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.38, delay: 0.18 }}
              className="mt-8 flex flex-wrap items-center gap-3"
            >
              <Link
                href="/workspace"
                className="inline-flex items-center gap-2 rounded-xl bg-accent-violet hover:bg-accent-violet/90 text-white px-5 py-3 text-sm font-semibold transition-colors shadow-sm"
              >
                Launch Workspace
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={handleTryDemo}
                className="inline-flex items-center gap-2 rounded-xl border border-border-strong bg-surface hover:bg-surface-elevated text-ink-primary px-5 py-3 text-sm font-semibold transition-colors"
              >
                <Play className="h-4 w-4 text-accent-cyan" />
                Explore Live Demo
              </button>
              <span className="text-xs font-mono text-ink-muted ml-1">
                No API keys or GitHub required
              </span>
            </motion.div>
          </div>

          {/* Interactive Live Developer Workspace Preview */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.22 }}
            className="mt-12"
          >
            <HeroWorkspacePreview />
          </motion.div>
        </div>
      </section>

      {/* Product Showcase: Five Major Features */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 py-20 sm:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <div className="text-xs font-mono uppercase tracking-[0.16em] text-accent-violet mb-2">
              Five Core Intelligence Engines
            </div>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink-primary">
              Built like an IDE. Engineered for API lifecycle safety.
            </h2>
          </div>
          <p className="text-sm text-ink-secondary max-w-md">
            Inspect each module below — then launch the live interactive workspace with preloaded e-commerce migration telemetry.
          </p>
        </div>

        <FeatureShowcase />
      </section>

      {/* How It Works — 7-Stage Non-Blocking Pipeline */}
      <section id="how-it-works" className="border-y border-border bg-surface/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-20 sm:py-24">
          <div className="max-w-2xl mb-12">
            <div className="text-xs font-mono uppercase tracking-[0.16em] text-accent-cyan mb-2">
              Migration Studio Pipeline
            </div>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink-primary">
              Seven deterministic stages. Zero blind rewrites.
            </h2>
            <p className="mt-3 text-sm text-ink-secondary leading-relaxed">
              Inspect earlier analysis results while migration executes independently in the background. Every file change is diffed, deterministically checked, and explicitly approved before export.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
            {PIPELINE_STEPS.map((st, idx) => (
              <motion.div
                key={st.num}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.25, delay: idx * 0.04 }}
                className="rounded-xl border border-border bg-surface p-4 flex flex-col justify-between hover:border-accent-violet/45 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-accent-violet">
                      {st.num}
                    </span>
                    <span className="h-1.5 w-1.5 rounded-full bg-accent-cyan/70" />
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-ink-primary">{st.name}</h3>
                  <p className="mt-1.5 text-xs text-ink-secondary leading-relaxed">{st.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Documentation & Architecture Quickstart */}
      <section id="documentation" className="max-w-7xl mx-auto px-4 sm:px-6 py-20 sm:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-4">
            <div className="text-xs font-mono uppercase tracking-[0.16em] text-accent-violet">
              Architecture & Security
            </div>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink-primary">
              Private by default. Extensible by design.
            </h2>
            <p className="text-sm text-ink-secondary leading-relaxed">
              API Guardian runs completely locally without mandatory cloud API keys or GitHub OAuth. Uploaded code is never executed on the server and never sent to third-party AI services without explicit configuration.
            </p>

            <div className="space-y-3 pt-2">
              {[
                { icon: Lock, title: "Local-First Static Analysis", text: "Safe ZIP extraction with zip-slip & size caps; zero arbitrary code execution." },
                { icon: Layers, title: "Pluggable MigrationEngineProvider", text: "Ships with deterministic Payment API v1 → v2 rules; connect server-side AI keys later." },
                { icon: GitBranch, title: "Approval-Gated GitHub Integration", text: "Optional PR workflow that requires explicit confirmation and disables writes when unconfigured." },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-accent-cyan">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-ink-primary">{item.title}</div>
                      <p className="text-xs text-ink-secondary mt-0.5">{item.text}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-border-strong bg-surface overflow-hidden">
            <div className="flex items-center justify-between border-b border-border bg-surface-elevated/60 px-4 py-2.5 text-xs font-mono text-ink-muted">
              <span className="inline-flex items-center gap-2">
                <Code2 className="h-3.5 w-3.5 text-accent-violet" />
                src/lib/migration-engine.ts
              </span>
              <span>Provider Interface</span>
            </div>
            <pre className="p-5 font-mono text-xs leading-6 overflow-x-auto text-ink-secondary">
              <code>{`export interface MigrationEngineProvider {
  readonly id: string;
  readonly name: string;
  readonly mode: "deterministic-demo" | "ai-provider";
  isConfigured(): boolean;
  migrate(
    files: ProjectFile[],
    options?: { targetMigration?: string }
  ): Promise<MigrationSummary>;
}

// Local deterministic demo works out of the box:
//   OLD: payment.createCharge({ amount: 1000, currency: "INR" })
//   NEW: payment.createPayment({ amount: 1000, currency: "INR" })`}</code>
            </pre>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface-elevated/40 px-5 py-3 text-xs">
              <span className="inline-flex items-center gap-1.5 text-[#10B981] font-mono">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Ready locally — zero external keys needed
              </span>
              <button
                type="button"
                onClick={handleTryDemo}
                className="inline-flex items-center gap-1.5 font-semibold text-accent-violet hover:underline"
              >
                Test Demo Migration Now <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-surface/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ink-muted">
          <div className="flex items-center gap-3">
            <BrandLogo />
            <span className="hidden sm:inline text-border-strong">|</span>
            <span className="hidden sm:inline font-mono">Predict Breakage. Migrate Smarter. Deploy Safer.</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/login" className="hover:text-ink-primary transition-colors">
              Login / Demo
            </Link>
            <Link href="/workspace" className="hover:text-ink-primary transition-colors">
              Workspace
            </Link>
            <Link href="/workspace/migration-studio" className="hover:text-ink-primary transition-colors">
              Migration Studio
            </Link>
            <span className="inline-flex items-center gap-1 font-mono text-ink-secondary">
              <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" /> Local-First
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

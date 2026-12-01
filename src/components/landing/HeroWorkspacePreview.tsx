"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileCode2,
  AlertTriangle,
  CheckCircle2,
  GitCompare,
  Cpu,
  ShieldAlert,
  Play,
  Pause,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface PreviewFile {
  id: string;
  name: string;
  module: string;
  risk: string;
  lines: Array<{
    num: number;
    kind: "context" | "removed" | "added";
    before: string;
    after: string;
  }>;
}

const PREVIEW_FILES: PreviewFile[] = [
  {
    id: "checkout",
    name: "processCheckout.ts",
    module: "Checkout",
    risk: "Breaking · 3 rules",
    lines: [
      { num: 12, kind: "context", before: "export async function processCheckout(input: CheckoutInput) {", after: "export async function processCheckout(input: CheckoutInput) {" },
      { num: 13, kind: "removed", before: "  const response = await payment.createCharge({", after: "  const response = await payment.createPayment({" },
      { num: 14, kind: "context", before: "    amount: input.amount,", after: "    amount: input.amount," },
      { num: 15, kind: "context", before: "    currency: input.currency,", after: "    currency: input.currency," },
      { num: 16, kind: "removed", before: "    source_token: input.cardToken,", after: "    payment_method_token: input.cardToken," },
      { num: 17, kind: "removed", before: "    customer_ref: input.customerId,", after: "    customer_id: input.customerId," },
      { num: 18, kind: "context", before: "  });", after: "  });" },
      { num: 20, kind: "removed", before: "  return { id: response.charge_id, total: response.amount_charged };", after: "  return { id: response.payment_id, total: response.amount_captured };" },
    ],
  },
  {
    id: "webhook",
    name: "paymentWebhook.ts",
    module: "Webhooks",
    risk: "Security · SHA-256",
    lines: [
      { num: 11, kind: "context", before: "export function verifyWebhookSignature(raw: string, sig: string, secret: string) {", after: "export function verifyWebhookSignature(raw: string, sig: string, secret: string) {" },
      { num: 12, kind: "removed", before: '  const expected = crypto.createHmac("sha1", secret).update(raw).digest("hex");', after: '  const expected = crypto.createHmac("sha256", secret).update(raw).digest("hex");' },
      { num: 13, kind: "context", before: "  return expected === sig;", after: "  return expected === sig;" },
      { num: 14, kind: "context", before: "}", after: "}" },
      { num: 17, kind: "removed", before: '  case "charge.succeeded":', after: '  case "payment.captured":' },
      { num: 18, kind: "removed", before: "    return { action: 'fulfill_order', id: event.data.charge_id };", after: "    return { action: 'fulfill_order', id: event.data.payment_id };" },
    ],
  },
  {
    id: "client",
    name: "paymentClient.ts",
    module: "Payment Client",
    risk: "Auth · Bearer",
    lines: [
      { num: 2, kind: "removed", before: 'import { PaymentSDK } from "@payflow/sdk-v1";', after: 'import { PaymentSDK } from "@payflow/sdk-v2";' },
      { num: 4, kind: "removed", before: 'export const PAYFLOW_API_BASE = "https://api.payflow.dev/v1";', after: 'export const PAYFLOW_API_BASE = "https://api.payflow.dev/v2";' },
      { num: 6, kind: "context", before: "export const payment = new PaymentSDK({", after: "export const payment = new PaymentSDK({" },
      { num: 7, kind: "context", before: "  baseUrl: PAYFLOW_API_BASE,", after: "  baseUrl: PAYFLOW_API_BASE," },
      { num: 8, kind: "removed", before: '  api_key: process.env.PAYFLOW_API_KEY || "",', after: '  bearerToken: process.env.PAYFLOW_API_KEY || "",' },
      { num: 9, kind: "context", before: "});", after: "});" },
    ],
  },
];

export function HeroWorkspacePreview() {
  const [activeFileId, setActiveFileId] = useState("checkout");
  const [viewMode, setViewMode] = useState<"diff" | "before" | "after">("diff");
  const [progress, setProgress] = useState(68);
  const [autoPlay, setAutoPlay] = useState(true);
  const [highlightedLine, setHighlightedLine] = useState(13);

  const activeFile = PREVIEW_FILES.find((f) => f.id === activeFileId) || PREVIEW_FILES[0];

  useEffect(() => {
    if (!autoPlay) return;
    const timer = setInterval(() => {
      setProgress((prev) => (prev >= 100 ? 34 : prev + 6));
      setHighlightedLine((prev) => {
        const changed = activeFile.lines.filter((l) => l.kind !== "context");
        if (!changed.length) return prev;
        const idx = changed.findIndex((l) => l.num === prev);
        return changed[(idx + 1) % changed.length].num;
      });
    }, 2100);
    return () => clearInterval(timer);
  }, [autoPlay, activeFile]);

  return (
    <div className="relative rounded-2xl border border-border-strong bg-surface shadow-2xl overflow-hidden">
      {/* Subtle Top Accent Hairline */}
      <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-accent-violet to-accent-cyan opacity-80" />

      {/* Window Title Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-elevated/80 px-4 py-2.5">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#FB7185]/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]/80" />
          </div>
          <span className="font-mono text-[11px] text-ink-secondary">
            api-guardian://nexcart-commerce-web/migration-studio
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-border bg-surface p-0.5 text-[11px] font-mono">
            {(["before", "diff", "after"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={cn(
                  "rounded-md px-2.5 py-1 capitalize transition-colors",
                  viewMode === mode
                    ? "bg-accent-violet text-white"
                    : "text-ink-muted hover:text-ink-primary"
                )}
              >
                {mode === "diff" ? "Diff" : mode === "before" ? "v1 Old" : "v2 New"}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setAutoPlay((v) => !v)}
            title={autoPlay ? "Pause live simulation" : "Resume live simulation"}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-surface text-ink-muted hover:text-ink-primary"
          >
            {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Interactive Mini Workflow Bar */}
      <div className="flex items-center justify-between gap-4 border-b border-border bg-surface px-4 py-2 overflow-x-auto">
        <div className="flex items-center gap-2 text-[11px] font-mono whitespace-nowrap">
          {[
            { n: "01", label: "Import", done: true },
            { n: "02", label: "Analyze", done: true },
            { n: "03", label: "Risk (78)", done: true },
            { n: "04", label: "Migrate", active: true },
            { n: "05", label: "Validate", done: false },
          ].map((st, idx) => (
            <div key={st.n} className="flex items-center gap-2">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 border",
                  st.active
                    ? "border-accent-violet/50 bg-accent-violet/15 text-accent-violet"
                    : st.done
                    ? "border-[#10B981]/30 bg-[#10B981]/10 text-[#10B981]"
                    : "border-border text-ink-muted"
                )}
              >
                {st.done ? (
                  <CheckCircle2 className="h-3 w-3" />
                ) : st.active ? (
                  <span className="h-1.5 w-1.5 rounded-full bg-accent-cyan animate-pulse" />
                ) : null}
                <span>
                  {st.n} {st.label}
                </span>
              </span>
              {idx < 4 && <span className="w-3 h-[1px] bg-border-strong" />}
            </div>
          ))}
        </div>

        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <span className="text-[11px] font-mono text-accent-cyan">
            Migrating · {progress}%
          </span>
          <div className="w-24 h-1.5 rounded-full bg-surface-elevated overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-accent-violet to-accent-cyan"
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.4 }}
            />
          </div>
        </div>
      </div>

      {/* Split Workspace Body */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Code Editor & File Tabs */}
        <div className="lg:col-span-7 border-b lg:border-b-0 lg:border-r border-border flex flex-col">
          {/* File Tabs */}
          <div className="flex items-center gap-1 border-b border-border bg-surface-elevated/40 px-3 pt-2 overflow-x-auto">
            {PREVIEW_FILES.map((file) => (
              <button
                key={file.id}
                type="button"
                onClick={() => setActiveFileId(file.id)}
                className={cn(
                  "flex items-center gap-1.5 rounded-t-lg px-3 py-1.5 text-xs font-mono border-t border-x transition-colors whitespace-nowrap",
                  activeFileId === file.id
                    ? "bg-surface border-border text-ink-primary -mb-[1px]"
                    : "border-transparent text-ink-muted hover:text-ink-primary"
                )}
              >
                <FileCode2 className="h-3.5 w-3.5 text-accent-violet" />
                <span>{file.name}</span>
              </button>
            ))}
          </div>

          {/* Code Lines */}
          <div className="p-4 font-mono text-[12px] leading-6 overflow-x-auto bg-canvas/50 flex-1">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${activeFileId}-${viewMode}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
                className="space-y-0.5 min-w-[440px]"
              >
                {activeFile.lines.map((line) => {
                  const isFocused = line.num === highlightedLine;
                  if (viewMode === "before") {
                    return (
                      <div
                        key={line.num}
                        className={cn(
                          "flex items-center gap-3 rounded px-2 py-0.5",
                          line.kind !== "context" && "bg-[#FB7185]/10",
                          isFocused && "ring-1 ring-[#FB7185]/40"
                        )}
                      >
                        <span className="w-6 text-right text-ink-muted select-none">{line.num}</span>
                        <span className="text-ink-primary whitespace-pre">{line.before}</span>
                      </div>
                    );
                  }
                  if (viewMode === "after") {
                    return (
                      <div
                        key={line.num}
                        className={cn(
                          "flex items-center gap-3 rounded px-2 py-0.5",
                          line.kind !== "context" && "bg-[#10B981]/10",
                          isFocused && "ring-1 ring-[#10B981]/40"
                        )}
                      >
                        <span className="w-6 text-right text-ink-muted select-none">{line.num}</span>
                        <span className="text-ink-primary whitespace-pre">{line.after}</span>
                      </div>
                    );
                  }

                  // Diff mode
                  if (line.kind === "context") {
                    return (
                      <div key={line.num} className="flex items-center gap-3 px-2 py-0.5 text-ink-secondary">
                        <span className="w-6 text-right text-ink-muted select-none">{line.num}</span>
                        <span className="w-3 select-none"> </span>
                        <span className="whitespace-pre">{line.before}</span>
                      </div>
                    );
                  }
                  return (
                    <div
                      key={line.num}
                      className={cn(
                        "rounded overflow-hidden my-0.5",
                        isFocused && "ring-1 ring-accent-cyan/50"
                      )}
                    >
                      <div className="flex items-center gap-3 px-2 py-0.5 bg-[#FB7185]/12 text-[#FB7185]">
                        <span className="w-6 text-right opacity-70 select-none">{line.num}</span>
                        <span className="w-3 font-bold select-none">-</span>
                        <span className="whitespace-pre">{line.before}</span>
                      </div>
                      <div className="flex items-center gap-3 px-2 py-0.5 bg-[#10B981]/12 text-[#10B981]">
                        <span className="w-6 text-right opacity-70 select-none">{line.num}</span>
                        <span className="w-3 font-bold select-none">+</span>
                        <span className="whitespace-pre">{line.after}</span>
                      </div>
                    </div>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="flex items-center justify-between border-t border-border bg-surface px-4 py-2 text-[11px] font-mono text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <GitCompare className="h-3.5 w-3.5 text-accent-violet" />
              {activeFile.module} · {activeFile.risk}
            </span>
            <span className="text-[#10B981]">Deterministic Rule Match</span>
          </div>
        </div>

        {/* Right: Live Dependency Connections & Risk Telemetry */}
        <div className="lg:col-span-5 bg-tech-grid p-4 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-ink-primary inline-flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5 text-accent-cyan" />
                Live Dependency Impact
              </span>
              <span className="rounded border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-2 py-0.5 font-mono text-[10px] text-[#F59E0B]">
                Risk 78/100 · High
              </span>
            </div>

            <svg viewBox="0 0 320 172" className="w-full h-[168px]">
              {/* Connection Paths */}
              {[
                { y: 28, id: "checkout", label: "Checkout" },
                { y: 76, id: "webhook", label: "Webhooks" },
                { y: 124, id: "client", label: "Payment Client" },
              ].map((node, i) => {
                const isSelected = activeFileId === node.id;
                return (
                  <g key={node.id}>
                    <path
                      d={`M 116 76 C 154 76, 158 ${node.y + 12}, 196 ${node.y + 12}`}
                      fill="none"
                      stroke={isSelected ? "#22D3EE" : "#8B5CF6"}
                      strokeWidth={isSelected ? "2" : "1.3"}
                      strokeDasharray="4 3"
                      opacity={isSelected ? 1 : 0.45}
                    />
                    <motion.circle
                      r="3"
                      fill={isSelected ? "#22D3EE" : "#FB7185"}
                      animate={{
                        cx: [116, 156, 196],
                        cy: [76, (76 + node.y + 12) / 2, node.y + 12],
                      }}
                      transition={{
                        duration: 1.9 + i * 0.35,
                        repeat: Infinity,
                        ease: "linear",
                      }}
                    />
                    <g
                      onClick={() => setActiveFileId(node.id)}
                      className="cursor-pointer"
                    >
                      <rect
                        x="196"
                        y={node.y - 3}
                        width="114"
                        height="30"
                        rx="7"
                        className="fill-surface"
                        stroke={isSelected ? "#22D3EE" : "rgba(139,92,246,0.45)"}
                        strokeWidth={isSelected ? "1.6" : "1"}
                      />
                      <circle cx="209" cy={node.y + 12} r="3" fill={isSelected ? "#22D3EE" : "#F59E0B"} />
                      <text x="218" y={node.y + 16} className="fill-ink-primary text-[10px] font-medium">
                        {node.label}
                      </text>
                    </g>
                  </g>
                );
              })}

              {/* Root API Node */}
              <rect
                x="8"
                y="50"
                width="108"
                height="52"
                rx="9"
                className="fill-surface stroke-[#FB7185]"
                strokeWidth="1.5"
              />
              <circle cx="22" cy="69" r="3.5" fill="#FB7185" />
              <text x="31" y="72" className="fill-ink-primary text-[10.5px] font-semibold">
                PayFlow v1
              </text>
              <text x="22" y="90" className="fill-ink-muted text-[9px] font-mono">
                /v1/charges
              </text>
            </svg>
          </div>

          {/* Live Risk Warnings Stack */}
          <div className="space-y-2">
            <div className="flex items-start gap-2.5 rounded-xl border border-[#FB7185]/30 bg-surface/95 p-2.5 text-xs">
              <ShieldAlert className="h-4 w-4 text-[#FB7185] shrink-0 mt-0.5" />
              <div>
                <div className="font-medium text-ink-primary">Removed Endpoint Detected</div>
                <div className="text-[11px] text-ink-secondary">
                  <code className="font-mono text-accent-cyan">createCharge()</code> remapped to{" "}
                  <code className="font-mono text-[#10B981]">createPayment()</code>
                </div>
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-xl border border-[#F59E0B]/30 bg-surface/95 p-2.5 text-xs">
              <AlertTriangle className="h-4 w-4 text-[#F59E0B] shrink-0 mt-0.5" />
              <div>
                <div className="font-medium text-ink-primary">Auth & Webhook Upgrade</div>
                <div className="text-[11px] text-ink-secondary">
                  X-API-Key → Bearer token · HMAC SHA-1 → SHA-256
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

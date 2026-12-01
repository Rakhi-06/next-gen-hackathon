"use client";

import Link from "next/link";
import {
  History,
  CheckCircle2,
  Clock,
  Wand2,
  ArrowDownRight,
  PackageCheck,
} from "lucide-react";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import { cn } from "@/lib/utils";

export default function MigrationHistoryPage() {
  const history = useWorkspaceStore((s) => s.history);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-ink-muted">
            <History className="h-3.5 w-3.5 text-accent-violet" />
            <span>Audit Trail · Migration History</span>
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink-primary">
            Completed &amp; Active Migrations
          </h1>
        </div>

        <Link
          href="/workspace/migration-studio"
          className="inline-flex items-center gap-2 rounded-xl bg-accent-violet hover:bg-accent-violet/90 text-white px-4 py-2 text-xs font-semibold"
        >
          <Wand2 className="h-3.5 w-3.5" /> Start New Migration
        </Link>
      </div>

      <div className="rounded-2xl border border-border bg-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-surface-elevated/40 font-mono text-[11px] uppercase text-ink-muted">
              <tr>
                <th className="px-5 py-3">Migration</th>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Risk Reduction</th>
                <th className="px-4 py-3">Validation</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {history.map((item) => (
                <tr key={item.id} className="hover:bg-surface-elevated/35 transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-ink-primary">{item.migrationTitle}</span>
                      {item.isSampleRecord && (
                        <span className="rounded border border-border bg-surface-elevated px-1.5 py-0.5 font-mono text-[9.5px] text-ink-muted">
                          SAMPLE
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[11px] text-ink-muted">{item.engineUsed}</div>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-ink-secondary">{item.projectName}</td>
                  <td className="px-4 py-3.5 font-mono">
                    <span className="inline-flex items-center gap-1 text-[#10B981]">
                      {item.riskBefore} → {item.riskAfter}
                      <ArrowDownRight className="h-3.5 w-3.5" />
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-ink-secondary">
                    {item.checksPassed}/{item.checksTotal} checks · {item.filesModified} files
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] uppercase",
                        item.status === "Exported"
                          ? "border-[#10B981]/40 bg-[#10B981]/12 text-[#10B981]"
                          : item.status === "Completed"
                          ? "border-accent-cyan/40 bg-accent-cyan/12 text-accent-cyan"
                          : "border-accent-violet/40 bg-accent-violet/12 text-accent-violet"
                      )}
                    >
                      {item.status === "Exported" ? (
                        <PackageCheck className="h-3 w-3" />
                      ) : item.status === "Completed" ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <Clock className="h-3 w-3" />
                      )}
                      {item.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-[11px] text-ink-muted whitespace-nowrap">
                    {item.timestamp}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

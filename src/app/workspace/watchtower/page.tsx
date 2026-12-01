"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Radar,
  Plus,
  Bell,
  Eye,
  EyeOff,
  FileText,
  Wand2,
  AlertTriangle,
  CheckCircle2,
  Clock,
  X,
  Info,
} from "lucide-react";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type { DeprecationEntry } from "@/types";
import { cn } from "@/lib/utils";

export default function DeprecationWatchtowerPage() {
  const deprecations = useWorkspaceStore((s) => s.deprecations);
  const toggleWatchApi = useWorkspaceStore((s) => s.toggleWatchApi);
  const addWatchApi = useWorkspaceStore((s) => s.addWatchApi);
  const notificationPrefs = useWorkspaceStore((s) => s.notificationPrefs);
  const updateNotificationPref = useWorkspaceStore((s) => s.updateNotificationPref);

  const [selectedEntry, setSelectedEntry] = useState<DeprecationEntry | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);

  const [newApiName, setNewApiName] = useState("");
  const [newProvider, setNewProvider] = useState("");
  const [newCurrentVer, setNewCurrentVer] = useState("v1.0");
  const [newRecVer, setNewRecVer] = useState("v2.0");
  const [newEosDate, setNewEosDate] = useState("2027-09-30");

  const handleAddWatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newApiName.trim()) return;
    addWatchApi({
      apiName: newApiName.trim(),
      provider: newProvider.trim() || "Custom Tracked API",
      currentVersion: newCurrentVer.trim() || "v1",
      recommendedVersion: newRecVer.trim() || "v2",
      status: "Sunset Scheduled",
      announcedDate: "Added manually",
      endOfSupportDate: newEosDate,
      daysRemaining: 300,
      isSampleData: false,
      affectedModules: ["Custom Module"],
      recommendedAction: `Review official changelog and plan upgrade to ${newRecVer}`,
      breakingChanges: ["Check official vendor release notes for breaking schema updates."],
      releaseNotes: ["User-added watchlist entry — verify against official provider changelog."],
      watched: true,
    });
    setNewApiName("");
    setNewProvider("");
    setAddModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-ink-muted">
            <Radar className="h-3.5 w-3.5 text-[#FB7185]" />
            <span>Feature 05 · API Deprecation Watchtower</span>
            <span className="rounded px-1.5 py-0.5 text-[10px] border border-[#F59E0B]/35 bg-[#F59E0B]/10 text-[#F59E0B]">
              Sample Announcements (Demo Mode)
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink-primary">
            API Lifecycle &amp; Sunset Timeline
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setAddModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-accent-violet hover:bg-accent-violet/90 text-white px-4 py-2 text-xs font-semibold transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add API to Watchlist
        </button>
      </div>

      {/* Transparency Note */}
      <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-elevated/40 px-4 py-3 text-xs text-ink-secondary">
        <Info className="h-4 w-4 text-accent-cyan shrink-0 mt-0.5" />
        <span>
          Demo entries use clearly labeled <strong className="text-ink-primary">sample deprecation announcements and end-of-support dates</strong>. For production projects, Watchtower tracks official provider changelogs and user-maintained watchlist entries rather than fabricating live third-party polling.
        </span>
      </div>

      {/* Main Split: Interactive Timeline (8 cols) + Notification Prefs & Quick Summary (4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8 space-y-3">
          {deprecations.map((entry) => {
            const isCritical = entry.status === "Deprecated";
            const isHealthy = entry.status === "Healthy";
            return (
              <div
                key={entry.id}
                className="relative rounded-2xl border border-border bg-surface p-5 overflow-hidden"
              >
                {/* Left Lifecycle Severity Bar */}
                <span
                  className={cn(
                    "absolute left-0 top-0 bottom-0 w-1",
                    isCritical
                      ? "bg-[#FB7185]"
                      : isHealthy
                      ? "bg-[#10B981]"
                      : "bg-[#F59E0B]"
                  )}
                />

                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pl-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-ink-primary">
                        {entry.apiName}{" "}
                        <span className="font-mono text-xs text-ink-muted">
                          {entry.currentVersion}
                        </span>
                      </h2>
                      <span
                        className={cn(
                          "rounded border px-2 py-0.5 font-mono text-[10px] uppercase",
                          isCritical
                            ? "border-[#FB7185]/40 bg-[#FB7185]/12 text-[#FB7185]"
                            : isHealthy
                            ? "border-[#10B981]/40 bg-[#10B981]/12 text-[#10B981]"
                            : "border-[#F59E0B]/40 bg-[#F59E0B]/12 text-[#F59E0B]"
                        )}
                      >
                        {entry.status}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-ink-muted font-mono">
                      <span>End of Support: {entry.endOfSupportDate}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 text-ink-secondary">
                        <Clock className="h-3 w-3" /> {entry.daysRemaining} days
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleWatchApi(entry.id)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors",
                        entry.watched
                          ? "border-accent-cyan/45 bg-accent-cyan/10 text-accent-cyan"
                          : "border-border bg-surface-elevated text-ink-muted hover:text-ink-primary"
                      )}
                    >
                      {entry.watched ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      {entry.watched ? "Watching" : "Watch"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedEntry(entry)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface-elevated hover:border-accent-violet px-3 py-1.5 text-xs font-medium text-ink-primary"
                    >
                      <FileText className="h-3.5 w-3.5" /> Release Notes
                    </button>
                  </div>
                </div>

                {/* Progress to Sunset Bar */}
                <div className="mt-4 pl-2">
                  <div className="flex items-center justify-between text-[11px] font-mono text-ink-muted mb-1">
                    <span>Recommended Action: {entry.recommendedAction}</span>
                    <span>Target: {entry.recommendedVersion}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-surface-elevated overflow-hidden">
                    <div
                      className={cn(
                        "h-full rounded-full",
                        isCritical ? "bg-[#FB7185]" : isHealthy ? "bg-[#10B981]" : "bg-[#F59E0B]"
                      )}
                      style={{
                        width: `${Math.max(12, Math.min(95, 100 - Math.round(entry.daysRemaining / 8)))}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Affected Modules & Quick Action */}
                <div className="mt-3.5 pl-2 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-ink-muted mr-1">Modules:</span>
                    {entry.affectedModules.map((mod) => (
                      <span
                        key={mod}
                        className="rounded border border-border bg-surface-elevated/60 px-2 py-0.5 text-[11px] text-ink-secondary"
                      >
                        {mod}
                      </span>
                    ))}
                  </div>
                  {!isHealthy && (
                    <Link
                      href="/workspace/migration-studio"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-accent-violet hover:underline"
                    >
                      <Wand2 className="h-3.5 w-3.5" /> Plan Migration →
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Column: Notification Preferences & Watchlist Summary */}
        <div className="xl:col-span-4 space-y-5">
          <div className="rounded-2xl border border-border bg-surface p-5 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-border">
              <Bell className="h-4 w-4 text-accent-violet" />
              <h2 className="text-sm font-semibold">Notification Preferences</h2>
            </div>

            {(
              [
                {
                  key: "breakingChanges",
                  label: "Breaking Change Alerts",
                  desc: "Flag endpoints marked removed or auth-breaking.",
                },
                {
                  key: "sunset30Days",
                  label: "30-Day Sunset Warning",
                  desc: "Highlight watched APIs within 30 days of EOS.",
                },
                {
                  key: "costAnomalies",
                  label: "Legacy Pricing Tier Notice",
                  desc: "Notify when newer API versions reduce sample tier fees.",
                },
                {
                  key: "weeklyDigest",
                  label: "Weekly Lifecycle Digest",
                  desc: "Local summary of tracked API versions.",
                },
              ] as const
            ).map((pref) => (
              <label
                key={pref.key}
                className="flex items-start justify-between gap-3 cursor-pointer select-none"
              >
                <div>
                  <div className="text-xs font-medium text-ink-primary">{pref.label}</div>
                  <div className="text-[11px] text-ink-muted mt-0.5">{pref.desc}</div>
                </div>
                <input
                  type="checkbox"
                  checked={notificationPrefs[pref.key]}
                  onChange={(e) => updateNotificationPref(pref.key, e.target.checked)}
                  className="mt-1 h-4 w-4 accent-accent-violet"
                />
              </label>
            ))}
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5 space-y-2.5 text-xs">
            <h3 className="text-sm font-semibold text-ink-primary">Watchlist Coverage</h3>
            <div className="flex justify-between text-ink-secondary">
              <span>Watched APIs</span>
              <span className="font-mono font-semibold text-ink-primary">
                {deprecations.filter((d) => d.watched).length} / {deprecations.length}
              </span>
            </div>
            <div className="flex justify-between text-ink-secondary">
              <span>Critical / Deprecated</span>
              <span className="font-mono font-semibold text-[#FB7185]">
                {deprecations.filter((d) => d.status === "Deprecated").length}
              </span>
            </div>
            <div className="flex justify-between text-ink-secondary">
              <span>Healthy LTS</span>
              <span className="font-mono font-semibold text-[#10B981]">
                {deprecations.filter((d) => d.status === "Healthy").length}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Release Notes Drawer Modal */}
      {selectedEntry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setSelectedEntry(null)} className="fixed inset-0 bg-black/60 backdrop-blur-xs" />
          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-border-strong bg-surface p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <span className="font-mono text-[10px] text-accent-cyan uppercase">
                  RELEASE NOTES &amp; BREAKING CHANGES
                </span>
                <h3 className="text-base font-semibold text-ink-primary">
                  {selectedEntry.apiName} ({selectedEntry.currentVersion} → {selectedEntry.recommendedVersion})
                </h3>
              </div>
              <button type="button" onClick={() => setSelectedEntry(null)} className="p-1 text-ink-muted hover:text-ink-primary">
                <X className="h-4 w-4" />
              </button>
            </div>

            {selectedEntry.breakingChanges.length > 0 && (
              <div>
                <div className="text-[11px] font-mono uppercase text-[#FB7185] mb-1.5">
                  Breaking Changes
                </div>
                <div className="space-y-1.5 text-xs">
                  {selectedEntry.breakingChanges.map((bc, idx) => (
                    <div key={idx} className="flex items-start gap-2 rounded-lg border border-[#FB7185]/30 bg-[#FB7185]/8 p-2.5 text-ink-secondary">
                      <AlertTriangle className="h-3.5 w-3.5 text-[#FB7185] shrink-0 mt-0.5" />
                      <span>{bc}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <div className="text-[11px] font-mono uppercase text-ink-muted mb-1.5">
                Changelog Highlights
              </div>
              <div className="space-y-1.5 text-xs">
                {selectedEntry.releaseNotes.map((rn, idx) => (
                  <div key={idx} className="flex items-start gap-2 rounded-lg border border-border bg-surface-elevated/45 p-2.5 text-ink-secondary">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981] shrink-0 mt-0.5" />
                    <span>{rn}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedEntry(null)}
                className="rounded-lg bg-accent-violet text-white px-4 py-1.5 text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add API to Watchlist Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setAddModalOpen(false)} className="fixed inset-0 bg-black/60 backdrop-blur-xs" />
          <form
            onSubmit={handleAddWatch}
            className="relative z-10 w-full max-w-md rounded-2xl border border-border-strong bg-surface p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-sm font-semibold text-ink-primary">Add API to Watchlist</h3>
              <button type="button" onClick={() => setAddModalOpen(false)} className="p-1 text-ink-muted">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-ink-secondary mb-1">API Name</label>
                <input
                  required
                  type="text"
                  value={newApiName}
                  onChange={(e) => setNewApiName(e.target.value)}
                  placeholder="e.g. Stripe Billing API"
                  className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-ink-primary"
                />
              </div>
              <div>
                <label className="block text-ink-secondary mb-1">Provider</label>
                <input
                  type="text"
                  value={newProvider}
                  onChange={(e) => setNewProvider(e.target.value)}
                  placeholder="e.g. Stripe"
                  className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-ink-primary"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-ink-secondary mb-1">Current Version</label>
                  <input
                    type="text"
                    value={newCurrentVer}
                    onChange={(e) => setNewCurrentVer(e.target.value)}
                    className="w-full rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-ink-primary"
                  />
                </div>
                <div>
                  <label className="block text-ink-secondary mb-1">Target Version</label>
                  <input
                    type="text"
                    value={newRecVer}
                    onChange={(e) => setNewRecVer(e.target.value)}
                    className="w-full rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-ink-primary"
                  />
                </div>
              </div>
              <div>
                <label className="block text-ink-secondary mb-1">Target End-of-Support Date</label>
                <input
                  type="date"
                  value={newEosDate}
                  onChange={(e) => setNewEosDate(e.target.value)}
                  className="w-full rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-ink-primary"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="rounded-lg border border-border px-3.5 py-1.5 text-xs text-ink-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-accent-violet text-white px-4 py-1.5 text-xs font-semibold"
              >
                Add to Watchlist
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

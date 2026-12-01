"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
  type Node,
  type Edge,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  Network,
  AlertTriangle,
  FileCode2,
  Layers,
  Globe,
  Plug,
  X,
  Wand2,
  Filter,
} from "lucide-react";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type { DependencyNodeData, HealthStatus } from "@/types";
import { cn, getHealthColor } from "@/lib/utils";

type CustomFlowNode = Node<{ meta: DependencyNodeData; selected?: boolean }, "apiNode">;

function ApiTopologyNode({ data }: NodeProps<CustomFlowNode>) {
  const { meta } = data;
  const color = getHealthColor(meta.status);

  const Icon =
    meta.kind === "provider"
      ? Globe
      : meta.kind === "endpoint"
      ? Plug
      : meta.kind === "module"
      ? Layers
      : FileCode2;

  return (
    <div
      className={cn(
        "min-w-[186px] max-w-[220px] rounded-xl border bg-surface px-3 py-2.5 shadow-md transition-all",
        meta.status === "critical"
          ? "border-[#FB7185]/60"
          : meta.status === "warning"
          ? "border-[#F59E0B]/60"
          : "border-[#10B981]/50"
      )}
    >
      {meta.kind !== "provider" && (
        <Handle
          type="target"
          position={Position.Left}
          style={{ background: color, width: 7, height: 7, border: "none" }}
        />
      )}

      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="inline-flex items-center gap-1 text-[9.5px] font-mono uppercase tracking-wider text-ink-muted">
          <Icon className="h-3 w-3" style={{ color }} />
          {meta.kind}
        </span>
        <span
          className="h-2 w-2 rounded-full shrink-0"
          style={{ backgroundColor: color }}
        />
      </div>

      <div className="text-xs font-semibold text-ink-primary truncate" title={meta.label}>
        {meta.label}
      </div>

      {meta.version && (
        <div className="mt-0.5 flex items-center justify-between font-mono text-[10px] text-ink-muted">
          <span className="truncate">{meta.version}</span>
          {meta.callCount ? <span>{meta.callCount} ref</span> : null}
        </div>
      )}

      {meta.kind !== "file" && (
        <Handle
          type="source"
          position={Position.Right}
          style={{ background: color, width: 7, height: 7, border: "none" }}
        />
      )}
    </div>
  );
}

const nodeTypes = { apiNode: ApiTopologyNode };

export default function DependencyXRayPage() {
  const analysis = useWorkspaceStore((s) => s.analysis);
  const projectName = useWorkspaceStore((s) => s.projectName);
  const isDemoProject = useWorkspaceStore((s) => s.isDemoProject);
  const theme = useWorkspaceStore((s) => s.theme);

  const [statusFilter, setStatusFilter] = useState<"all" | HealthStatus>("all");
  const [selectedNode, setSelectedNode] = useState<DependencyNodeData | null>(null);

  const graph = analysis?.dependencyGraph;

  const { flowNodes, flowEdges } = useMemo(() => {
    if (!graph) return { flowNodes: [] as CustomFlowNode[], flowEdges: [] as Edge[] };

    const filteredNodes =
      statusFilter === "all"
        ? graph.nodes
        : graph.nodes.filter((n) => n.status === statusFilter);
    const allowedIds = new Set(filteredNodes.map((n) => n.id));

    const columns: Record<DependencyNodeData["kind"], DependencyNodeData[]> = {
      provider: [],
      endpoint: [],
      module: [],
      file: [],
    };
    for (const n of filteredNodes) {
      columns[n.kind].push(n);
    }

    const colX: Record<DependencyNodeData["kind"], number> = {
      provider: 40,
      endpoint: 310,
      module: 600,
      file: 880,
    };

    const nodes: CustomFlowNode[] = [];
    (["provider", "endpoint", "module", "file"] as const).forEach((kind) => {
      const list = columns[kind];
      const spacing = kind === "provider" ? 160 : 96;
      const offsetY = kind === "provider" ? 90 : 30;
      list.forEach((item, idx) => {
        nodes.push({
          id: item.id,
          type: "apiNode",
          position: { x: colX[kind], y: offsetY + idx * spacing },
          data: { meta: item },
        });
      });
    });

    const edges: Edge[] = graph.edges
      .filter((e) => allowedIds.has(e.source) && allowedIds.has(e.target))
      .map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        animated: Boolean(e.animated),
        style: {
          stroke: getHealthColor(e.status),
          strokeWidth: e.status === "critical" ? 2 : 1.4,
          opacity: e.status === "critical" ? 0.9 : 0.65,
        },
      }));

    return { flowNodes: nodes, flowEdges: edges };
  }, [graph, statusFilter]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-ink-muted">
            <Network className="h-3.5 w-3.5 text-accent-cyan" />
            <span>Feature 01 · API Dependency X-Ray</span>
            <span>/</span>
            <span className="text-ink-primary">{projectName}</span>
            <span className="rounded px-1.5 py-0.5 text-[10px] border border-border bg-surface-elevated text-ink-secondary">
              {isDemoProject ? "Predefined Demo Graph" : "Live Detected Dependencies"}
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink-primary">
            Interactive API Blast-Radius Map
          </h1>
        </div>

        {/* Status Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs text-ink-muted mr-1">
            <Filter className="h-3.5 w-3.5" /> Filter:
          </span>
          {(["all", "critical", "warning", "healthy"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={cn(
                "rounded-lg border px-2.5 py-1 text-xs font-mono capitalize transition-colors",
                statusFilter === st
                  ? "border-accent-violet bg-accent-violet/15 text-ink-primary"
                  : "border-border bg-surface text-ink-secondary hover:text-ink-primary"
              )}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Impact Summary Banner */}
      {graph && (
        <div className="rounded-2xl border border-[#FB7185]/35 bg-surface px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-4 w-4 text-[#FB7185] shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-semibold text-ink-primary">
                {graph.impactSummary.headline}
              </div>
              <div className="mt-0.5 text-[11px] text-ink-secondary">
                Click any Provider, Endpoint, Module, or Source File node below to inspect versions, affected files, and detected breaking issues.
              </div>
            </div>
          </div>
          <Link
            href="/workspace/migration-studio"
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent-violet hover:bg-accent-violet/90 text-white px-3.5 py-1.5 text-xs font-semibold shrink-0"
          >
            <Wand2 className="h-3.5 w-3.5" /> Migrate Impacted Files
          </Link>
        </div>
      )}

      {/* Main React Flow Canvas + Click-to-Inspect Drawer */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div
          className={cn(
            "rounded-2xl border border-border bg-surface overflow-hidden h-[560px]",
            selectedNode ? "xl:col-span-8" : "xl:col-span-12"
          )}
        >
          {flowNodes.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center">
              <Network className="h-10 w-10 text-ink-muted mb-3" />
              <h3 className="text-sm font-semibold text-ink-primary">
                No Matching Dependencies in Current Project
              </h3>
              <p className="mt-1 text-xs text-ink-secondary max-w-md">
                {statusFilter !== "all"
                  ? `No "${statusFilter}" nodes detected. Switch filter back to "All".`
                  : "Upload source files containing external API calls or load the Demo Project in Migration Studio."}
              </p>
            </div>
          ) : (
            <ReactFlow
              nodes={flowNodes}
              edges={flowEdges}
              nodeTypes={nodeTypes}
              fitView
              fitViewOptions={{ padding: 0.16 }}
              onNodeClick={(_evt, node) => {
                const custom = node as CustomFlowNode;
                setSelectedNode(custom.data.meta);
              }}
              colorMode={theme}
            >
              <Background gap={22} size={1} />
              <Controls />
              <MiniMap
                nodeColor={(n) => {
                  const meta = (n as CustomFlowNode).data?.meta;
                  return meta ? getHealthColor(meta.status) : "#8B5CF6";
                }}
              />
            </ReactFlow>
          )}
        </div>

        {/* Node Detail Inspector Panel */}
        {selectedNode && (
          <div className="xl:col-span-4 rounded-2xl border border-border-strong bg-surface p-5 flex flex-col justify-between h-[560px] overflow-y-auto">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-border">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-accent-cyan">
                    {selectedNode.kind} INSPECTOR
                  </span>
                  <h2 className="mt-1 text-base font-semibold text-ink-primary break-all">
                    {selectedNode.label}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedNode(null)}
                  className="p-1 rounded-lg text-ink-muted hover:text-ink-primary hover:bg-surface-elevated"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-lg border border-border bg-surface-elevated/50 p-2.5">
                  <div className="text-[10px] font-mono text-ink-muted">API NAME</div>
                  <div className="mt-0.5 font-medium text-ink-primary">
                    {selectedNode.apiName || selectedNode.label}
                  </div>
                </div>
                <div className="rounded-lg border border-border bg-surface-elevated/50 p-2.5">
                  <div className="text-[10px] font-mono text-ink-muted">VERSION</div>
                  <div className="mt-0.5 font-mono text-ink-primary">
                    {selectedNode.version || "detected"}
                  </div>
                </div>
              </div>

              {selectedNode.endpoint && (
                <div className="rounded-lg border border-border bg-surface-elevated/50 p-3 text-xs">
                  <div className="text-[10px] font-mono text-ink-muted">ENDPOINT</div>
                  <div className="mt-1 font-mono text-accent-cyan">{selectedNode.endpoint}</div>
                </div>
              )}

              <div>
                <div className="text-[10px] font-mono uppercase text-ink-muted mb-1.5">
                  Potential Impact
                </div>
                <p className="text-xs text-ink-secondary leading-relaxed rounded-lg border border-border bg-surface-elevated/40 p-3">
                  {selectedNode.potentialImpact}
                </p>
              </div>

              <div>
                <div className="text-[10px] font-mono uppercase text-ink-muted mb-1.5">
                  Files Using This Node ({selectedNode.filesUsing?.length ?? 0})
                </div>
                <div className="space-y-1">
                  {(selectedNode.filesUsing || []).map((f) => (
                    <div
                      key={f}
                      className="rounded-md border border-border bg-canvas px-2.5 py-1.5 font-mono text-[11px] text-ink-primary truncate"
                    >
                      {f}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[10px] font-mono uppercase text-ink-muted mb-1.5">
                  Detected Issues ({selectedNode.detectedIssues?.length ?? 0})
                </div>
                {selectedNode.detectedIssues && selectedNode.detectedIssues.length > 0 ? (
                  <div className="space-y-1.5">
                    {selectedNode.detectedIssues.map((issue, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-[#FB7185]/35 bg-[#FB7185]/10 p-2.5 text-xs text-ink-primary"
                      >
                        {issue}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#10B981]">No breaking issues detected for this node.</p>
                )}
              </div>
            </div>

            <Link
              href="/workspace/migration-studio"
              className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-accent-violet hover:bg-accent-violet/90 text-white py-2 text-xs font-semibold"
            >
              Open in Migration Studio
            </Link>
          </div>
        )}
      </div>

      {/* Legend Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-ink-muted px-1">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#10B981]" /> Healthy
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#F59E0B]" /> Warning
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#FB7185]" /> Critical / Breaking
          </span>
        </div>
        <span>Scroll to zoom · Drag canvas to pan · Click node to inspect</span>
      </div>
    </div>
  );
}

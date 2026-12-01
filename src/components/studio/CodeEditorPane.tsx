"use client";

import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[300px] items-center justify-center bg-canvas text-xs font-mono text-ink-muted gap-2">
      <Loader2 className="h-4 w-4 animate-spin text-accent-violet" />
      Loading Monaco Editor...
    </div>
  ),
});

const MonacoDiffEditor = dynamic(
  () => import("@monaco-editor/react").then((mod) => mod.DiffEditor),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[360px] items-center justify-center bg-canvas text-xs font-mono text-ink-muted gap-2">
        <Loader2 className="h-4 w-4 animate-spin text-accent-violet" />
        Loading Monaco Diff Engine...
      </div>
    ),
  }
);

interface CodeEditorPaneProps {
  value: string;
  language?: string;
  readOnly?: boolean;
  height?: string;
  onChange?: (val: string) => void;
}

export function CodeEditorPane({
  value,
  language = "typescript",
  readOnly = false,
  height = "420px",
  onChange,
}: CodeEditorPaneProps) {
  const theme = useWorkspaceStore((s) => s.theme);

  return (
    <div className="w-full overflow-hidden" style={{ height }}>
      <MonacoEditor
        height={height}
        language={language}
        value={value}
        theme={theme === "dark" ? "vs-dark" : "light"}
        onChange={(v) => onChange?.(v ?? "")}
        options={{
          readOnly,
          minimap: { enabled: false },
          fontSize: 12.5,
          fontFamily: "var(--font-jetbrains-mono), JetBrains Mono, monospace",
          lineHeight: 20,
          scrollBeyondLastLine: false,
          padding: { top: 12, bottom: 12 },
          smoothScrolling: true,
          automaticLayout: true,
          wordWrap: "on",
        }}
      />
    </div>
  );
}

interface DiffEditorPaneProps {
  original: string;
  modified: string;
  language?: string;
  height?: string;
  renderSideBySide?: boolean;
}

export function DiffEditorPane({
  original,
  modified,
  language = "typescript",
  height = "460px",
  renderSideBySide = true,
}: DiffEditorPaneProps) {
  const theme = useWorkspaceStore((s) => s.theme);

  return (
    <div className="w-full overflow-hidden" style={{ height }}>
      <MonacoDiffEditor
        height={height}
        language={language}
        original={original}
        modified={modified}
        theme={theme === "dark" ? "vs-dark" : "light"}
        options={{
          readOnly: true,
          renderSideBySide,
          minimap: { enabled: false },
          fontSize: 12.5,
          fontFamily: "var(--font-jetbrains-mono), JetBrains Mono, monospace",
          lineHeight: 20,
          scrollBeyondLastLine: false,
          padding: { top: 12, bottom: 12 },
          automaticLayout: true,
          originalEditable: false,
        }}
      />
    </div>
  );
}

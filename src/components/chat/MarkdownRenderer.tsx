"use client";

import { useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

const KEYWORDS = new Set([
  "const", "let", "var", "function", "async", "await", "return", "import", "export",
  "from", "default", "if", "else", "switch", "case", "try", "catch", "throw", "new",
  "type", "interface", "class", "extends", "true", "false", "null", "undefined",
  "def", "for", "in", "while", "with", "as", "pass", "git", "npm", "npx", "cd", "curl",
]);

function highlightCodeLine(line: string): ReactNode[] {
  const trimmed = line.trimStart();
  if (trimmed.startsWith("//") || trimmed.startsWith("#") || trimmed.startsWith("--")) {
    return [
      <span key="c" className="text-ink-muted italic">
        {line}
      </span>,
    ];
  }

  const tokenRegex =
    /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_-]*\b)/g;

  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let k = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(<span key={k++}>{line.slice(lastIndex, match.index)}</span>);
    }
    const token = match[0];
    if (
      (token.startsWith('"') && token.endsWith('"')) ||
      (token.startsWith("'") && token.endsWith("'")) ||
      (token.startsWith("`") && token.endsWith("`"))
    ) {
      nodes.push(
        <span key={k++} className="text-[#10B981]">
          {token}
        </span>
      );
    } else if (/^\d/.test(token)) {
      nodes.push(
        <span key={k++} className="text-[#F59E0B]">
          {token}
        </span>
      );
    } else if (KEYWORDS.has(token)) {
      nodes.push(
        <span key={k++} className="text-accent-violet font-medium">
          {token}
        </span>
      );
    } else if (line[match.index + token.length] === "(") {
      nodes.push(
        <span key={k++} className="text-accent-cyan">
          {token}
        </span>
      );
    } else {
      nodes.push(<span key={k++}>{token}</span>);
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < line.length) {
    nodes.push(<span key={k++}>{line.slice(lastIndex)}</span>);
  }
  return nodes.length ? nodes : [<span key="empty">&nbsp;</span>];
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const lines = code.replace(/\n$/, "").split("\n");

  return (
    <div className="my-2.5 rounded-xl border border-border-strong bg-canvas overflow-hidden">
      <div className="flex items-center justify-between border-b border-border bg-surface-elevated/70 px-3 py-1.5">
        <span className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
          {language || "code"}
        </span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] text-ink-secondary hover:text-ink-primary hover:bg-surface transition-colors"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-[#10B981]" />
              <span className="text-[#10B981]">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-3 overflow-x-auto font-mono text-[11.5px] leading-5 text-ink-primary">
        <code>
          {lines.map((ln, idx) => (
            <div key={idx} className="whitespace-pre">
              {highlightCodeLine(ln)}
            </div>
          ))}
        </code>
      </pre>
    </div>
  );
}

function renderInlineMarkdown(text: string): ReactNode[] {
  const inlineRegex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  const parts: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = inlineRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(
        <code
          key={key++}
          className="rounded bg-surface-elevated border border-border px-1.5 py-0.5 font-mono text-[11px] text-accent-cyan"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong key={key++} className="font-semibold text-ink-primary">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      parts.push(
        <em key={key++} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

export function MarkdownRenderer({
  content,
  className,
}: {
  content: string;
  className?: string;
}) {
  // Split fenced code blocks
  const segments: Array<{ type: "text" | "code"; lang?: string; body: string }> = [];
  const fenceRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = fenceRegex.exec(content)) !== null) {
    if (match.index > lastIdx) {
      segments.push({ type: "text", body: content.slice(lastIdx, match.index) });
    }
    segments.push({ type: "code", lang: match[1] || "code", body: match[2] });
    lastIdx = match.index + match[0].length;
  }
  if (lastIdx < content.length) {
    segments.push({ type: "text", body: content.slice(lastIdx) });
  }

  return (
    <div className={cn("space-y-1.5 text-[12.5px] leading-relaxed break-words", className)}>
      {segments.map((seg, sIdx) => {
        if (seg.type === "code") {
          return <CodeBlock key={sIdx} language={seg.lang || "code"} code={seg.body} />;
        }

        const lines = seg.body.split("\n");
        return (
          <div key={sIdx} className="space-y-1">
            {lines.map((line, lIdx) => {
              const trimmed = line.trim();
              if (!trimmed) return <div key={lIdx} className="h-1" />;

              if (trimmed.startsWith("### ")) {
                return (
                  <h4 key={lIdx} className="font-semibold text-ink-primary pt-1">
                    {renderInlineMarkdown(trimmed.slice(4))}
                  </h4>
                );
              }
              if (trimmed.startsWith("## ")) {
                return (
                  <h3 key={lIdx} className="font-semibold text-sm text-ink-primary pt-1">
                    {renderInlineMarkdown(trimmed.slice(3))}
                  </h3>
                );
              }
              if (/^\d+\.\s+/.test(trimmed)) {
                const num = trimmed.match(/^(\d+\.)\s+/)?.[1];
                const body = trimmed.replace(/^\d+\.\s+/, "");
                return (
                  <div key={lIdx} className="flex items-start gap-2 pl-0.5">
                    <span className="font-mono text-[11px] text-accent-violet font-semibold shrink-0 mt-0.5">
                      {num}
                    </span>
                    <span className="flex-1">{renderInlineMarkdown(body)}</span>
                  </div>
                );
              }
              if (trimmed.startsWith("- ") || trimmed.startsWith("• ")) {
                return (
                  <div key={lIdx} className="flex items-start gap-2 pl-1">
                    <span className="text-accent-cyan mt-0.5">•</span>
                    <span className="flex-1">{renderInlineMarkdown(trimmed.slice(2))}</span>
                  </div>
                );
              }

              return <p key={lIdx}>{renderInlineMarkdown(line)}</p>;
            })}
          </div>
        );
      })}
    </div>
  );
}

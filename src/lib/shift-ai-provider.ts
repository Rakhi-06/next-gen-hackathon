import type {
  ChatHistoryMessage,
  ShiftAIPageContext,
  ShiftAIProjectContext,
} from "@/lib/shift-ai-guard";

export interface ShiftAIProviderStatus {
  configured: boolean;
  provider: "openai-compatible" | "gemini" | "anthropic" | "ollama" | "none";
  providerLabel: string;
  model: string;
}

export function getShiftAIProviderStatus(): ShiftAIProviderStatus {
  if (process.env.SHIFT_AI_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim()) {
    return {
      configured: true,
      provider: "openai-compatible",
      providerLabel: process.env.SHIFT_AI_BASE_URL ? "Configured OpenAI-Compatible Provider" : "OpenAI",
      model: process.env.SHIFT_AI_MODEL?.trim() || "gpt-4o-mini",
    };
  }
  if (process.env.GEMINI_API_KEY?.trim()) {
    return {
      configured: true,
      provider: "gemini",
      providerLabel: "Google Gemini",
      model: process.env.SHIFT_AI_MODEL?.trim() || "gemini-3-flash-preview",
    };
  }
  if (process.env.ANTHROPIC_API_KEY?.trim()) {
    return {
      configured: true,
      provider: "anthropic",
      providerLabel: "Anthropic Claude",
      model: process.env.SHIFT_AI_MODEL?.trim() || "claude-3-5-haiku-latest",
    };
  }
  if (process.env.OLLAMA_BASE_URL?.trim()) {
    return {
      configured: true,
      provider: "ollama",
      providerLabel: "Local Ollama",
      model: process.env.SHIFT_AI_MODEL?.trim() || "qwen2.5-coder:7b",
    };
  }
  return {
    configured: false,
    provider: "none",
    providerLabel: "Not Configured",
    model: "none",
  };
}

/**
 * Streams a live AI response from whichever backend provider is configured via server env vars.
 * Never hardcodes credentials and never exposes keys to the frontend.
 */
export async function createLiveAIStream(params: {
  systemPrompt: string;
  history: ChatHistoryMessage[];
  userMessage: string;
}): Promise<ReadableStream<Uint8Array>> {
  const status = getShiftAIProviderStatus();
  if (!status.configured) {
    throw new Error("PROVIDER_UNCONFIGURED");
  }

  const encoder = new TextEncoder();

  if (status.provider === "openai-compatible") {
    const apiKey = (process.env.SHIFT_AI_API_KEY || process.env.OPENAI_API_KEY || "").trim();
    const baseUrl = (process.env.SHIFT_AI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "");

    const upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: status.model,
        stream: true,
        temperature: 0.3,
        max_tokens: 900,
        messages: [
          { role: "system", content: params.systemPrompt },
          ...params.history.slice(-10).map((m) => ({ role: m.role, content: m.content })),
          { role: "user", content: params.userMessage },
        ],
      }),
    });

    if (!upstream.ok || !upstream.body) {
      throw new Error(`Upstream AI provider error (HTTP ${upstream.status})`);
    }

    return parseOpenAISSEStream(upstream.body, encoder);
  }

  if (status.provider === "gemini") {
    const apiKey = (process.env.GEMINI_API_KEY || "").trim();
    const candidateModels = Array.from(
      new Set([status.model, "gemini-3-flash-preview", "gemini-3.1-flash-lite-preview"])
    );

    const contents = [
      ...params.history.slice(-10).map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      })),
      { role: "user", parts: [{ text: params.userMessage }] },
    ];

    let lastStatus = 500;
    for (const modelName of candidateModels) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        modelName
      )}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`;

      const upstream = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: params.systemPrompt }] },
          contents,
          generationConfig: { temperature: 0.3, maxOutputTokens: 1024 },
        }),
      });

      if (upstream.ok && upstream.body) {
        return parseGeminiSSEStream(upstream.body, encoder);
      }
      lastStatus = upstream.status;
      // Retry fallback model on temporary high-demand 503/429 or retired 404
      if (upstream.status !== 503 && upstream.status !== 429 && upstream.status !== 404) {
        break;
      }
    }

    throw new Error(`Gemini provider error (HTTP ${lastStatus})`);
  }

  if (status.provider === "anthropic") {
    const apiKey = (process.env.ANTHROPIC_API_KEY || "").trim();
    const upstream = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: status.model,
        max_tokens: 900,
        stream: true,
        system: params.systemPrompt,
        messages: [
          ...params.history.slice(-10).map((m) => ({ role: m.role, content: m.content })),
          { role: "user", content: params.userMessage },
        ],
      }),
    });

    if (!upstream.ok || !upstream.body) {
      throw new Error(`Anthropic provider error (HTTP ${upstream.status})`);
    }

    return parseAnthropicSSEStream(upstream.body, encoder);
  }

  // Local Ollama streaming
  const ollamaUrl = (process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434").replace(/\/+$/, "");
  const upstream = await fetch(`${ollamaUrl}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: status.model,
      stream: true,
      messages: [
        { role: "system", content: params.systemPrompt },
        ...params.history.slice(-10).map((m) => ({ role: m.role, content: m.content })),
        { role: "user", content: params.userMessage },
      ],
    }),
  });

  if (!upstream.ok || !upstream.body) {
    throw new Error(`Ollama provider error (HTTP ${upstream.status})`);
  }

  return parseOllamaNDJSONStream(upstream.body, encoder);
}

function parseOpenAISSEStream(
  body: ReadableStream<Uint8Array>,
  encoder: TextEncoder
): ReadableStream<Uint8Array> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  return new ReadableStream({
    async pull(controller) {
      while (true) {
        const { value, done } = await reader.read();
        if (done) {
          controller.close();
          return;
        }
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (payload === "[DONE]") {
            controller.close();
            return;
          }
          try {
            const parsed = JSON.parse(payload);
            const delta = parsed?.choices?.[0]?.delta?.content;
            if (typeof delta === "string" && delta.length > 0) {
              controller.enqueue(encoder.encode(delta));
              return;
            }
          } catch {
            // ignore partial JSON
          }
        }
      }
    },
    cancel() {
      void reader.cancel();
    },
  });
}

function parseGeminiSSEStream(
  body: ReadableStream<Uint8Array>,
  encoder: TextEncoder
): ReadableStream<Uint8Array> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  return new ReadableStream({
    async pull(controller) {
      while (true) {
        const { value, done } = await reader.read();
        if (done) {
          controller.close();
          return;
        }
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          try {
            const parsed = JSON.parse(payload);
            const parts = parsed?.candidates?.[0]?.content?.parts;
            if (Array.isArray(parts)) {
              const text = parts
                .filter((p: { text?: string; thought?: boolean }) => !p.thought && typeof p.text === "string")
                .map((p: { text: string }) => p.text)
                .join("");
              if (text.length > 0) {
                controller.enqueue(encoder.encode(text));
                return;
              }
            }
          } catch {
            // ignore partial chunk
          }
        }
      }
    },
    cancel() {
      void reader.cancel();
    },
  });
}

function parseAnthropicSSEStream(
  body: ReadableStream<Uint8Array>,
  encoder: TextEncoder
): ReadableStream<Uint8Array> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  return new ReadableStream({
    async pull(controller) {
      while (true) {
        const { value, done } = await reader.read();
        if (done) {
          controller.close();
          return;
        }
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith("data:")) continue;
          try {
            const parsed = JSON.parse(line.slice(5).trim());
            const text = parsed?.delta?.text;
            if (typeof text === "string" && text.length > 0) {
              controller.enqueue(encoder.encode(text));
              return;
            }
          } catch {
            // ignore
          }
        }
      }
    },
    cancel() {
      void reader.cancel();
    },
  });
}

function parseOllamaNDJSONStream(
  body: ReadableStream<Uint8Array>,
  encoder: TextEncoder
): ReadableStream<Uint8Array> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  return new ReadableStream({
    async pull(controller) {
      while (true) {
        const { value, done } = await reader.read();
        if (done) {
          controller.close();
          return;
        }
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line) continue;
          try {
            const parsed = JSON.parse(line);
            const text = parsed?.message?.content;
            if (typeof text === "string" && text.length > 0) {
              controller.enqueue(encoder.encode(text));
              return;
            }
          } catch {
            // ignore
          }
        }
      }
    },
    cancel() {
      void reader.cancel();
    },
  });
}

/**
 * Explicitly badged Offline Local Project & Docs Inspector (NOT live AI).
 * Only called when the user explicitly opts into offline deterministic mode after seeing
 * that no live AI provider is configured.
 */
export function buildOfflineInspectorResponse(
  userMessage: string,
  pageContext?: ShiftAIPageContext | null,
  projectContext?: ShiftAIProjectContext | null
): string {
  const q = userMessage.toLowerCase();

  // 1. Project-aware Risk / Migration / Validation explanation using REAL state only
  if (
    /\b(my\s+migration|risk|risky|explain\s+my|validation|failed|error\s+in\s+my|this\s+project|dependencies|affected|depend)\b/.test(
      q
    )
  ) {
    if (!projectContext || !projectContext.hasAnalysis) {
      return `I don't have project analysis loaded yet. Open **Migration Studio**, import your files (or load a Demo Scenario), and click **Analyze Project** first — then ask me again and I'll inspect the real results.`;
    }

    const lines: string[] = [];
    lines.push(
      `Here is the live snapshot for **\`${projectContext.projectName}\`** (${pageContext?.pageLabel || "Workspace"}):`
    );

    if (typeof projectContext.riskScore === "number") {
      lines.push(
        `\n**Risk Score:** \`${projectContext.riskScore}/100\` (**${projectContext.riskLevel} Risk**)`
      );
      if (projectContext.riskReasons && projectContext.riskReasons.length > 0) {
        lines.push(`\n**Why it scored this way:**`);
        projectContext.riskReasons.forEach((r, idx) => lines.push(`${idx + 1}. ${r}`));
      }
    }

    if (projectContext.affectedModules && projectContext.affectedModules.length > 0) {
      lines.push(
        `\n**Affected Modules:** ${projectContext.affectedModules.join(", ")}`
      );
    }

    if (projectContext.validationSummary) {
      const v = projectContext.validationSummary;
      lines.push(
        `\n**Validation Checks:** ${v.passed} passed · ${v.warnings} warning(s) · **${v.failed} failed**`
      );
      if (v.failedChecks.length > 0) {
        lines.push(`\n**Failed Checks to Fix Manually:**`);
        v.failedChecks.forEach((fc, idx) =>
          lines.push(`${idx + 1}. **${fc.name}**: ${fc.details}`)
        );
      }
    } else if (projectContext.migrationSummary) {
      lines.push(
        `\n**Migration Changes:** ${projectContext.migrationSummary.filesModified} file(s) modified (${projectContext.migrationSummary.totalRulesApplied} rules applied).`
      );
    } else {
      lines.push(
        `\n**Next Step:** Click **Analyze & Run Full Migration** in Migration Studio to generate code diffs and run deterministic validation.`
      );
    }

    return lines.join("\n");
  }

  // 2. Git / GitHub beginner step-by-step
  if (/\b(github|git\s+push|push\s+(my\s+)?code|push\s+to\s+git|version\s+control)\b/.test(q)) {
    if (/\b(command|exact|terminal|snippet)\b/.test(q)) {
      return `Here are the exact commands to push a project to GitHub:\n\n\`\`\`bash\n# 1. Initialize Git (skip if already initialized)\ngit init\n\n# 2. Stage all files\ngit add .\n\n# 3. Create your commit\ngit commit -m "Apply API migration changes"\n\n# 4. Link your GitHub repo (replace with your repo URL)\ngit remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git\n\n# 5. Push to a new branch (recommended for Pull Requests)\ngit checkout -b api-v2-migration\ngit push -u origin api-v2-migration\n\`\`\`\n\nIf \`git push\` fails with a permission or rejection error, paste the exact terminal error and I'll help you resolve it.`;
    }
    return `Here's how to push your code to GitHub step by step:\n\n1. Open your project folder in VS Code.\n2. Open the integrated terminal (\`Ctrl + \`\`).\n3. Initialize Git if your folder isn't a repo yet (\`git init\`).\n4. Stage your changed files (\`git add .\`).\n5. Commit your changes with a clear message.\n6. Connect your GitHub repository URL as \`origin\`.\n7. Push to a new branch and open a Pull Request.\n\nWould you like the exact commands?`;
  }

  // 3. Explain API Migration
  if (/\b(explain\s+api\s+migration|what\s+is\s+api\s+migration|how\s+does\s+api\s+migration)\b/.test(q)) {
    return `**API migration** is the process of updating your application when an external API releases a new version (for example, Payment API \`v1\` → \`v2\`) or deprecates old endpoints.\n\nTypical breaking changes include:\n1. **Renamed endpoints or SDK methods** (e.g., \`createCharge()\` → \`createPayment()\`).\n2. **Authentication upgrades** (e.g., \`X-API-Key\` header → \`Authorization: Bearer\`).\n3. **Response field changes** (e.g., \`charge_id\` → \`payment_id\`).\n4. **Webhook security updates** (e.g., SHA-1 → SHA-256 signatures).\n\n\`\`\`ts\n// Before (v1)\nawait payment.createCharge({ amount: 1000, currency: "INR" });\n\n// After (v2)\nawait payment.createPayment({ amount: 1000, currency: "INR" });\n\`\`\``;
  }

  // 4. How to use API Shift / current page context
  if (/\b(how\s+to\s+use|api\s*shift|api\s*guardian|this\s+page|navigate)\b/.test(q)) {
    const pageTip = pageContext?.pathname.includes("dependency-xray")
      ? `You are on **Dependency X-Ray** — click any Provider, Endpoint, Module, or File node to inspect its blast radius and breaking issues.`
      : pageContext?.pathname.includes("risk-radar")
      ? `You are on **Risk Radar** — inspect the 7-vector radar chart and click any factor pill below the reasons list to see file-level evidence.`
      : pageContext?.pathname.includes("cost-optimizer")
      ? `You are on **Cost Optimizer** — adjust Monthly API Requests and Growth % sliders, or enable **Custom Pricing** to model your own rates.`
      : pageContext?.pathname.includes("alternatives")
      ? `You are on **API Alternatives** — select 2–3 APIs and click **Compare APIs**, or click **Generate Migration Plan** on any card.`
      : pageContext?.pathname.includes("watchtower")
      ? `You are on **Deprecation Watchtower** — review sunset deadlines, inspect release notes, or click **Add API to Watchlist**.`
      : `You are on **${pageContext?.pageLabel || "API Shift"}** — open **Migration Studio** to run the full 7-step workflow.`;

    return `${pageTip}\n\n**Quick 7-Step Workflow:**\n1. **Import:** Paste code, upload files/ZIP, or pick a Demo Scenario.\n2. **Analyze & Risk:** Detect APIs and review your 0–100 risk score.\n3. **Migrate & Test:** Transform code and run deterministic validation.\n4. **Review & Export:** Inspect side-by-side diffs, Accept/Reject per file, and download the migrated ZIP.`;
  }

  // 5. Fix an error / debugging guidance
  if (/\b(error|fix|bug|debug|crash|failing|401|403|404|500|cors)\b/.test(q)) {
    return `To help you debug faster, share:\n1. The **exact error message** or HTTP status code.\n2. The **relevant code lines** where it happens.\n\n**Common API error quick checks:**\n- **401 Unauthorized:** Verify your \`Authorization: Bearer <token>\` header and check that your env variable is loaded.\n- **404 Not Found:** Confirm the API base URL and version path (e.g., \`/v2/payments\` instead of removed \`/v1/charges\`).\n- **CORS Error:** Call secret-bearing APIs from your backend route handler instead of directly from browser JS.\n\nNote: Live AI debugging requires configuring an AI provider key (\`GEMINI_API_KEY\` or \`OPENAI_API_KEY\`) on the server.`;
  }

  return `I'm running in **Offline Local Inspector mode (not live AI)** because no backend AI provider key is configured yet.\n\nIn this mode, I can inspect your **current project's analysis, risk score, dependencies, and failed validation checks**, explain **API migration**, walk through **GitHub push steps**, and guide you on **${pageContext?.pageLabel || "API Shift"}**.\n\nTo enable full live AI answers for arbitrary coding questions, configure \`GEMINI_API_KEY\`, \`OPENAI_API_KEY\`, \`ANTHROPIC_API_KEY\`, or \`OLLAMA_BASE_URL\` in \`.env.local\` on the server.`;
}

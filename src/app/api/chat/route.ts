import { NextResponse } from "next/server";
import {
  OUT_OF_SCOPE_MESSAGE,
  UNAVAILABLE_MESSAGE,
  classifyDeveloperTopic,
  sanitizeTextForSecrets,
  sanitizeProjectContext,
  buildShiftAISystemPrompt,
  checkRateLimit,
  type ChatHistoryMessage,
  type ShiftAIPageContext,
  type ShiftAIProjectContext,
} from "@/lib/shift-ai-guard";
import {
  getShiftAIProviderStatus,
  createLiveAIStream,
  buildOfflineInspectorResponse,
} from "@/lib/shift-ai-provider";

const MAX_MESSAGE_LENGTH = 4000;

function getClientIdentifier(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "local-client";
}

export async function POST(request: Request) {
  try {
    // 1. Server-side rate limiting
    const clientKey = getClientIdentifier(request);
    const rate = checkRateLimit(clientKey);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Too many requests to Shift AI. Please wait ${rate.retryAfterSec}s before sending another message.`,
          code: "RATE_LIMITED",
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSec) },
        }
      );
    }

    // 2. Request validation
    let body: {
      message?: unknown;
      history?: unknown;
      pageContext?: ShiftAIPageContext;
      projectContext?: ShiftAIProjectContext | null;
      includeProjectContext?: boolean;
      requestedMode?: "live-ai" | "offline-inspector";
    };

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request payload.", code: "INVALID_REQUEST" },
        { status: 400 }
      );
    }

    if (typeof body.message !== "string" || body.message.trim().length === 0) {
      return NextResponse.json(
        { error: "Message is required and must be a non-empty string.", code: "INVALID_MESSAGE" },
        { status: 400 }
      );
    }

    if (body.message.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json(
        {
          error: `Message is too long (maximum ${MAX_MESSAGE_LENGTH} characters).`,
          code: "MESSAGE_TOO_LONG",
        },
        { status: 400 }
      );
    }

    const sanitizedMessage = sanitizeTextForSecrets(body.message.trim());

    const safeHistory: ChatHistoryMessage[] = Array.isArray(body.history)
      ? body.history
          .filter(
            (m): m is ChatHistoryMessage =>
              Boolean(m) &&
              typeof m === "object" &&
              (m.role === "user" || m.role === "assistant") &&
              typeof m.content === "string"
          )
          .slice(-12)
          .map((m) => ({
            role: m.role,
            content: sanitizeTextForSecrets(m.content).slice(0, 2000),
          }))
      : [];

    // 3. Server-side strict developer-only topic validation (runs BEFORE any AI provider call)
    const topic = classifyDeveloperTopic(sanitizedMessage, safeHistory);
    if (topic === "rejected") {
      return NextResponse.json(
        {
          reply: OUT_OF_SCOPE_MESSAGE,
          mode: "scope-guard",
          rejected: true,
        },
        { status: 200 }
      );
    }

    if (topic === "greeting") {
      return NextResponse.json(
        {
          reply:
            "Hey! I'm **Shift AI** 👋 Ask me anything about coding, APIs, debugging, GitHub, deployment, or your current API Shift project.",
          mode: "greeting",
          rejected: false,
        },
        { status: 200 }
      );
    }

    // 4. Privacy-respecting context preparation
    const safePageContext: ShiftAIPageContext | null =
      body.pageContext && typeof body.pageContext.pathname === "string"
        ? {
            pathname: body.pageContext.pathname.slice(0, 120),
            pageLabel: String(body.pageContext.pageLabel || "Workspace").slice(0, 80),
            workflowStep:
              typeof body.pageContext.workflowStep === "number"
                ? body.pageContext.workflowStep
                : undefined,
            activeProcessingStep:
              typeof body.pageContext.activeProcessingStep === "number"
                ? body.pageContext.activeProcessingStep
                : null,
          }
        : null;

    const safeProjectContext = body.includeProjectContext
      ? sanitizeProjectContext(body.projectContext)
      : null;

    // 5. Check live AI provider configuration
    const providerStatus = getShiftAIProviderStatus();

    if (!providerStatus.configured) {
      // Only use explicitly requested, clearly badged offline deterministic inspector if user opted in
      if (body.requestedMode === "offline-inspector") {
        const inspectorReply = buildOfflineInspectorResponse(
          sanitizedMessage,
          safePageContext,
          safeProjectContext
        );
        return NextResponse.json(
          {
            reply: inspectorReply,
            mode: "offline-inspector",
            isLiveAI: false,
            rejected: false,
          },
          { status: 200 }
        );
      }

      // Default honest behavior when no AI provider key is configured: never pretend predefined text is live AI
      return NextResponse.json(
        {
          error: UNAVAILABLE_MESSAGE,
          code: "PROVIDER_UNCONFIGURED",
        },
        { status: 503 }
      );
    }

    // 6. Live AI streaming response with strict system prompt & untrusted-data boundaries
    const systemPrompt = buildShiftAISystemPrompt(safePageContext, safeProjectContext);

    try {
      const stream = await createLiveAIStream({
        systemPrompt,
        history: safeHistory,
        userMessage: sanitizedMessage,
      });

      return new Response(stream, {
        status: 200,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Shift-AI-Mode": "live-ai",
          "X-Shift-AI-Provider": providerStatus.providerLabel,
          "X-RateLimit-Remaining": String(rate.remaining),
        },
      });
    } catch (providerErr) {
      const detail =
        providerErr instanceof Error ? providerErr.message : "Upstream AI provider failed.";
      return NextResponse.json(
        {
          error: `${UNAVAILABLE_MESSAGE}\n\n(${detail})`,
          code: "PROVIDER_ERROR",
        },
        { status: 502 }
      );
    }
  } catch {
    return NextResponse.json(
      {
        error: UNAVAILABLE_MESSAGE,
        code: "INTERNAL_ERROR",
      },
      { status: 500 }
    );
  }
}

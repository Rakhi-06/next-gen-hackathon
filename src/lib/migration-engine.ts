import type {
  ProjectFile,
  MigrationSummary,
  MigratedFileResult,
  FileChangeExplanation,
} from "@/types";

/**
 * Extensible provider interface so an external AI model (e.g., Gemini, OpenAI, Anthropic)
 * can be plugged in strictly on the server via environment variables without ever
 * exposing keys to the browser or sending code without explicit user consent.
 */
export interface MigrationEngineProvider {
  readonly id: string;
  readonly name: string;
  readonly mode: "deterministic-demo" | "ai-provider";
  isConfigured(): boolean;
  migrate(files: ProjectFile[], options?: { targetMigration?: string }): Promise<MigrationSummary>;
}

interface DeterministicRule {
  id: string;
  title: string;
  description: string;
  category: FileChangeExplanation["category"];
  pattern: RegExp;
  replacement: string;
}

const PAYMENT_V1_TO_V2_RULES: DeterministicRule[] = [
  {
    id: "PF-001",
    title: "Upgrade SDK package to @payflow/sdk-v2",
    description: "Replaces deprecated @payflow/sdk-v1 import with the v2 typed client.",
    category: "config",
    pattern: /@payflow\/sdk-v1/g,
    replacement: "@payflow/sdk-v2",
  },
  {
    id: "PF-002",
    title: "Upgrade PayFlow base URL from /v1 to /v2",
    description: "Points HTTP calls to the active PayFlow API v2 base path.",
    category: "endpoint",
    pattern: /https:\/\/api\.payflow\.dev\/v1/g,
    replacement: "https://api.payflow.dev/v2",
  },
  {
    id: "PF-003",
    title: "Migrate SDK api_key option to bearerToken",
    description: "v2 removes static api_key initialization in favor of scoped bearerToken credentials.",
    category: "auth",
    pattern: /\bapi_key\s*:/g,
    replacement: "bearerToken:",
  },
  {
    id: "PF-004",
    title: "Replace X-API-Key header with Authorization Bearer",
    description: "Updates raw HTTP request headers to use standard OAuth2/Bearer authentication.",
    category: "auth",
    pattern: /["']X-API-Key["']\s*:\s*["']([^"']+)["']/g,
    replacement: '"Authorization": "Bearer $1"',
  },
  {
    id: "PF-004b",
    title: "Replace dynamic X-API-Key header with Authorization Bearer",
    description: "Updates dynamic HTTP request header expressions to use Bearer authentication.",
    category: "auth",
    pattern: /["']X-API-Key["']\s*:\s*([a-zA-Z0-9_.$()]+)/g,
    replacement: '"Authorization": `Bearer ${$1}`',
  },
  {
    id: "PF-005",
    title: "Update PayFlow API version pin header",
    description: "Bumps X-PayFlow-Version header from 2023-06-01 to 2026-01-01.",
    category: "config",
    pattern: /"2023-06-01"/g,
    replacement: '"2026-01-01"',
  },
  {
    id: "PF-006",
    title: "Migrate payment.createCharge() → payment.createPayment()",
    description: "Replaces removed v1 charge creation call with the unified v2 payment creation method.",
    category: "endpoint",
    pattern: /payment\.createCharge\s*\(/g,
    replacement: "payment.createPayment(",
  },
  {
    id: "PF-007",
    title: "Rename source_token → payment_method_token",
    description: "Aligns request payload with v2 tokenized payment method field.",
    category: "schema",
    pattern: /\bsource_token\s*:/g,
    replacement: "payment_method_token:",
  },
  {
    id: "PF-008",
    title: "Rename customer_ref → customer_id",
    description: "Standardizes customer identifier key across requests, query strings, and webhooks.",
    category: "schema",
    pattern: /\bcustomer_ref\b/g,
    replacement: "customer_id",
  },
  {
    id: "PF-009",
    title: "Migrate payment.getCharge() → payment.getPayment()",
    description: "Updates single-resource lookup from legacy charge entity to v2 payment entity.",
    category: "endpoint",
    pattern: /payment\.getCharge\s*\(/g,
    replacement: "payment.getPayment(",
  },
  {
    id: "PF-010",
    title: "Migrate REST paths /charges → /payments",
    description: "Rewrites direct fetch URLs targeting removed /v1/charges endpoints.",
    category: "endpoint",
    pattern: /\/charges(?=[/?`"'])/g,
    replacement: "/payments",
  },
  {
    id: "PF-011",
    title: "Update response schema charge_id → payment_id",
    description: "Remaps removed v1 response identifier field to v2 payment_id.",
    category: "schema",
    pattern: /\bcharge_id\b/g,
    replacement: "payment_id",
  },
  {
    id: "PF-012",
    title: "Update response schema amount_charged → amount_captured",
    description: "Remaps settled amount property to v2 canonical field name.",
    category: "schema",
    pattern: /\bamount_charged\b/g,
    replacement: "amount_captured",
  },
  {
    id: "PF-013",
    title: "Update refund fields reason_code → reason & refund_status → status",
    description: "Aligns refund request and response fields with v2 schema.",
    category: "schema",
    pattern: /\breason_code\s*:/g,
    replacement: "reason:",
  },
  {
    id: "PF-014",
    title: "Update refund response field refund_status → status",
    description: "Replaces legacy refund_status field with standard status enum.",
    category: "schema",
    pattern: /\brefund_status\b/g,
    replacement: "status",
  },
  {
    id: "PF-015",
    title: "Update collection payload key payload.charges → payload.payments",
    description: "Matches paginated v2 list response envelope.",
    category: "schema",
    pattern: /payload\.charges\b/g,
    replacement: "payload.payments",
  },
  {
    id: "PF-016",
    title: "Update invoice field created_timestamp → captured_at",
    description: "Maps Unix timestamp property to ISO-8601 captured_at in v2.",
    category: "schema",
    pattern: /\bcreated_timestamp\b/g,
    replacement: "captured_at",
  },
  {
    id: "PF-017",
    title: "Upgrade webhook HMAC verification SHA-1 → SHA-256",
    description: "Migrates deprecated SHA-1 webhook signature check to SHA-256 per v2 security spec.",
    category: "webhook",
    pattern: /createHmac\("sha1"/g,
    replacement: 'createHmac("sha256"',
  },
  {
    id: "PF-018",
    title: "Migrate webhook event charge.succeeded → payment.captured",
    description: "Updates v1 charge success event name to v2 payment lifecycle event.",
    category: "webhook",
    pattern: /"charge\.succeeded"/g,
    replacement: '"payment.captured"',
  },
  {
    id: "PF-019",
    title: "Migrate webhook event charge.failed → payment.failed",
    description: "Updates v1 charge failure event name to v2 payment lifecycle event.",
    category: "webhook",
    pattern: /"charge\.failed"/g,
    replacement: '"payment.failed"',
  },
  {
    id: "PF-020",
    title: "Migrate webhook event charge.refunded → payment.refunded",
    description: "Updates v1 charge refund event name to v2 payment lifecycle event.",
    category: "webhook",
    pattern: /"charge\.refunded"/g,
    replacement: '"payment.refunded"',
  },
  {
    id: "PF-021",
    title: "Update status check succeeded → captured",
    description: "Updates synchronous payment status comparison for v2 response enum.",
    category: "schema",
    pattern: /response\.status !== "succeeded"/g,
    replacement: 'response.status !== "captured"',
  },
  {
    id: "PF-022",
    title: "Update v1 inline comments to reflect v2 migration",
    description: "Keeps inline technical documentation accurate after migration.",
    category: "config",
    pattern: /Payment API v1 \(Legacy\)/g,
    replacement: "Payment API v2 (Migrated by API Guardian)",
  },
];

function computeLineDiffStats(original: string, migrated: string): { additions: number; deletions: number } {
  const origLines = original.split(/\r?\n/);
  const migLines = migrated.split(/\r?\n/);
  const maxLen = Math.max(origLines.length, migLines.length);
  let additions = 0;
  let deletions = 0;
  for (let i = 0; i < maxLen; i++) {
    if (origLines[i] !== migLines[i]) {
      if (origLines[i] !== undefined) deletions++;
      if (migLines[i] !== undefined) additions++;
    }
  }
  return { additions, deletions };
}

export class DeterministicPaymentV1ToV2Provider implements MigrationEngineProvider {
  readonly id = "deterministic-payment-v1-v2";
  readonly name = "Deterministic Rule Engine (Payment API v1 → v2 Demo)";
  readonly mode = "deterministic-demo" as const;

  isConfigured(): boolean {
    return true;
  }

  async migrate(
    files: ProjectFile[],
    options?: { targetMigration?: string }
  ): Promise<MigrationSummary> {
    const results: MigratedFileResult[] = [];
    let totalRulesApplied = 0;

    for (const file of files) {
      const originalLines = file.content.split(/\r?\n/);
      const migratedLines = [...originalLines];
      const explanations: FileChangeExplanation[] = [];

      for (let i = 0; i < migratedLines.length; i++) {
        let currentLine = migratedLines[i];

        for (const rule of PAYMENT_V1_TO_V2_RULES) {
          rule.pattern.lastIndex = 0;
          if (rule.pattern.test(currentLine)) {
            const before = currentLine;
            rule.pattern.lastIndex = 0;
            const after = currentLine.replace(rule.pattern, rule.replacement);
            if (after !== before) {
              currentLine = after;
              totalRulesApplied++;
              explanations.push({
                line: i + 1,
                ruleId: rule.id,
                title: rule.title,
                description: rule.description,
                before: before.trim(),
                after: after.trim(),
                category: rule.category,
              });
            }
          }
        }
        migratedLines[i] = currentLine;
      }

      const migratedContent = migratedLines.join("\n");
      const changed = migratedContent !== file.content;
      const { additions, deletions } = computeLineDiffStats(file.content, migratedContent);

      results.push({
        path: file.path,
        originalContent: file.content,
        migratedContent,
        changed,
        additions,
        deletions,
        explanations,
        reviewDecision: changed ? "accepted" : "pending",
      });
    }

    const filesModified = results.filter((r) => r.changed).length;
    const summaryText =
      filesModified > 0
        ? `Demonstration deterministic rules transformed ${filesModified} of ${files.length} files (${totalRulesApplied} targeted rule transformations) to migrate Payment API v1 calls, Bearer authentication, response fields, and SHA-256 webhooks to Payment API v2.`
        : `Scanned ${files.length} file(s) with deterministic Payment API v1 → v2 rules. No known v1 migration patterns matched; connect an external AI provider in Settings to migrate arbitrary third-party APIs.`;

    return {
      engineName: this.name,
      engineMode: this.mode,
      isDemoMigration: true,
      targetMigration: options?.targetMigration || "Payment API v1 → Payment API v2",
      filesAnalyzed: files.length,
      filesModified,
      totalRulesApplied,
      summaryText,
      files: results,
      completedAt: new Date().toISOString(),
    };
  }
}

/**
 * Placeholder server-side provider abstraction for future AI integration.
 * Reads configuration strictly from process.env on the server; never hardcodes keys.
 */
export class ExternalAIMigrationProvider implements MigrationEngineProvider {
  readonly id = "external-ai-provider";
  readonly name = "External AI Migration Engine (Server Configured)";
  readonly mode = "ai-provider" as const;

  isConfigured(): boolean {
    return Boolean(process.env.API_GUARDIAN_AI_API_KEY && process.env.API_GUARDIAN_AI_ENDPOINT);
  }

  async migrate(): Promise<MigrationSummary> {
    throw new Error(
      "External AI provider is not configured. Set API_GUARDIAN_AI_API_KEY and API_GUARDIAN_AI_ENDPOINT on the backend server, or use the local Deterministic Rule Engine."
    );
  }
}

export function getActiveMigrationProvider(): MigrationEngineProvider {
  // Always default to deterministic local rules unless server env explicitly enables AI provider
  const aiProvider = new ExternalAIMigrationProvider();
  if (process.env.API_GUARDIAN_ENABLE_AI === "true" && aiProvider.isConfigured()) {
    return aiProvider;
  }
  return new DeterministicPaymentV1ToV2Provider();
}

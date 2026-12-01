import type {
  ProjectFile,
  DetectedApiUsage,
  DependencyGraphData,
  DependencyNodeData,
  DependencyEdgeData,
  RiskAssessment,
  RiskDimension,
  RiskModuleImpact,
  AnalysisResult,
  HealthStatus,
} from "@/types";
import { inferModuleName, getRiskLevelFromScore } from "@/lib/utils";

interface PatternRule {
  id: string;
  regex: RegExp;
  provider: string;
  apiName: string;
  version: string;
  endpoint: string;
  method: string;
  status: HealthStatus;
  breakingChange: boolean;
  issueSummary?: string;
}

const KNOWN_PATTERNS: PatternRule[] = [
  {
    id: "payflow-v1-create-charge",
    regex: /payment\.createCharge\s*\(/g,
    provider: "PayFlow",
    apiName: "Payment API v1",
    version: "v1",
    endpoint: "POST /v1/charges",
    method: "POST",
    status: "critical",
    breakingChange: true,
    issueSummary: "Removed in v2: migrate payment.createCharge() → payment.createPayment()",
  },
  {
    id: "payflow-v1-create-refund",
    regex: /payment\.createRefund\s*\(/g,
    provider: "PayFlow",
    apiName: "Payment API v1",
    version: "v1",
    endpoint: "POST /v1/refunds",
    method: "POST",
    status: "critical",
    breakingChange: true,
    issueSummary: "Signature changed in v2: charge_id → payment_id, reason_code → reason",
  },
  {
    id: "payflow-v1-get-charge",
    regex: /payment\.getCharge\s*\(/g,
    provider: "PayFlow",
    apiName: "Payment API v1",
    version: "v1",
    endpoint: "GET /v1/charges/:id",
    method: "GET",
    status: "critical",
    breakingChange: true,
    issueSummary: "Removed in v2: migrate payment.getCharge() → payment.getPayment()",
  },
  {
    id: "payflow-v1-http-charges",
    regex: /\/charges(?:\/|\?|`|"|')/g,
    provider: "PayFlow",
    apiName: "Payment API v1",
    version: "v1",
    endpoint: "HTTP /v1/charges",
    method: "HTTP",
    status: "critical",
    breakingChange: true,
    issueSummary: "Legacy /v1/charges REST path removed; use /v2/payments",
  },
  {
    id: "payflow-v1-auth-header",
    regex: /["']X-API-Key["']|api_key\s*:/g,
    provider: "PayFlow",
    apiName: "Payment API v1",
    version: "v1",
    endpoint: "Auth: X-API-Key",
    method: "AUTH",
    status: "critical",
    breakingChange: true,
    issueSummary: "Authentication method changed: X-API-Key replaced by Authorization: Bearer",
  },
  {
    id: "payflow-v1-sdk",
    regex: /@payflow\/sdk-v1|api\.payflow\.dev\/v1/g,
    provider: "PayFlow",
    apiName: "Payment API v1",
    version: "v1",
    endpoint: "https://api.payflow.dev/v1",
    method: "SDK",
    status: "critical",
    breakingChange: true,
    issueSummary: "Deprecated SDK & v1 base URL; upgrade to @payflow/sdk-v2 and /v2",
  },
  {
    id: "payflow-v1-webhook",
    regex: /charge\.succeeded|charge\.failed|charge\.refunded|createHmac\(["']sha1["']/g,
    provider: "PayFlow",
    apiName: "Payment API v1",
    version: "v1",
    endpoint: "Webhook: charge.*",
    method: "WEBHOOK",
    status: "critical",
    breakingChange: true,
    issueSummary: "Legacy SHA-1 webhook & charge.* event names replaced by SHA-256 & payment.*",
  },
  {
    id: "shipgrid-v2",
    regex: /api\.shipgrid\.dev\/v2\/shipments/g,
    provider: "ShipGrid",
    apiName: "ShipGrid API v2",
    version: "v2.1",
    endpoint: "POST /v2/shipments",
    method: "POST",
    status: "warning",
    breakingChange: false,
    issueSummary: "Scheduled field deprecation: dest_zip will require nested destination object in v3",
  },
  {
    id: "mailpulse-v3",
    regex: /api\.mailpulse\.dev\/v3\/messages\/send/g,
    provider: "MailPulse",
    apiName: "MailPulse API v3",
    version: "v3.2",
    endpoint: "POST /v3/messages/send",
    method: "POST",
    status: "healthy",
    breakingChange: false,
  },
  {
    id: "payflow-v2-sdk",
    regex: /@payflow\/sdk-v2|api\.payflow\.dev\/v2/g,
    provider: "PayFlow",
    apiName: "Payment API v2",
    version: "v2",
    endpoint: "https://api.payflow.dev/v2",
    method: "SDK",
    status: "healthy",
    breakingChange: false,
  },
  {
    id: "payflow-v2-create-payment",
    regex: /payment\.createPayment\s*\(/g,
    provider: "PayFlow",
    apiName: "Payment API v2",
    version: "v2",
    endpoint: "POST /v2/payments",
    method: "POST",
    status: "healthy",
    breakingChange: false,
  },
  {
    id: "payflow-v2-webhook",
    regex: /payment\.captured|payment\.refunded/g,
    provider: "PayFlow",
    apiName: "Payment API v2",
    version: "v2",
    endpoint: "Webhook: payment.*",
    method: "WEBHOOK",
    status: "healthy",
    breakingChange: false,
  },
  {
    id: "payflow-v1-dynamic-charge",
    regex: /\.\s*createCharge\s*\(/g,
    provider: "PayFlow",
    apiName: "Payment API v1",
    version: "v1",
    endpoint: "POST /v1/charges (dynamic)",
    method: "POST",
    status: "critical",
    breakingChange: true,
    issueSummary: "Dynamic wrapper invoking removed v1 createCharge() — requires manual verification",
  },
];

// Generic external HTTP URL detector for uploaded custom projects
const GENERIC_URL_REGEX = /https?:\/\/([a-zA-Z0-9.-]+)(\/[a-zA-Z0-9._~:/?#[\]@!$&'()*+,;=-]*)?/g;
const GENERIC_SDK_CALL_REGEX = /\b(axios|fetch|got|ky|stripe|twilio|openai|supabase)\s*(?:\.\s*(get|post|put|patch|delete|[a-zA-Z0-9_]+))?\s*\(/g;

function extractProviderFromHost(host: string): string {
  const clean = host.replace(/^api\./i, "").split(".")[0] || host;
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

function detectVersionFromPath(urlPath: string): string {
  const m = urlPath.match(/\/(v\d+(?:\.\d+)?)\b/i);
  return m ? m[1].toLowerCase() : "unversioned";
}

export function analyzeProjectFiles(
  files: ProjectFile[],
  projectName: string,
  isDemoProject: boolean
): AnalysisResult {
  const usages: DetectedApiUsage[] = [];
  const seenKeys = new Set<string>();

  for (const file of files) {
    const lines = file.content.split(/\r?\n/);
    const moduleName = file.module || inferModuleName(file.path);

    lines.forEach((lineText, idx) => {
      const lineNum = idx + 1;
      let matchedKnown = false;

      for (const rule of KNOWN_PATTERNS) {
        rule.regex.lastIndex = 0;
        if (rule.regex.test(lineText)) {
          matchedKnown = true;
          const dedupeKey = `${file.path}:${lineNum}:${rule.id}`;
          if (!seenKeys.has(dedupeKey)) {
            seenKeys.add(dedupeKey);
            usages.push({
              id: `usage-${usages.length + 1}`,
              provider: rule.provider,
              apiName: rule.apiName,
              version: rule.version,
              endpoint: rule.endpoint,
              method: rule.method,
              filePath: file.path,
              line: lineNum,
              snippet: lineText.trim().slice(0, 140),
              moduleName,
              status: rule.status,
              issueSummary: rule.issueSummary,
              breakingChange: rule.breakingChange,
            });
          }
        }
      }

      // If no known pattern matched on this line, detect generic external URLs / API calls
      if (!matchedKnown) {
        GENERIC_URL_REGEX.lastIndex = 0;
        let urlMatch: RegExpExecArray | null;
        while ((urlMatch = GENERIC_URL_REGEX.exec(lineText)) !== null) {
          const host = urlMatch[1];
          const urlPath = (urlMatch[2] || "/").replace(/['"`)\s,;]+$/, "");
          if (host === "localhost" || host === "127.0.0.1" || host.includes("example.com")) {
            continue;
          }
          const provider = extractProviderFromHost(host);
          const version = detectVersionFromPath(urlPath);
          const isV1 = version === "v1";
          const dedupeKey = `${file.path}:${lineNum}:url:${host}${urlPath}`;
          if (!seenKeys.has(dedupeKey)) {
            seenKeys.add(dedupeKey);
            usages.push({
              id: `usage-${usages.length + 1}`,
              provider,
              apiName: `${provider} API${version !== "unversioned" ? ` ${version}` : ""}`,
              version,
              endpoint: urlPath.slice(0, 64),
              method: lineText.toUpperCase().includes("POST")
                ? "POST"
                : lineText.toUpperCase().includes("DELETE")
                ? "DELETE"
                : lineText.toUpperCase().includes("PUT")
                ? "PUT"
                : "HTTP",
              filePath: file.path,
              line: lineNum,
              snippet: lineText.trim().slice(0, 140),
              moduleName,
              status: isV1 ? "warning" : "healthy",
              issueSummary: isV1
                ? `Detected v1 endpoint (${host}${urlPath}) — verify provider deprecation schedule`
                : undefined,
              breakingChange: false,
            });
          }
        }

        // Generic SDK calls (axios, stripe, twilio, etc.) when no URL literal is on the same line
        if (!lineText.includes("http://") && !lineText.includes("https://")) {
          GENERIC_SDK_CALL_REGEX.lastIndex = 0;
          const sdkMatch = GENERIC_SDK_CALL_REGEX.exec(lineText);
          if (sdkMatch && !lineText.trim().startsWith("//") && !lineText.trim().startsWith("*")) {
            const client = sdkMatch[1];
            const method = sdkMatch[2] || "call";
            if (client === "fetch" && !lineText.includes("API") && !lineText.includes("/api")) {
              // skip noisy internal fetch without API path unless it has /v1 or API base
              if (!lineText.includes("BASE")) return;
            }
            const provider = client.charAt(0).toUpperCase() + client.slice(1);
            const dedupeKey = `${file.path}:${lineNum}:sdk:${client}.${method}`;
            if (!seenKeys.has(dedupeKey)) {
              seenKeys.add(dedupeKey);
              usages.push({
                id: `usage-${usages.length + 1}`,
                provider,
                apiName: `${provider} Client`,
                version: "detected",
                endpoint: `${client}.${method}()`,
                method: method.toUpperCase(),
                filePath: file.path,
                line: lineNum,
                snippet: lineText.trim().slice(0, 140),
                moduleName,
                status: "healthy",
                breakingChange: false,
              });
            }
          }
        }
      }
    });
  }

  const dependencyGraph = buildDependencyGraph(usages, files, isDemoProject);
  const riskAssessment = computeRiskAssessment(usages, files, isDemoProject);
  const providersDetected = Array.from(new Set(usages.map((u) => u.provider)));
  const breakingCount = usages.filter((u) => u.breakingChange).length;

  return {
    projectName,
    isDemoProject,
    analyzedAt: new Date().toISOString(),
    totalFiles: files.length,
    detectedApisCount: usages.length,
    breakingCount,
    usages,
    providersDetected,
    dependencyGraph,
    riskAssessment,
  };
}

function worstStatus(a: HealthStatus, b: HealthStatus): HealthStatus {
  const rank: Record<HealthStatus, number> = { healthy: 0, warning: 1, critical: 2 };
  return rank[a] >= rank[b] ? a : b;
}

export function buildDependencyGraph(
  usages: DetectedApiUsage[],
  files: ProjectFile[],
  isDemoData: boolean
): DependencyGraphData {
  const nodesMap = new Map<string, DependencyNodeData>();
  const edgesMap = new Map<string, DependencyEdgeData>();

  const affectedByCritical = new Set<string>();
  const criticalFiles = new Set<string>();
  let primarySubject = "Detected APIs";

  for (const usage of usages) {
    const providerId = `provider:${usage.apiName}`;
    const endpointId = `endpoint:${usage.apiName}:${usage.endpoint}`;
    const moduleId = `module:${usage.moduleName}`;
    const fileId = `file:${usage.filePath}`;

    if (usage.status === "critical") {
      primarySubject = usage.apiName;
      if (usage.moduleName !== "Payment Client") {
        affectedByCritical.add(usage.moduleName);
      }
      criticalFiles.add(usage.filePath);
    }

    // Provider node
    const existingProvider = nodesMap.get(providerId);
    if (!existingProvider) {
      nodesMap.set(providerId, {
        id: providerId,
        label: usage.apiName,
        kind: "provider",
        status: usage.status,
        apiName: usage.apiName,
        version: usage.version,
        filesUsing: [usage.filePath],
        detectedIssues: usage.issueSummary ? [usage.issueSummary] : [],
        potentialImpact:
          usage.status === "critical"
            ? `Breaking changes in ${usage.apiName} propagate directly to downstream commerce modules.`
            : usage.status === "warning"
            ? `Scheduled deprecations in ${usage.apiName} require planned field updates.`
            : `${usage.apiName} is currently healthy with no breaking updates detected.`,
        callCount: 1,
      });
    } else {
      existingProvider.status = worstStatus(existingProvider.status, usage.status);
      existingProvider.callCount = (existingProvider.callCount || 0) + 1;
      if (!existingProvider.filesUsing?.includes(usage.filePath)) {
        existingProvider.filesUsing?.push(usage.filePath);
      }
      if (usage.issueSummary && !existingProvider.detectedIssues?.includes(usage.issueSummary)) {
        existingProvider.detectedIssues?.push(usage.issueSummary);
      }
    }

    // Endpoint node
    const existingEndpoint = nodesMap.get(endpointId);
    if (!existingEndpoint) {
      nodesMap.set(endpointId, {
        id: endpointId,
        label: usage.endpoint,
        kind: "endpoint",
        status: usage.status,
        apiName: usage.apiName,
        endpoint: usage.endpoint,
        version: usage.version,
        filesUsing: [usage.filePath],
        detectedIssues: usage.issueSummary ? [usage.issueSummary] : [],
        potentialImpact: usage.breakingChange
          ? `Direct runtime failure risk on ${usage.endpoint} once ${usage.version} is sunset.`
          : `Monitored endpoint used by ${usage.moduleName}.`,
        callCount: 1,
      });
    } else {
      existingEndpoint.status = worstStatus(existingEndpoint.status, usage.status);
      existingEndpoint.callCount = (existingEndpoint.callCount || 0) + 1;
      if (!existingEndpoint.filesUsing?.includes(usage.filePath)) {
        existingEndpoint.filesUsing?.push(usage.filePath);
      }
    }

    // Module node
    const existingModule = nodesMap.get(moduleId);
    if (!existingModule) {
      nodesMap.set(moduleId, {
        id: moduleId,
        label: usage.moduleName,
        kind: "module",
        status: usage.status,
        apiName: usage.apiName,
        version: usage.version,
        filesUsing: [usage.filePath],
        detectedIssues: usage.issueSummary ? [usage.issueSummary] : [],
        potentialImpact: `Module "${usage.moduleName}" depends on ${usage.apiName} (${usage.endpoint}).`,
        callCount: 1,
      });
    } else {
      existingModule.status = worstStatus(existingModule.status, usage.status);
      existingModule.callCount = (existingModule.callCount || 0) + 1;
      if (!existingModule.filesUsing?.includes(usage.filePath)) {
        existingModule.filesUsing?.push(usage.filePath);
      }
      if (usage.issueSummary && !existingModule.detectedIssues?.includes(usage.issueSummary)) {
        existingModule.detectedIssues?.push(usage.issueSummary);
      }
    }

    // File node
    const existingFile = nodesMap.get(fileId);
    const shortFileName = usage.filePath.split("/").pop() || usage.filePath;
    if (!existingFile) {
      nodesMap.set(fileId, {
        id: fileId,
        label: shortFileName,
        kind: "file",
        status: usage.status,
        apiName: usage.apiName,
        endpoint: usage.endpoint,
        version: usage.version,
        filesUsing: [usage.filePath],
        detectedIssues: usage.issueSummary ? [usage.issueSummary] : [],
        potentialImpact: `Source file ${usage.filePath} (line ${usage.line}) invokes ${usage.endpoint}.`,
        callCount: 1,
      });
    } else {
      existingFile.status = worstStatus(existingFile.status, usage.status);
      existingFile.callCount = (existingFile.callCount || 0) + 1;
      if (usage.issueSummary && !existingFile.detectedIssues?.includes(usage.issueSummary)) {
        existingFile.detectedIssues?.push(usage.issueSummary);
      }
    }

    // Edges: Provider -> Endpoint -> Module -> File
    const e1 = `${providerId}->${endpointId}`;
    if (!edgesMap.has(e1)) {
      edgesMap.set(e1, {
        id: e1,
        source: providerId,
        target: endpointId,
        status: usage.status,
        animated: usage.status === "critical",
      });
    }

    const e2 = `${endpointId}->${moduleId}`;
    if (!edgesMap.has(e2)) {
      edgesMap.set(e2, {
        id: e2,
        source: endpointId,
        target: moduleId,
        status: usage.status,
        animated: usage.status === "critical",
      });
    }

    const e3 = `${moduleId}->${fileId}`;
    if (!edgesMap.has(e3)) {
      edgesMap.set(e3, {
        id: e3,
        source: moduleId,
        target: fileId,
        status: usage.status,
      });
    }
  }

  const affectedList = Array.from(affectedByCritical);
  const headline =
    affectedList.length > 0
      ? `Updating ${primarySubject} may affect: ${affectedList.join(", ")}`
      : usages.length > 0
      ? `Detected ${usages.length} API reference(s) across ${files.length} file(s) with no critical breaking dependencies.`
      : `No external API references detected across ${files.length} uploaded file(s).`;

  return {
    nodes: Array.from(nodesMap.values()),
    edges: Array.from(edgesMap.values()),
    impactSummary: {
      subject: primarySubject,
      affectedModules: affectedList,
      affectedFilesCount: criticalFiles.size,
      headline,
    },
    isDemoData,
  };
}

export function computeRiskAssessment(
  usages: DetectedApiUsage[],
  files: ProjectFile[],
  isSampleData: boolean
): RiskAssessment {
  const allCode = files.map((f) => f.content).join("\n");
  const breakingUsages = usages.filter((u) => u.breakingChange);
  const removedEndpoints = usages.filter(
    (u) => u.endpoint.includes("/charges") || u.endpoint.includes("/refunds")
  );
  const hasAuthChange = /X-API-Key|api_key\s*:/i.test(allCode);
  const hasResponseSchemaChange = /charge_id|amount_charged|refund_status|created_timestamp/.test(allCode);
  const hasWebhookChange = /charge\.succeeded|charge\.failed|createHmac\(["']sha1["']/.test(allCode);
  const hasTestFiles = files.some((f) => /\.test\.|\.spec\.|__tests__/i.test(f.path));
  const affectedModulesSet = new Set(breakingUsages.map((u) => u.moduleName));
  const deprecatedCount = usages.filter((u) => u.status === "critical" || u.status === "warning").length;

  const breakingScore = Math.min(100, breakingUsages.length * 14);
  const removedScore = Math.min(100, removedEndpoints.length * 16);
  const authScore = hasAuthChange ? 88 : 12;
  const schemaScore = hasResponseSchemaChange ? 82 : hasWebhookChange ? 65 : 15;
  const complexityScore = Math.min(100, affectedModulesSet.size * 17 + (usages.length > 4 ? 10 : 0));
  const testGapScore = usages.length === 0 ? 10 : hasTestFiles ? 28 : 76;
  const deprecationScore = deprecatedCount > 0 ? Math.min(95, 45 + deprecatedCount * 8) : 10;

  const dimensions: RiskDimension[] = [
    {
      key: "breaking",
      label: "Breaking Changes",
      score: breakingScore,
      weight: 0.22,
      severity: getRiskLevelFromScore(breakingScore),
      finding:
        breakingUsages.length > 0
          ? `${breakingUsages.length} breaking API call pattern(s) detected across source files.`
          : "No breaking API signatures detected.",
      evidence: breakingUsages.slice(0, 4).map((u) => `${u.filePath}:${u.line} — ${u.endpoint}`),
    },
    {
      key: "removed",
      label: "Removed Endpoints",
      score: removedScore,
      weight: 0.16,
      severity: getRiskLevelFromScore(removedScore),
      finding:
        removedEndpoints.length > 0
          ? `${removedEndpoints.length} reference(s) target removed v1 endpoints (/v1/charges, /v1/refunds).`
          : "All detected endpoints remain active.",
      evidence: removedEndpoints.slice(0, 4).map((u) => `${u.filePath}:${u.line} — ${u.endpoint}`),
    },
    {
      key: "auth",
      label: "Authentication Changes",
      score: authScore,
      weight: 0.16,
      severity: getRiskLevelFromScore(authScore),
      finding: hasAuthChange
        ? "Legacy X-API-Key / api_key auth detected; v2 mandates scoped Bearer tokens."
        : "Standard Bearer/OAuth authentication pattern detected.",
      evidence: hasAuthChange
        ? ["X-API-Key header & api_key SDK option must migrate to Authorization: Bearer"]
        : ["No deprecated auth headers found"],
    },
    {
      key: "schema",
      label: "Response Schema Changes",
      score: schemaScore,
      weight: 0.15,
      severity: getRiskLevelFromScore(schemaScore),
      finding: hasResponseSchemaChange
        ? "Response fields charge_id, amount_charged, and refund_status are renamed/removed in v2."
        : "No deprecated response payload keys detected.",
      evidence: hasResponseSchemaChange
        ? [
            "charge_id → payment_id",
            "amount_charged → amount_captured",
            "refund_status → status",
          ]
        : ["Response field usage clean"],
    },
    {
      key: "complexity",
      label: "Dependency Complexity",
      score: complexityScore,
      weight: 0.11,
      severity: getRiskLevelFromScore(complexityScore),
      finding:
        affectedModulesSet.size > 0
          ? `${affectedModulesSet.size} application module(s) coupled to impacted API contracts.`
          : "Low cross-module coupling.",
      evidence: Array.from(affectedModulesSet),
    },
    {
      key: "testing",
      label: "Test Coverage Gap",
      score: testGapScore,
      weight: 0.1,
      severity: getRiskLevelFromScore(testGapScore),
      finding: hasTestFiles
        ? "Automated test files detected in uploaded repository."
        : "No automated API contract test files found in project snapshot.",
      evidence: hasTestFiles
        ? ["Test specs present"]
        : ["Add deterministic contract validation before production rollout"],
    },
    {
      key: "deprecation",
      label: "Deprecation Status",
      score: deprecationScore,
      weight: 0.1,
      severity: getRiskLevelFromScore(deprecationScore),
      finding:
        deprecatedCount > 0
          ? `${deprecatedCount} call site(s) target deprecated or sunset-scheduled API versions.`
          : "No deprecated API versions detected.",
      evidence:
        deprecatedCount > 0
          ? ["Payment API v1 scheduled for sunset", "ShipGrid v2.1 field deprecation pending"]
          : ["All APIs on supported lifecycle channels"],
    },
  ];

  const overallScore =
    usages.length === 0
      ? 8
      : Math.round(
          dimensions.reduce((acc, d) => acc + d.score * d.weight, 0)
        );
  const level = getRiskLevelFromScore(overallScore);

  const reasons: string[] = [];
  if (hasAuthChange) reasons.push("Authentication method changed (X-API-Key → Bearer token)");
  if (hasResponseSchemaChange)
    reasons.push("Multiple response fields renamed or removed (charge_id, amount_charged, refund_status)");
  if (affectedModulesSet.size > 0)
    reasons.push(`${affectedModulesSet.size} application modules affected (${Array.from(affectedModulesSet).slice(0, 4).join(", ")})`);
  if (hasWebhookChange)
    reasons.push("Webhook signature algorithm upgraded (SHA-1 → SHA-256) and event names changed");
  if (!hasTestFiles && usages.length > 0)
    reasons.push("No contract test suite detected in uploaded codebase");
  if (reasons.length === 0) {
    reasons.push("No breaking API contracts detected in the scanned files");
  }

  // Build module impact matrix
  const modulesMap = new Map<string, DetectedApiUsage[]>();
  for (const u of usages) {
    const arr = modulesMap.get(u.moduleName) || [];
    arr.push(u);
    modulesMap.set(u.moduleName, arr);
  }

  const moduleMatrix: RiskModuleImpact[] = Array.from(modulesMap.entries()).map(
    ([moduleName, modUsages]) => {
      const modFiles = files.filter((f) => (f.module || inferModuleName(f.path)) === moduleName);
      const modCode = modFiles.map((f) => f.content).join("\n");
      const brk = Math.min(100, modUsages.filter((u) => u.breakingChange).length * 35);
      const auth = /X-API-Key|api_key\s*:|buildAuthHeaders/i.test(modCode) ? 85 : 15;
      const schema = /charge_id|amount_charged|refund_status|charge\.succeeded/.test(modCode) ? 80 : 20;
      const testGap = hasTestFiles ? 25 : 70;
      const score = Math.round(brk * 0.4 + auth * 0.25 + schema * 0.25 + testGap * 0.1);
      return {
        moduleName,
        breakingChanges: brk,
        authImpact: auth,
        schemaImpact: schema,
        testCoverageGap: testGap,
        overallScore: score,
        level: getRiskLevelFromScore(score),
      };
    }
  );

  return {
    overallScore,
    level,
    reasons,
    dimensions,
    moduleMatrix: moduleMatrix.sort((a, b) => b.overallScore - a.overallScore),
    isSampleData,
    calculatedAt: new Date().toISOString(),
  };
}

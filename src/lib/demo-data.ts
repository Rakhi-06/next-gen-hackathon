import type {
  ProjectFile,
  CostProviderOption,
  ApiAlternativeItem,
  DeprecationEntry,
  MigrationHistoryItem,
} from "@/types";

export interface DemoScenario {
  id: string;
  index: number;
  projectName: string;
  title: string;
  badge: string;
  outcomeType: "migration-success" | "validation-failure" | "all-healthy";
  description: string;
  files: ProjectFile[];
}

export const DEMO_PROJECT_NAME = "nexcart-commerce-web";

export const DEMO_PROJECT_FILES: ProjectFile[] = [
  {
    path: "src/lib/paymentClient.ts",
    name: "paymentClient.ts",
    language: "typescript",
    module: "Payment Client",
    size: 1084,
    content: `// NexCart Payment Gateway Client — PayFlow Payment API v1 (Legacy)
import { PaymentSDK } from "@payflow/sdk-v1";

export const PAYFLOW_API_BASE = "https://api.payflow.dev/v1";

export const payment = new PaymentSDK({
  baseUrl: PAYFLOW_API_BASE,
  api_key: process.env.PAYFLOW_API_KEY || "",
  timeoutMs: 8000,
});

export function buildAuthHeaders(apiKey: string): Record<string, string> {
  return {
    "Content-Type": "application/json",
    "X-API-Key": apiKey,
    "X-PayFlow-Version": "2023-06-01",
  };
}
`,
  },
  {
    path: "src/modules/checkout/processCheckout.ts",
    name: "processCheckout.ts",
    language: "typescript",
    module: "Checkout",
    size: 1462,
    content: `import { payment, PAYFLOW_API_BASE, buildAuthHeaders } from "@/lib/paymentClient";

export interface CheckoutInput {
  orderId: string;
  customerId: string;
  amount: number;
  currency: "INR" | "USD";
  cardToken: string;
}

export async function processCheckout(input: CheckoutInput) {
  // Payment API v1: createCharge is deprecated and removed in v2
  const response = await payment.createCharge({
    amount: input.amount,
    currency: input.currency,
    source_token: input.cardToken,
    customer_ref: input.customerId,
    metadata: { orderId: input.orderId },
  });

  if (response.status !== "succeeded") {
    throw new Error(\`Charge failed: \${response.error_message}\`);
  }

  // Secondary receipt confirmation call against v1 endpoint
  await fetch(\`\${PAYFLOW_API_BASE}/charges/\${response.charge_id}/receipt\`, {
    method: "POST",
    headers: buildAuthHeaders(process.env.PAYFLOW_API_KEY || ""),
    body: JSON.stringify({ order_id: input.orderId }),
  });

  return {
    transactionId: response.charge_id,
    capturedAmount: response.amount_charged,
    settled: true,
  };
}
`,
  },
  {
    path: "src/modules/refunds/issueRefund.ts",
    name: "issueRefund.ts",
    language: "typescript",
    module: "Refunds",
    size: 1125,
    content: `import { payment } from "@/lib/paymentClient";

export interface RefundRequest {
  chargeId: string;
  amount: number;
  reason: "customer_request" | "duplicate" | "fraud";
}

export async function issueRefund(req: RefundRequest) {
  // Payment API v1: createRefund expects charge_id and returns refund_status
  const refund = await payment.createRefund({
    charge_id: req.chargeId,
    amount: req.amount,
    reason_code: req.reason,
  });

  return {
    refundId: refund.refund_id,
    originalCharge: refund.charge_id,
    status: refund.refund_status,
  };
}
`,
  },
  {
    path: "src/modules/orders/fetchOrderHistory.ts",
    name: "fetchOrderHistory.ts",
    language: "typescript",
    module: "Order History",
    size: 980,
    content: `import { PAYFLOW_API_BASE, buildAuthHeaders } from "@/lib/paymentClient";

export async function fetchOrderPayments(customerId: string) {
  const res = await fetch(\`\${PAYFLOW_API_BASE}/charges?customer_ref=\${customerId}&limit=25\`, {
    method: "GET",
    headers: buildAuthHeaders(process.env.PAYFLOW_API_KEY || ""),
  });

  if (!res.ok) {
    throw new Error("Unable to fetch payment history from Payment API v1");
  }

  const payload = await res.json();
  return (payload.charges || []).map((item: any) => ({
    id: item.charge_id,
    amount: item.amount_charged,
    currency: item.currency,
    status: item.status,
  }));
}
`,
  },
  {
    path: "src/modules/invoices/generateInvoice.ts",
    name: "generateInvoice.ts",
    language: "typescript",
    module: "Invoice Generation",
    size: 1090,
    content: `import { payment } from "@/lib/paymentClient";

export async function generateTaxInvoice(chargeId: string, taxRate = 0.18) {
  // Fetches charge details from Payment API v1
  const charge = await payment.getCharge({
    charge_id: chargeId,
    expand_receipt: true,
  });

  const subtotal = charge.amount_charged;
  const tax = Math.round(subtotal * taxRate);

  return {
    invoiceRef: \`INV-\${charge.charge_id}\`,
    subtotal,
    tax,
    total: subtotal + tax,
    paidAt: charge.created_timestamp,
    currency: charge.currency,
  };
}
`,
  },
  {
    path: "src/modules/webhooks/paymentWebhook.ts",
    name: "paymentWebhook.ts",
    language: "typescript",
    module: "Webhook Processor",
    size: 1210,
    content: `import crypto from "crypto";

export interface PayFlowWebhookEvent {
  type: string;
  data: {
    charge_id: string;
    amount_charged: number;
    customer_ref: string;
  };
}

export function verifyWebhookSignature(rawBody: string, headerSig: string, secret: string) {
  // Payment API v1 used legacy SHA1 HMAC header X-PayFlow-Sig
  const expected = crypto.createHmac("sha1", secret).update(rawBody).digest("hex");
  return expected === headerSig;
}

export async function handlePaymentWebhook(event: PayFlowWebhookEvent) {
  switch (event.type) {
    case "charge.succeeded":
      return { action: "fulfill_order", id: event.data.charge_id };
    case "charge.failed":
      return { action: "notify_failure", id: event.data.charge_id };
    case "charge.refunded":
      return { action: "update_ledger", id: event.data.charge_id };
    default:
      return { action: "ignored", id: event.data.charge_id };
  }
}
`,
  },
  {
    path: "src/modules/notifications/sendReceiptEmail.ts",
    name: "sendReceiptEmail.ts",
    language: "typescript",
    module: "Notifications",
    size: 620,
    content: `// Healthy integration — MailPulse API v3
export async function sendReceiptEmail(to: string, invoiceRef: string, total: number) {
  const res = await fetch("https://api.mailpulse.dev/v3/messages/send", {
    method: "POST",
    headers: {
      Authorization: \`Bearer \${process.env.MAILPULSE_TOKEN}\`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ to, template: "order-receipt", vars: { invoiceRef, total } }),
  });
  return res.ok;
}
`,
  },
  {
    path: "src/modules/shipping/createShipment.ts",
    name: "createShipment.ts",
    language: "typescript",
    module: "Fulfillment",
    size: 680,
    content: `// Warning integration — ShipGrid API v2.1 (minor field deprecation scheduled)
export async function createShipment(orderId: string, postalCode: string) {
  const res = await fetch("https://api.shipgrid.dev/v2/shipments", {
    method: "POST",
    headers: {
      Authorization: \`Bearer \${process.env.SHIPGRID_TOKEN}\`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ order_ref: orderId, dest_zip: postalCode, carrier_mode: "express" }),
  });
  return res.json();
}
`,
  },
];

// DEMO SCENARIO 2: Critical Risk + Real Validation Failure Case
export const DEMO_FAILURE_FILES: ProjectFile[] = [
  {
    path: "src/core/billingGateway.ts",
    name: "billingGateway.ts",
    language: "typescript",
    module: "Payment Client",
    size: 940,
    content: `// FinPulse Billing Gateway — Legacy Payment API v1 + Dynamic Header Construction
import { PaymentSDK } from "@payflow/sdk-v1";

export const LEGACY_HOST = "https://api.payflow.dev/v1";

export const payment = new PaymentSDK({
  baseUrl: LEGACY_HOST,
  api_key: process.env.FINPULSE_PAYFLOW_KEY || "",
});

export function buildLegacyHeaders(token: string) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  // Dynamic bracket header assignment cannot be blindly rewritten without review
  headers["X-API-Key"] = token;
  return headers;
}
`,
  },
  {
    path: "src/modules/payouts/batchSettlement.ts",
    name: "batchSettlement.ts",
    language: "typescript",
    module: "Checkout",
    size: 1320,
    content: `import { payment, LEGACY_HOST, buildLegacyHeaders } from "@/core/billingGateway";

export async function runBatchSettlement(merchantId: string, amount: number) {
  // Standard v1 SDK call (migrated automatically)
  const settled = await payment.createCharge({
    amount,
    currency: "USD",
    source_token: "tok_merchant_vault",
    customer_ref: merchantId,
  });

  // UNSAFE CUSTOM WRAPPER: dynamic client & raw v1 charge path require manual intervention
  const rawLegacyClient: any = payment;
  const legacyCheck = await rawLegacyClient.createCharge({
    amount,
    currency: "USD",
  });

  const legacyUrl = LEGACY_HOST + "/charges/" + legacyCheck.charge_id + "/settle";
  await fetch(legacyUrl, {
    method: "POST",
    headers: buildLegacyHeaders(process.env.FINPULSE_PAYFLOW_KEY || ""),
  });

  return {
    settlementId: settled.charge_id,
    captured: settled.amount_charged,
  };
}
`,
  },
  {
    path: "src/modules/subscriptions/renewPlan.ts",
    name: "renewPlan.ts",
    language: "typescript",
    module: "Order History",
    size: 860,
    content: `import { payment } from "@/core/billingGateway";

export async function renewSubscription(subscriptionId: string, amount: number) {
  const result = await payment.createCharge({
    amount,
    currency: "INR",
    source_token: "tok_recurring_mandate",
    customer_ref: subscriptionId,
  });

  return {
    renewalId: result.charge_id,
    billedAmount: result.amount_charged,
  };
}
`,
  },
  {
    path: "src/modules/disputes/handleDispute.ts",
    name: "handleDispute.ts",
    language: "typescript",
    module: "Refunds",
    size: 790,
    content: `import { payment } from "@/core/billingGateway";

export async function reverseDisputedCharge(chargeId: string, amount: number) {
  const refund = await payment.createRefund({
    charge_id: chargeId,
    amount,
    reason_code: "fraud",
  });

  return {
    refundId: refund.refund_id,
    status: refund.refund_status,
  };
}
`,
  },
  {
    path: "src/modules/webhooks/legacySigner.ts",
    name: "legacySigner.ts",
    language: "typescript",
    module: "Webhook Processor",
    size: 980,
    content: `import crypto from "crypto";

export function verifyLegacyWebhook(payload: string, sig: string, secret: string) {
  // Single-quoted SHA-1 legacy verifier — triggers validation security failure
  const digest = crypto.createHmac('sha1', secret).update(payload).digest('hex');
  return digest === sig;
}

export function routeLegacyEvent(event: { type: string; data: { charge_id: string } }) {
  if (event.type === 'charge.succeeded') {
    return { status: "needs_manual_v2_event_mapping", id: event.data.charge_id };
  }
  return { status: "ignored" };
}
`,
  },
];

// DEMO SCENARIO 3: Already Compliant v2 Codebase — All-Success / Low Risk Case
export const DEMO_ALL_SUCCESS_FILES: ProjectFile[] = [
  {
    path: "src/lib/payflowV2Client.ts",
    name: "payflowV2Client.ts",
    language: "typescript",
    module: "Payment Client",
    size: 720,
    content: `// CloudPulse Storefront — Compliant PayFlow Payment API v2 Client
import { PaymentSDK } from "@payflow/sdk-v2";

export const PAYFLOW_V2_BASE = "https://api.payflow.dev/v2";

export const payment = new PaymentSDK({
  baseUrl: PAYFLOW_V2_BASE,
  bearerToken: process.env.PAYFLOW_BEARER_TOKEN || "",
  timeoutMs: 6000,
});

export function buildV2Headers(token: string): Record<string, string> {
  return {
    "Content-Type": "application/json",
    Authorization: \`Bearer \${token}\`,
    "X-PayFlow-Version": "2026-01-01",
  };
}
`,
  },
  {
    path: "src/modules/checkout/createPaymentV2.ts",
    name: "createPaymentV2.ts",
    language: "typescript",
    module: "Checkout",
    size: 980,
    content: `import { payment } from "@/lib/payflowV2Client";

export async function createCheckoutPayment(input: {
  orderId: string;
  customerId: string;
  amount: number;
  currency: "INR" | "USD";
  paymentMethodToken: string;
}) {
  const response = await payment.createPayment({
    amount: input.amount,
    currency: input.currency,
    payment_method_token: input.paymentMethodToken,
    customer_id: input.customerId,
    idempotencyKey: \`order_\${input.orderId}\`,
  });

  return {
    transactionId: response.payment_id,
    capturedAmount: response.amount_captured,
    status: response.status,
  };
}
`,
  },
  {
    path: "src/modules/checkout/createPaymentV2.test.ts",
    name: "createPaymentV2.test.ts",
    language: "typescript",
    module: "Checkout",
    size: 560,
    content: `// Contract Test Suite — Payment API v2 Checkout Verification
import { createCheckoutPayment } from "./createPaymentV2";

export async function runContractSmokeCheck() {
  const samplePayload = {
    orderId: "ord_1001",
    customerId: "cus_902",
    amount: 2499,
    currency: "INR" as const,
    paymentMethodToken: "pm_card_demo",
  };
  return typeof createCheckoutPayment === "function" && samplePayload.amount > 0;
}
`,
  },
  {
    path: "src/modules/webhooks/verifySha256Webhook.ts",
    name: "verifySha256Webhook.ts",
    language: "typescript",
    module: "Webhook Processor",
    size: 740,
    content: `import crypto from "crypto";

export function verifyWebhookV2(rawBody: string, signature: string, secret: string) {
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  return expected === signature;
}

export function handleWebhookV2(event: { type: string; data: { payment_id: string } }) {
  switch (event.type) {
    case "payment.captured":
      return { action: "fulfill_order", id: event.data.payment_id };
    case "payment.refunded":
      return { action: "sync_refund", id: event.data.payment_id };
    default:
      return { action: "ignored", id: event.data.payment_id };
  }
}
`,
  },
  {
    path: "src/modules/notifications/dispatchReceipt.ts",
    name: "dispatchReceipt.ts",
    language: "typescript",
    module: "Notifications",
    size: 580,
    content: `// Healthy LTS integration — MailPulse API v3
export async function dispatchReceipt(to: string, paymentId: string) {
  const res = await fetch("https://api.mailpulse.dev/v3/messages/send", {
    method: "POST",
    headers: {
      Authorization: \`Bearer \${process.env.MAILPULSE_TOKEN}\`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ to, template: "v2-payment-receipt", vars: { paymentId } }),
  });
  return res.ok;
}
`,
  },
];

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: "demo-migration-success",
    index: 0,
    projectName: "nexcart-commerce-web",
    title: "High-Risk Storefront → Clean v2 Migration (All Checks Pass)",
    badge: "Migration Success Demo",
    outcomeType: "migration-success",
    description:
      "E-commerce app on deprecated Payment API v1 (High Risk). Deterministic rules cleanly migrate all 6 impacted files to v2 and pass all validation checks.",
    files: DEMO_PROJECT_FILES,
  },
  {
    id: "demo-validation-failure",
    index: 1,
    projectName: "finpulse-billing-legacy",
    title: "Critical-Risk Billing → Validation Failure Gate (Failed Step Demo)",
    badge: "Failed Step & Risk Demo",
    outcomeType: "validation-failure",
    description:
      "Fintech billing service with Critical Risk (80+) and unsafe dynamic wrappers, bracket headers, and single-quoted SHA-1 webhooks — triggers real Step 05 validation failures requiring review.",
    files: DEMO_FAILURE_FILES,
  },
  {
    id: "demo-all-healthy",
    index: 2,
    projectName: "cloudpulse-store-v2",
    title: "Compliant Payment API v2 App → Low Risk & 100% Green Checks",
    badge: "All-Success Healthy Demo",
    outcomeType: "all-healthy",
    description:
      "Modern storefront already using PayFlow v2, Bearer auth, Idempotency-Key, SHA-256 webhooks, contract tests, and MailPulse v3 — Low Risk and 100% passed validation.",
    files: DEMO_ALL_SUCCESS_FILES,
  },
];

export const SAMPLE_COST_PROVIDERS: CostProviderOption[] = [
  {
    id: "payflow-v1",
    name: "PayFlow Payment API v1 (Legacy Sample)",
    category: "Payments",
    baseMonthlyFee: 299,
    perThousandRequests: 1.85,
    includedRequests: 50_000,
    overageMultiplier: 1.25,
    latencyMs: 240,
    sla: "99.9%",
    isSamplePricing: true,
    notes: "Sample pricing includes legacy maintenance surcharge applied to v1 accounts.",
  },
  {
    id: "payflow-v2",
    name: "PayFlow Payment API v2 (Recommended Sample)",
    category: "Payments",
    baseMonthlyFee: 199,
    perThousandRequests: 1.15,
    includedRequests: 100_000,
    overageMultiplier: 1.0,
    latencyMs: 112,
    sla: "99.99%",
    isSamplePricing: true,
    notes: "Sample v2 tiered pricing with higher included quota and lower per-request cost.",
  },
  {
    id: "clearpay-cloud",
    name: "ClearPay Unified API (Sample Alternative)",
    category: "Payments",
    baseMonthlyFee: 149,
    perThousandRequests: 1.35,
    includedRequests: 75_000,
    overageMultiplier: 1.05,
    latencyMs: 138,
    sla: "99.95%",
    isSamplePricing: true,
    notes: "Fictional sample pricing for multi-currency regional payment routing.",
  },
  {
    id: "ledgercore-direct",
    name: "LedgerCore Direct API (Sample Enterprise)",
    category: "Payments",
    baseMonthlyFee: 450,
    perThousandRequests: 0.72,
    includedRequests: 250_000,
    overageMultiplier: 0.9,
    latencyMs: 95,
    sla: "99.995%",
    isSamplePricing: true,
    notes: "Fictional high-volume sample tier optimized above 500k monthly calls.",
  },
];

export const SAMPLE_API_ALTERNATIVES: ApiAlternativeItem[] = [
  {
    id: "payflow-v2",
    name: "PayFlow Payment API v2",
    vendor: "PayFlow Labs (Sample)",
    category: "Payments",
    version: "2.4.0",
    isSampleData: true,
    compatibilityScore: 94,
    compatibilityEvidence: [
      "Direct 1:1 method mapping for createCharge → createPayment and createRefund → refunds.create",
      "Same merchant account, settlement ledger, and customer IDs preserved",
      "Automated deterministic codemod rules cover 100% of detected NexCart v1 calls",
    ],
    authMethod: "OAuth2 / Bearer Token (Scoped)",
    pricingTier: "Sample: $199/mo + $1.15 / 1k req",
    avgLatencyMs: 112,
    docsQuality: "Comprehensive",
    migrationDifficulty: "Low",
    whyRecommended:
      "Lowest engineering lift for NexCart: preserves existing merchant tokens and customer vault while eliminating v1 sunset exposure and cutting sample request overhead by ~38%.",
    strengths: [
      "Native idempotency keys and SHA-256 webhook verification",
      "Sub-120ms p95 global edge endpoints",
      "Zero data migration required for saved customer tokens",
    ],
    tradeoffs: [
      "Requires replacing X-API-Key header with Bearer auth across 4 modules",
      "Webhook payload renames charge_id → payment_id",
    ],
    migrationSteps: [
      "Upgrade SDK dependency from @payflow/sdk-v1 to @payflow/sdk-v2",
      "Replace X-API-Key header helper with Authorization: Bearer token",
      "Migrate createCharge, getCharge, and createRefund signatures",
      "Update webhook HMAC verifier from SHA-1 to SHA-256 and remap event types",
      "Run deterministic schema checks across Checkout, Refunds, Orders, and Invoices",
    ],
    supportedFeatures: {
      "Idempotency Keys": true,
      "SHA-256 Webhooks": true,
      "Multi-Currency INR/USD": true,
      "Instant Refunds": true,
      "Drop-in Token Reuse": true,
      "Sandbox Replay": true,
    },
  },
  {
    id: "clearpay-unified",
    name: "ClearPay Unified API",
    vendor: "ClearPay Financial (Sample)",
    category: "Payments",
    version: "3.1.2",
    isSampleData: true,
    compatibilityScore: 79,
    compatibilityEvidence: [
      "REST resource model aligns with checkout & refund workflows",
      "Supports INR & USD settlement with regional UPI/card routing",
      "Requires re-tokenizing stored card tokens via vault import job",
    ],
    authMethod: "Bearer JWT + mTLS Optional",
    pricingTier: "Sample: $149/mo + $1.35 / 1k req",
    avgLatencyMs: 138,
    docsQuality: "Strong",
    migrationDifficulty: "Medium",
    whyRecommended:
      "Strong vendor-diversification candidate with lower sample base fee and built-in multi-region failover routing for e-commerce checkouts.",
    strengths: [
      "Lower entry base cost for mid-volume storefronts",
      "Built-in smart retry engine for soft card declines",
      "Clean OpenAPI 3.1 typed SDK",
    ],
    tradeoffs: [
      "Card vault token migration requires coordination window",
      "Different refund reason taxonomy needs adapter mapping",
    ],
    migrationSteps: [
      "Provision ClearPay merchant sandbox credentials",
      "Implement PaymentAdapter interface to decouple Checkout & Refunds",
      "Schedule card token vault migration batch",
      "Map webhook events and deploy dual-write shadow verification",
    ],
    supportedFeatures: {
      "Idempotency Keys": true,
      "SHA-256 Webhooks": true,
      "Multi-Currency INR/USD": true,
      "Instant Refunds": true,
      "Drop-in Token Reuse": false,
      "Sandbox Replay": true,
    },
  },
  {
    id: "ledgercore-direct",
    name: "LedgerCore Direct API",
    vendor: "LedgerCore Systems (Sample)",
    category: "Payments",
    version: "4.0.0",
    isSampleData: true,
    compatibilityScore: 68,
    compatibilityEvidence: [
      "Double-entry ledger primitives cover invoices & refunds natively",
      "Event-driven async capture flow differs from synchronous v1 charges",
      "Requires refactoring Checkout into a two-phase intent + capture flow",
    ],
    authMethod: "Signed Request + Ed25519 Key",
    pricingTier: "Sample: $450/mo + $0.72 / 1k req",
    avgLatencyMs: 95,
    docsQuality: "Comprehensive",
    migrationDifficulty: "High",
    whyRecommended:
      "Best suited once monthly volume exceeds 500k requests or when built-in tax ledger reconciliation becomes a core requirement.",
    strengths: [
      "Fastest p95 latency (95ms) and lowest marginal unit cost at scale",
      "Built-in tax invoice & double-entry audit ledger",
      "99.995% multi-region active-active SLA",
    ],
    tradeoffs: [
      "High upfront refactor across Checkout and Webhook Processor",
      "Ed25519 request signing requires key rotation pipeline",
    ],
    migrationSteps: [
      "Introduce PaymentIntent state machine in Checkout module",
      "Configure Ed25519 signing keys in secrets manager",
      "Replace invoice calculation layer with LedgerCore native tax receipts",
      "Build integration tests for async settlement webhooks",
    ],
    supportedFeatures: {
      "Idempotency Keys": true,
      "SHA-256 Webhooks": true,
      "Multi-Currency INR/USD": true,
      "Instant Refunds": true,
      "Drop-in Token Reuse": false,
      "Sandbox Replay": false,
    },
  },
  {
    id: "shipgrid-v3",
    name: "ShipGrid Fulfillment API v3",
    vendor: "ShipGrid Logistics (Sample)",
    category: "Fulfillment",
    version: "3.0.1",
    isSampleData: true,
    compatibilityScore: 91,
    compatibilityEvidence: [
      "Replaces deprecated dest_zip field with structured destination.postal_code",
      "Uses identical Bearer token authentication already present in createShipment.ts",
    ],
    authMethod: "Bearer Token",
    pricingTier: "Sample: $89/mo + $0.45 / 1k req",
    avgLatencyMs: 145,
    docsQuality: "Strong",
    migrationDifficulty: "Low",
    whyRecommended:
      "Seamless in-family upgrade for NexCart's Fulfillment module before ShipGrid v2 field deprecation takes effect.",
    strengths: [
      "Minimal single-file change in src/modules/shipping/createShipment.ts",
      "Adds live carrier rate comparison in same request",
    ],
    tradeoffs: [
      "Nested address object schema requires payload update",
    ],
    migrationSteps: [
      "Update endpoint URL from /v2/shipments to /v3/shipments",
      "Nest dest_zip under destination.postal_code",
      "Verify express carrier SLA response field",
    ],
    supportedFeatures: {
      "Idempotency Keys": true,
      "SHA-256 Webhooks": true,
      "Multi-Currency INR/USD": false,
      "Instant Refunds": false,
      "Drop-in Token Reuse": true,
      "Sandbox Replay": true,
    },
  },
];

export const SAMPLE_DEPRECATIONS: DeprecationEntry[] = [
  {
    id: "dep-payflow-v1",
    apiName: "PayFlow Payment API",
    provider: "PayFlow Labs (Sample)",
    currentVersion: "v1 (2023-06-01)",
    recommendedVersion: "v2 (2026-01-01)",
    status: "Deprecated",
    announcedDate: "2026-06-15 (Sample)",
    endOfSupportDate: "2027-02-28 (Sample)",
    daysRemaining: 89,
    isSampleData: true,
    affectedModules: ["Checkout", "Refunds", "Order History", "Invoice Generation", "Webhook Processor"],
    recommendedAction: "Migrate to Payment API v2 using Migration Studio",
    breakingChanges: [
      "Removed endpoint: POST /v1/charges replaced by POST /v2/payments",
      "Authentication changed: X-API-Key header removed in favor of Authorization: Bearer",
      "Response schema: charge_id → payment_id and amount_charged → amount_captured",
      "Webhook signing upgraded from HMAC-SHA1 to HMAC-SHA256 with renamed event names",
    ],
    releaseNotes: [
      "v2.4.0: Unified Payment Intents & immediate capture endpoint (/v2/payments)",
      "v2.3.0: Mandatory Idempotency-Key support for safe network retries",
      "v2.0.0: Deprecated legacy /v1/charges, /v1/refunds, and X-API-Key header authentication",
    ],
    watched: true,
  },
  {
    id: "dep-shipgrid-v2",
    apiName: "ShipGrid Fulfillment API",
    provider: "ShipGrid Logistics (Sample)",
    currentVersion: "v2.1",
    recommendedVersion: "v3.0",
    status: "Sunset Scheduled",
    announcedDate: "2026-09-01 (Sample)",
    endOfSupportDate: "2027-06-30 (Sample)",
    daysRemaining: 211,
    isSampleData: true,
    affectedModules: ["Fulfillment"],
    recommendedAction: "Replace flat dest_zip field with structured destination object in v3",
    breakingChanges: [
      "Field dest_zip deprecated in favor of destination.postal_code",
      "carrier_mode string enum replaced by service_level_code",
    ],
    releaseNotes: [
      "v3.0.1: Structured international address validation enabled by default",
      "v2.1.8: Added deprecation warning headers for flat address properties",
    ],
    watched: true,
  },
  {
    id: "dep-mailpulse-v3",
    apiName: "MailPulse Transactional API",
    provider: "MailPulse Cloud (Sample)",
    currentVersion: "v3.2",
    recommendedVersion: "v3.2 (Latest)",
    status: "Healthy",
    announcedDate: "No deprecation scheduled",
    endOfSupportDate: "LTS through 2028 (Sample)",
    daysRemaining: 730,
    isSampleData: true,
    affectedModules: ["Notifications"],
    recommendedAction: "No migration required — monitor minor SDK patches",
    breakingChanges: [],
    releaseNotes: [
      "v3.2.0: Added template localization and improved bounce webhook delivery",
    ],
    watched: true,
  },
  {
    id: "dep-authbridge-v1",
    apiName: "AuthBridge Token Introspection",
    provider: "AuthBridge Identity (Sample)",
    currentVersion: "v1.4",
    recommendedVersion: "v2.0",
    status: "Active — Breaking Update",
    announcedDate: "2026-10-12 (Sample)",
    endOfSupportDate: "2027-04-15 (Sample)",
    daysRemaining: 135,
    isSampleData: true,
    affectedModules: ["Authentication"],
    recommendedAction: "Switch from opaque query token check to RFC 7662 POST introspection",
    breakingChanges: [
      "GET /v1/verify?token= disabled for security compliance",
      "Requires POST /v2/introspect with client_assertion JWT",
    ],
    releaseNotes: [
      "v2.0.0: Enforced POST-only token introspection to prevent URL log leakage",
    ],
    watched: false,
  },
];

export const SAMPLE_MIGRATION_HISTORY: MigrationHistoryItem[] = [
  {
    id: "mig-hist-001",
    projectName: "nexcart-commerce-web",
    migrationTitle: "MailPulse v2 → v3 Transactional Templates",
    timestamp: "2026-11-18 14:22 UTC (Sample)",
    status: "Exported",
    riskBefore: 44,
    riskAfter: 12,
    filesModified: 2,
    checksPassed: 6,
    checksTotal: 6,
    isSampleRecord: true,
    engineUsed: "Deterministic Rule Engine",
  },
  {
    id: "mig-hist-002",
    projectName: "nexcart-commerce-web",
    migrationTitle: "ShipGrid v1.9 → v2.1 Rate Lookup Upgrade",
    timestamp: "2026-10-29 09:45 UTC (Sample)",
    status: "Completed",
    riskBefore: 56,
    riskAfter: 18,
    filesModified: 3,
    checksPassed: 8,
    checksTotal: 8,
    isSampleRecord: true,
    engineUsed: "Deterministic Rule Engine",
  },
];

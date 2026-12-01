import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { RiskLevel, HealthStatus } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getLanguageFromPath(filePath: string): string {
  const lower = filePath.toLowerCase();
  if (lower.endsWith(".ts") || lower.endsWith(".tsx")) return "typescript";
  if (lower.endsWith(".js") || lower.endsWith(".jsx") || lower.endsWith(".mjs")) return "javascript";
  if (lower.endsWith(".py")) return "python";
  if (lower.endsWith(".json")) return "json";
  if (lower.endsWith(".yaml") || lower.endsWith(".yml")) return "yaml";
  if (lower.endsWith(".md")) return "markdown";
  if (lower.endsWith(".env") || lower.includes(".env.")) return "plaintext";
  if (lower.endsWith(".go")) return "go";
  if (lower.endsWith(".java")) return "java";
  return "plaintext";
}

export function inferModuleName(filePath: string): string {
  const normalized = filePath.replace(/\\/g, "/").toLowerCase();
  if (normalized.includes("checkout")) return "Checkout";
  if (normalized.includes("refund")) return "Refunds";
  if (normalized.includes("order")) return "Order History";
  if (normalized.includes("invoice")) return "Invoice Generation";
  if (normalized.includes("webhook")) return "Webhook Processor";
  if (normalized.includes("payment") || normalized.includes("client") || normalized.includes("sdk")) return "Payment Client";
  if (normalized.includes("auth")) return "Authentication";
  if (normalized.includes("shipping")) return "Fulfillment";
  if (normalized.includes("notify") || normalized.includes("email")) return "Notifications";
  const parts = normalized.split("/").filter(Boolean);
  if (parts.length > 1) {
    const dir = parts[parts.length - 2];
    return dir.charAt(0).toUpperCase() + dir.slice(1);
  }
  return "Core Application";
}

export function getRiskLevelFromScore(score: number): RiskLevel {
  if (score >= 80) return "Critical";
  if (score >= 60) return "High";
  if (score >= 35) return "Medium";
  return "Low";
}

export function getRiskBadgeClasses(level: RiskLevel): string {
  switch (level) {
    case "Critical":
      return "bg-[#FB7185]/15 text-[#FB7185] border-[#FB7185]/35";
    case "High":
      return "bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/35";
    case "Medium":
      return "bg-[#22D3EE]/15 text-[#0891B2] dark:text-[#22D3EE] border-[#22D3EE]/35";
    case "Low":
      return "bg-[#10B981]/15 text-[#10B981] border-[#10B981]/35";
  }
}

export function getHealthColor(status: HealthStatus): string {
  switch (status) {
    case "critical":
      return "#FB7185";
    case "warning":
      return "#F59E0B";
    case "healthy":
      return "#10B981";
  }
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value >= 1000 ? 0 : 2,
  }).format(value);
}

export function formatCompactNumber(num: number): string {
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(num);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

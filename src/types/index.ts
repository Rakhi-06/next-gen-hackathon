export type ThemeMode = "dark" | "light";

export type AuthMode = "demo" | "local-session";

export type HealthStatus = "healthy" | "warning" | "critical";

export type RiskLevel = "Low" | "Medium" | "High" | "Critical";

export type WorkflowStepId = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type StepStatus = "completed" | "processing" | "pending" | "failed";

export interface ProjectFile {
  path: string;
  name: string;
  language: string;
  content: string;
  size: number;
  module?: string;
}

export interface DetectedApiUsage {
  id: string;
  provider: string;
  apiName: string;
  version: string;
  endpoint: string;
  method: string;
  filePath: string;
  line: number;
  snippet: string;
  moduleName: string;
  status: HealthStatus;
  issueSummary?: string;
  breakingChange?: boolean;
}

export interface DependencyNodeData {
  id: string;
  label: string;
  kind: "provider" | "endpoint" | "module" | "file";
  status: HealthStatus;
  apiName?: string;
  endpoint?: string;
  version?: string;
  filesUsing?: string[];
  potentialImpact?: string;
  detectedIssues?: string[];
  callCount?: number;
}

export interface DependencyEdgeData {
  id: string;
  source: string;
  target: string;
  status: HealthStatus;
  label?: string;
  animated?: boolean;
}

export interface DependencyGraphData {
  nodes: DependencyNodeData[];
  edges: DependencyEdgeData[];
  impactSummary: {
    subject: string;
    affectedModules: string[];
    affectedFilesCount: number;
    headline: string;
  };
  isDemoData: boolean;
}

export interface RiskDimension {
  key: string;
  label: string;
  score: number; // 0-100
  weight: number;
  severity: RiskLevel;
  finding: string;
  evidence: string[];
}

export interface RiskModuleImpact {
  moduleName: string;
  breakingChanges: number;
  authImpact: number;
  schemaImpact: number;
  testCoverageGap: number;
  overallScore: number;
  level: RiskLevel;
}

export interface RiskAssessment {
  overallScore: number;
  level: RiskLevel;
  reasons: string[];
  dimensions: RiskDimension[];
  moduleMatrix: RiskModuleImpact[];
  isSampleData: boolean;
  calculatedAt: string;
}

export interface FileChangeExplanation {
  line: number;
  ruleId: string;
  title: string;
  description: string;
  before: string;
  after: string;
  category: "endpoint" | "auth" | "schema" | "webhook" | "config";
}

export interface MigratedFileResult {
  path: string;
  originalContent: string;
  migratedContent: string;
  changed: boolean;
  additions: number;
  deletions: number;
  explanations: FileChangeExplanation[];
  reviewDecision: "pending" | "accepted" | "rejected";
}

export interface MigrationSummary {
  engineName: string;
  engineMode: "deterministic-demo" | "ai-provider";
  isDemoMigration: boolean;
  targetMigration: string;
  filesAnalyzed: number;
  filesModified: number;
  totalRulesApplied: number;
  summaryText: string;
  files: MigratedFileResult[];
  completedAt: string;
}

export interface ValidationCheck {
  id: string;
  name: string;
  category: "Breaking Changes" | "Authentication" | "Response Schema" | "Webhooks" | "Syntax & Structure";
  status: "passed" | "failed" | "warning";
  filePath?: string;
  details: string;
  ruleRef: string;
}

export interface ValidationReport {
  executedAt: string;
  isDeterministicCheck: boolean;
  totalChecks: number;
  passed: number;
  failed: number;
  warnings: number;
  changedFiles: string[];
  checks: ValidationCheck[];
  compatibilityWarnings: string[];
  summary: string;
}

export interface AnalysisResult {
  projectName: string;
  isDemoProject: boolean;
  analyzedAt: string;
  totalFiles: number;
  detectedApisCount: number;
  breakingCount: number;
  usages: DetectedApiUsage[];
  providersDetected: string[];
  dependencyGraph: DependencyGraphData;
  riskAssessment: RiskAssessment;
}

export interface PipelineJobState {
  id: string;
  status: "queued" | "running" | "completed" | "failed";
  activeStep: WorkflowStepId;
  progress: number; // 0-100
  stageLabel: string;
  stepStatuses: Record<WorkflowStepId, StepStatus>;
  logs: Array<{ timestamp: string; step: WorkflowStepId; message: string; level: "info" | "success" | "warn" | "error" }>;
  analysis?: AnalysisResult;
  migration?: MigrationSummary;
  validation?: ValidationReport;
  error?: string;
  startedAt: string;
  updatedAt: string;
}

export interface CostProviderOption {
  id: string;
  name: string;
  category: string;
  baseMonthlyFee: number;
  perThousandRequests: number;
  includedRequests: number;
  overageMultiplier: number;
  latencyMs: number;
  sla: string;
  isSamplePricing: boolean;
  notes: string;
}

export interface ApiAlternativeItem {
  id: string;
  name: string;
  vendor: string;
  category: string;
  version: string;
  isSampleData: boolean;
  compatibilityScore: number;
  compatibilityEvidence: string[];
  authMethod: string;
  pricingTier: string;
  avgLatencyMs: number;
  docsQuality: "Comprehensive" | "Strong" | "Moderate";
  migrationDifficulty: "Low" | "Medium" | "High";
  whyRecommended: string;
  strengths: string[];
  tradeoffs: string[];
  migrationSteps: string[];
  supportedFeatures: Record<string, boolean>;
}

export interface DeprecationEntry {
  id: string;
  apiName: string;
  provider: string;
  currentVersion: string;
  recommendedVersion: string;
  status: "Deprecated" | "Sunset Scheduled" | "Active — Breaking Update" | "Healthy";
  announcedDate: string;
  endOfSupportDate: string;
  daysRemaining: number;
  isSampleData: boolean;
  affectedModules: string[];
  recommendedAction: string;
  breakingChanges: string[];
  releaseNotes: string[];
  watched: boolean;
}

export interface MigrationHistoryItem {
  id: string;
  projectName: string;
  migrationTitle: string;
  timestamp: string;
  status: "Completed" | "In Review" | "Exported";
  riskBefore: number;
  riskAfter: number;
  filesModified: number;
  checksPassed: number;
  checksTotal: number;
  isSampleRecord: boolean;
  engineUsed: string;
}

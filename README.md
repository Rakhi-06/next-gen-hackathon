# API Guardian

**Predict Breakage. Migrate Smarter. Deploy Safer.**

API Guardian is a local-first, full-stack developer intelligence and API migration platform built with Next.js, TypeScript, Tailwind CSS, Framer Motion, React Flow, Monaco Editor, Recharts, and Zustand.

## Core Capabilities

- **Migration Studio & 7-Step Interactive Workflow Navigator**
  - Independent `activeProcessingStep` and `viewingStep` states backed by real Node.js server pipeline jobs (`/api/jobs`).
  - Import via Paste Code, Drag-and-Drop Files, Safe ZIP Archive Extraction (zip-slip & size protection), Demo Mode, or Optional GitHub.
  - Deterministic Payment API v1 → v2 migration rules with extensible `MigrationEngineProvider` architecture.
  - Real deterministic static validation checks + downloadable Markdown/JSON migration reports.
  - Side-by-side Monaco DiffEditor with per-file Accept/Reject decisions.
  - Export accepted changes as a real `.zip` archive (`POST /api/export`) or inspect the approval-gated GitHub PR workflow.
- **API Dependency X-Ray**: Interactive React Flow blast-radius graph with click-to-inspect node details.
- **API Risk Radar**: 7-vector Recharts radar chart + interactive Module × Risk heatmap matrix.
- **API Cost Optimizer**: Interactive 12-month spend & growth calculator with clearly labeled sample provider tiers and custom pricing mode.
- **Smart API Alternative Finder**: Multi-API comparison matrix, evidence-backed compatibility drawer, and migration plan generator.
- **API Deprecation Watchtower**: Interactive lifecycle timeline, release notes, custom watchlist management, and notification preferences.

## Running Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). No paid API keys or GitHub OAuth credentials are required for Demo Mode or local file analysis.

## Optional Server Configuration

- `GITHUB_TOKEN`: Optional server-only token to verify GitHub repository access. Repository writes remain disabled unless explicitly configured.
- `API_GUARDIAN_AI_API_KEY` & `API_GUARDIAN_AI_ENDPOINT`: Optional server-only configuration for plugging in an external AI `MigrationEngineProvider`.

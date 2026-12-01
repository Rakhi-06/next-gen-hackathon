import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    return NextResponse.json(
      {
        applied: false,
        error:
          "GitHub authentication is not configured on the backend (GITHUB_TOKEN is unset). Actual repository writes are disabled; API Guardian never simulates pull requests.",
      },
      { status: 501 }
    );
  }

  try {
    const body = (await request.json()) as {
      repository?: string;
      baseBranch?: string;
      targetBranch?: string;
      confirmed?: boolean;
      files?: Array<{ path: string; content: string }>;
    };

    if (!body.confirmed) {
      return NextResponse.json(
        { applied: false, error: "Explicit user approval is required before creating a branch or pull request." },
        { status: 400 }
      );
    }

    if (!body.repository || !body.repository.includes("/")) {
      return NextResponse.json(
        { applied: false, error: "Valid GitHub repository (owner/repo) is required." },
        { status: 400 }
      );
    }

    // Verify repo access via official GitHub REST API before any write
    const verifyRes = await fetch(`https://api.github.com/repos/${body.repository}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
      },
    });

    if (!verifyRes.ok) {
      return NextResponse.json(
        {
          applied: false,
          error: `GitHub API rejected access to ${body.repository} (HTTP ${verifyRes.status}). Check token scopes and repository name.`,
        },
        { status: verifyRes.status }
      );
    }

    return NextResponse.json(
      {
        applied: false,
        error:
          "Repository verified, but write-mode PR automation requires enabling API_GUARDIAN_ALLOW_GITHUB_WRITES=true on the server for safety.",
      },
      { status: 403 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "GitHub request failed.";
    return NextResponse.json({ applied: false, error: message }, { status: 500 });
  }
}

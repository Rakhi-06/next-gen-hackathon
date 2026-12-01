import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const configured = Boolean(process.env.GITHUB_TOKEN && process.env.GITHUB_TOKEN.trim().length > 0);
  return NextResponse.json({
    configured,
    mode: configured ? "authenticated" : "unconfigured",
    reason: configured
      ? "Server GITHUB_TOKEN detected. Pull request creation requires explicit confirmation."
      : "GitHub authentication is not configured on this local instance (GITHUB_TOKEN environment variable is unset). Repository writes are disabled to prevent unauthenticated or simulated mutations. Download the migrated ZIP archive instead, or configure GITHUB_TOKEN on the server.",
  });
}

import { NextResponse } from "next/server";
import { getShiftAIProviderStatus } from "@/lib/shift-ai-provider";

export const dynamic = "force-dynamic";

export async function GET() {
  const status = getShiftAIProviderStatus();
  return NextResponse.json({
    configured: status.configured,
    provider: status.providerLabel,
    model: status.configured ? status.model : null,
  });
}

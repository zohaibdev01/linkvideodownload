import { NextRequest, NextResponse } from "next/server";
import { getJobProgress, sanitizeJobId } from "@/lib/download-progress";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const jobId = sanitizeJobId(req.nextUrl.searchParams.get("id"));
  if (!jobId) return NextResponse.json({ error: "Invalid job id." }, { status: 400 });
  const progress = getJobProgress(jobId);
  if (!progress) {
    return NextResponse.json(
      { stage: "preparing", percent: null, downloadedBytes: 0, totalBytes: null, downloadedMB: 0, totalMB: null, speedMBps: 0, eta: null, statusText: "Preparing media...", done: false },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
    );
  }
  return NextResponse.json(progress, {
    headers: { "Cache-Control": "no-store, no-cache, must-revalidate", "X-Content-Type-Options": "nosniff" },
  });
}
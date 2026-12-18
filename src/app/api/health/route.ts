import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const g = globalThis as typeof globalThis & {
    __lvdInfoCache?: Map<string, unknown>;
    __lvdCooldownUntil?: Record<string, number>;
  };

  const now = Date.now();
  const cooldownMap = g.__lvdCooldownUntil || {};
  const activeCooldowns = Object.values(cooldownMap).filter((until) => until > now).length;

  return NextResponse.json(
    {
      status: "ok",
      service: "linkvideodownload",
      cacheEntries: g.__lvdInfoCache?.size ?? 0,
      activeCooldowns,
      uptimeSec: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}
const g = globalThis as typeof globalThis & {
  __lvdLastUpstreamMs?: number;
  __lvdCooldownUntil?: Record<string, number>;
};

const MIN_SPACING_MS = Math.max(0, Number(process.env.UPSTREAM_MIN_SPACING_MS || 350));
const COOLDOWN_SEC = Math.max(10, Number(process.env.UPSTREAM_429_COOLDOWN_SEC || 60));

export function getHostKey(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "unknown";
  }
}

export function isHostInCooldown(rawUrl: string): { cooling: boolean; retryAfterSec: number } {
  const map = (g.__lvdCooldownUntil ??= {});
  const host = getHostKey(rawUrl);
  const until = map[host] || 0;
  const now = Date.now();
  if (until > now) {
    return { cooling: true, retryAfterSec: Math.max(1, Math.ceil((until - now) / 1000)) };
  }
  return { cooling: false, retryAfterSec: 0 };
}

export function markHostCooldown(rawUrl: string, seconds = COOLDOWN_SEC): void {
  const map = (g.__lvdCooldownUntil ??= {});
  map[getHostKey(rawUrl)] = Date.now() + seconds * 1000;
}

/**
 * Ensures polite minimum spacing between consecutive upstream metadata/download calls
 * so sudden traffic bursts do not hammer source platforms.
 */
export async function waitForPoliteSlot(): Promise<void> {
  if (MIN_SPACING_MS <= 0) return;
  const now = Date.now();
  const last = g.__lvdLastUpstreamMs || 0;
  const waitMs = Math.max(0, last + MIN_SPACING_MS - now);
  g.__lvdLastUpstreamMs = now + waitMs;
  if (waitMs > 0) {
    await new Promise((r) => setTimeout(r, waitMs));
  }
}
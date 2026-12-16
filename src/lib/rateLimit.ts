import { counterReady, redis } from "@/lib/counter";

export type RateLimit = { remaining: number; limit: number; reset: number; at: number };

const ALERT_BELOW = Math.max(0, parseInt(process.env.RATE_ALERT_BELOW ?? "300", 10) || 0);

export async function noteRateLimit(headers: Headers) {
  const remaining = Number(headers.get("x-ratelimit-remaining"));
  const limit = Number(headers.get("x-ratelimit-limit"));
  const reset = Number(headers.get("x-ratelimit-reset"));
  if (!Number.isFinite(remaining) || !Number.isFinite(reset) || !counterReady()) return;
  const now: RateLimit = { remaining, limit: limit || 5000, reset, at: Date.now() };
  try {
    await redis([["SET", "gw:rate", JSON.stringify(now), "EX", 2 * 60 * 60]]);
    if (remaining < ALERT_BELOW) await alertLow(now);
  } catch {
  }
}

export async function latestRateLimit(): Promise<RateLimit | null> {
  if (!counterReady()) return null;
  try {
    const [saved] = await redis([["GET", "gw:rate"]]);
    return saved ? (JSON.parse(saved) as RateLimit) : null;
  } catch {
    return null;
  }
}

async function alertLow(now: RateLimit) {
  const hook = process.env.ALERTS_WEBHOOK_URL;
  if (!hook) return;
  const [first] = await redis([["SET", `gw:rate-alert:${now.reset}`, 1, "NX", "EX", 2 * 60 * 60]]);
  if (first !== "OK") return;
  await fetch(hook, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      content: [
        "**Commit Wrapped is running low on GitHub requests**",
        `${now.remaining.toLocaleString("en-US")} of ${now.limit.toLocaleString("en-US")} left this hour. Resets <t:${now.reset}:R>.`,
        "Saved copies keep serving people who were already looked up; brand-new lookups may fail until then.",
      ].join("\n"),
      allowed_mentions: { parse: [] },
    }),
  }).catch(() => {});
}

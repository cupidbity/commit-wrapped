import { USER_QUERY, computeStats, yearRange } from "@/lib/github";
import type { Stats } from "@/lib/wrapped";
import { counterReady, redis } from "@/lib/counter";
import { noteRateLimit } from "@/lib/rateLimit";

const STATS_TTL_SECONDS = 6 * 60 * 60;
const MISSING_TTL_SECONDS = 60 * 60;

export async function getPublicStats(login: string): Promise<Stats | null> {
  const year = new Date().getUTCFullYear();
  const key = `gw:stats:${year}:${login.toLowerCase()}`;
  if (counterReady()) {
    try {
      const [saved] = await redis([["GET", key]]);
      if (saved === "missing") return null;
      if (saved) return JSON.parse(saved) as Stats;
    } catch {
    }
  }
  const stats = await fetchPublicStats(login);
  if (counterReady()) {
    await redis([["SET", key, stats ? JSON.stringify(stats) : "missing", "EX", stats ? STATS_TTL_SECONDS : MISSING_TTL_SECONDS]]).catch(() => {});
  }
  return stats;
}

async function fetchPublicStats(login: string): Promise<Stats | null> {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error("Missing GITHUB_TOKEN environment variable");
  const year = new Date().getUTCFullYear();
  const { from, to } = yearRange(year);
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${token}`, "Content-Type": "application/json", "User-Agent": "commit-wrapped" },
    body: JSON.stringify({ query: USER_QUERY, variables: { username: login, from: from.toISOString(), to: to.toISOString() } }),
  });
  await noteRateLimit(res.headers);
  const json = await res.json().catch(() => ({}));
  if (json?.data?.user) return computeStats(json.data.user, year, to) as Stats;
  if (json?.errors?.some((e: any) => e.type === "NOT_FOUND")) return null;
  throw new Error(json?.message || json?.errors?.[0]?.message || `GitHub said ${res.status}`);
}

export function describe(s: Stats): string {
  const who = s.name || s.login;
  const bits: string[] = [];
  if (s.totalCommits) bits.push(`${s.totalCommits.toLocaleString("en-US")} contributions`);
  if (s.longestStreak > 1) bits.push(`a ${s.longestStreak}-day streak`);
  if (s.topLanguages[0]) bits.push(`mostly ${s.topLanguages[0]}`);
  if (s.prs?.opened) bits.push(`${s.prs.opened} pull requests`);
  const lead = bits.length ? `${who}'s ${s.year} on GitHub: ${bits.join(", ")}.` : `${who}'s ${s.year} on GitHub, wrapped.`;
  return `${lead} Tap through their year in code and make your own GitHub Wrapped.`;
}

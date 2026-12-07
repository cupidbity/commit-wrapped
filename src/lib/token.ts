export const TOKEN_KEY = "gw_token";

export const readToken = () => {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

export const forgetToken = () => {
  try {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(STATS_KEY);
  } catch {}
};

const STATS_KEY = "gw_stats";
const STATS_MS = 6 * 60 * 60 * 1000;

async function fingerprint(token: string) {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)));
  return Array.from(bytes.slice(0, 8), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function readCachedStats<T>(token: string, year: number): Promise<T | null> {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STATS_KEY) || "null");
    if (!saved || saved.year !== year || Date.now() - saved.at > STATS_MS) return null;
    return saved.who === (await fingerprint(token)) ? (saved.stats as T) : null;
  } catch {
    return null;
  }
}

export async function cacheStats(token: string, year: number, stats: unknown) {
  try {
    sessionStorage.setItem(STATS_KEY, JSON.stringify({ who: await fingerprint(token), year, at: Date.now(), stats }));
  } catch {}
}

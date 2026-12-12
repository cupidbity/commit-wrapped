const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

export const counterReady = () => Boolean(URL_ && TOKEN);

export async function redis(cmds: (string | number)[][]): Promise<any[]> {
  const res = await fetch(`${URL_}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmds),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`counter ${res.status}`);
  const out = await res.json();
  return out.map((r: any) => r.result);
}

export const LIVE_WINDOW_MS = 75_000;

const k = (login: string) => login.toLowerCase();

export async function pageFlags(login: string): Promise<{ hidden: boolean; shared: boolean }> {
  if (!counterReady()) return { hidden: false, shared: false };
  try {
    const [hidden, shared] = await redis([
      ["EXISTS", `gw:hidden:${k(login)}`],
      ["HEXISTS", "gw:shared", k(login)],
    ]);
    return { hidden: hidden === 1, shared: shared === 1 };
  } catch {
    return { hidden: false, shared: false };
  }
}

export async function markShared(login: string) {
  const { hidden } = await pageFlags(login);
  if (!hidden) await redis([["HSET", "gw:shared", k(login), login]]);
}

export async function setHidden(login: string, hidden: boolean) {
  await redis(hidden ? [["SET", `gw:hidden:${k(login)}`, 1], ["HDEL", "gw:shared", k(login)]] : [["DEL", `gw:hidden:${k(login)}`]]);
}

export async function sharedLogins(limit = 45000): Promise<string[]> {
  if (!counterReady()) return [];
  try {
    const [list] = await redis([["HVALS", "gw:shared"]]);
    return ((list as string[]) || []).sort().slice(0, limit);
  } catch {
    return [];
  }
}

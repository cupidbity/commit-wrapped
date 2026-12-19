import type { NextRequest } from "next/server";
import { counterReady, redis, LIVE_WINDOW_MS } from "@/lib/counter";

export const config = { runtime: "edge" };

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

const ID = /^[a-z0-9]{12,32}$/;

async function scramble(name: string) {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`gw:${name}`)));
  return Array.from(bytes.slice(0, 6), (b) => b.toString(16).padStart(2, "0")).join("");
}

export default async function handler(req: NextRequest) {
  if (!counterReady()) return json({ total: null, live: null });
  const year = new Date().getUTCFullYear();
  const now = Date.now();
  const totalKey = `gw:total:${year}`;
  try {
    if (req.method === "POST") {
      const body = await req.json().catch(() => ({}));
      const tab = String(body.tab || "");
      if (!ID.test(tab)) return json({ error: "bad id" }, 400);
      const cmds: (string | number)[][] = [["ZADD", "gw:live", now, tab]];
      if (body.wrapped === true) {
        const browser = String(body.browser || "");
        if (!ID.test(browser)) return json({ error: "bad id" }, 400);
        const who = await scramble(String(body.login || "").toLowerCase().slice(0, 39));
        cmds.push(["SET", `gw:seen:${year}:${browser}:${who}`, 1, "NX", "EX", 60 * 60 * 24 * 400]);
      }
      const out = await redis(cmds);
      if (body.wrapped === true && out[1] === "OK") {
        const cc = (req.headers.get("x-vercel-ip-country") || "").toUpperCase();
        const dayKey = `gw:day:${new Date(now).toISOString().slice(0, 10)}`;
        const add: (string | number)[][] = [["INCR", totalKey], ["INCR", dayKey], ["EXPIRE", dayKey, 60 * 60 * 24 * 40]];
        if (/^[A-Z]{2}$/.test(cc) && cc !== "XX") add.push(["HINCRBY", `gw:countries:${year}`, cc, 1]);
        await redis(add);
      }
      return json({ ok: true });
    }
    const [, total, live, flat] = await redis([
      ["ZREMRANGEBYSCORE", "gw:live", 0, now - LIVE_WINDOW_MS],
      ["GET", totalKey],
      ["ZCARD", "gw:live"],
      ["HGETALL", `gw:countries:${year}`],
    ]);
    const countries: Record<string, number> = {};
    for (let i = 0; i + 1 < (flat || []).length; i += 2) countries[flat[i]] = Number(flat[i + 1]);
    return json({ total: Number(total || 0), live: Number(live || 0), countries });
  } catch {
    return json({ total: null, live: null });
  }
}

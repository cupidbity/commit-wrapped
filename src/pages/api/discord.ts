import type { NextApiRequest, NextApiResponse } from "next";
import { createPublicKey, verify } from "crypto";
import { counterReady, redis, LIVE_WINDOW_MS } from "@/lib/counter";
import { SITE_HOST } from "@/lib/site";
import { latestRateLimit } from "@/lib/rateLimit";

export const config = { api: { bodyParser: false } };

const PUBLIC_KEY = process.env.DISCORD_PUBLIC_KEY || "";

function readBody(req: NextApiRequest): Promise<Buffer> {
  return new Promise((ok, no) => {
    const parts: Buffer[] = [];
    req.on("data", (c) => parts.push(c));
    req.on("end", () => ok(Buffer.concat(parts)));
    req.on("error", no);
  });
}

function signedByDiscord(body: Buffer, sig: string, ts: string) {
  if (!/^[0-9a-f]{64}$/i.test(PUBLIC_KEY) || !/^[0-9a-f]{128}$/i.test(sig) || !ts) return false;
  try {
    const key = createPublicKey({ key: Buffer.concat([Buffer.from("302a300506032b6570032100", "hex"), Buffer.from(PUBLIC_KEY, "hex")]), format: "der", type: "spki" });
    return verify(null, Buffer.concat([Buffer.from(ts), body]), key, Buffer.from(sig, "hex"));
  } catch {
    return false;
  }
}

const n = (x: number) => x.toLocaleString("en-US");

async function report() {
  if (!counterReady()) return { content: "The counter database isn't connected yet, so there's nothing to report. Add Upstash for Redis in Vercel and redeploy." };
  const now = new Date();
  const year = now.getUTCFullYear();
  const day = (d: Date) => `gw:day:${d.toISOString().slice(0, 10)}`;
  const yesterday = new Date(now.getTime() - 86400000);
  const [total, today, yday, , live, countries, shared] = await redis([
    ["GET", `gw:total:${year}`],
    ["GET", day(now)],
    ["GET", day(yesterday)],
    ["ZREMRANGEBYSCORE", "gw:live", 0, now.getTime() - LIVE_WINDOW_MS],
    ["ZCARD", "gw:live"],
    ["HGETALL", `gw:countries:${year}`],
    ["HLEN", "gw:shared"],
  ]);
  const flat: string[] = countries || [];
  const list: [string, number][] = [];
  for (let i = 0; i + 1 < flat.length; i += 2) list.push([flat[i], Number(flat[i + 1])]);
  list.sort((a, b) => b[1] - a[1]);
  const flag = (c: string) => String.fromCodePoint(...Array.from(c).map((ch) => 0x1f1a5 + ch.charCodeAt(0)));
  const rate = await latestRateLimit();
  const real = Number(total || 0);
  return {
    embeds: [
      {
        title: `Commit Wrapped ${year}`,
        url: `https://${SITE_HOST}`,
        color: 0xff6fb5,
        fields: [
          { name: "Unwrapped this year", value: n(real), inline: true },
          { name: "Today (UTC)", value: n(Number(today || 0)), inline: true },
          { name: "Yesterday", value: n(Number(yday || 0)), inline: true },
          { name: "On the site right now", value: n(Number(live || 0)), inline: true },
          { name: "Countries", value: n(list.length), inline: true },
          { name: "Shared pages", value: n(Number(shared || 0)), inline: true },
          {
            name: "GitHub requests left",
            value: rate ? `${n(rate.remaining)} / ${n(rate.limit)} · resets <t:${rate.reset}:R>` : "no lookups yet this hour",
            inline: false,
          },
          ...(list.length ? [{ name: "Top countries", value: list.slice(0, 5).map(([c, k]) => `${flag(c)} ${c} · ${n(k)}`).join("\n") }] : []),
        ],
        timestamp: now.toISOString(),
      },
    ],
  };
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).end();
  const body = await readBody(req);
  if (!signedByDiscord(body, String(req.headers["x-signature-ed25519"] || ""), String(req.headers["x-signature-timestamp"] || ""))) {
    return res.status(401).send("invalid request signature");
  }
  const msg = JSON.parse(body.toString("utf8"));
  if (msg.type === 1) return res.json({ type: 1 });
  if (msg.type === 2 && msg.data?.name === "wrapped") {
    try {
      return res.json({ type: 4, data: await report() });
    } catch {
      return res.json({ type: 4, data: { content: "Couldn't read the numbers just now. Try again in a minute." } });
    }
  }
  return res.json({ type: 4, data: { content: "I only know /wrapped." } });
}

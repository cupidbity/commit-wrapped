import type { NextRequest } from "next/server";
import { counterReady, pageFlags, setHidden } from "@/lib/counter";

export const config = { runtime: "edge" };

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export default async function handler(req: NextRequest) {
  if (!counterReady()) return json({ error: "Hiding pages isn't set up on this site yet." }, 503);
  const auth = req.headers.get("authorization") || "";
  if (!/^Bearer [\w-]+$/.test(auth)) return json({ error: "Sign in first." }, 401);
  const me = await fetch("https://api.github.com/user", { headers: { Authorization: auth, "User-Agent": "commit-wrapped", Accept: "application/vnd.github+json" } });
  if (!me.ok) return json({ error: "That sign-in has expired. Sign in again." }, 401);
  const { login } = await me.json();
  if (req.method === "POST") {
    const { hidden } = await req.json().catch(() => ({}));
    if (typeof hidden !== "boolean") return json({ error: "Say hidden: true or false." }, 400);
    await setHidden(login, hidden);
    return json({ login, hidden });
  }
  return json({ login, hidden: (await pageFlags(login)).hidden });
}

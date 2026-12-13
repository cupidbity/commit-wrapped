import type { NextRequest } from "next/server";
import { counterReady, markShared } from "@/lib/counter";
import { LOGIN_RE } from "@/lib/site";

export const config = { runtime: "edge" };

export default async function handler(req: NextRequest) {
  if (req.method !== "POST") return new Response(null, { status: 405 });
  const { login } = await req.json().catch(() => ({}));
  if (typeof login !== "string" || !LOGIN_RE.test(login)) return new Response(null, { status: 400 });
  if (counterReady()) await markShared(login).catch(() => {});
  return new Response(null, { status: 204 });
}

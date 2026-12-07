import type { NextApiRequest, NextApiResponse } from "next";
import { randomBytes } from "crypto";

export function origin(req: NextApiRequest) {
  const proto = (req.headers["x-forwarded-proto"] as string)?.split(",")[0] || (req.headers.host?.startsWith("localhost") ? "http" : "https");
  return `${proto}://${req.headers.host}`;
}

export default function login(req: NextApiRequest, res: NextApiResponse) {
  const clientId = process.env.GITHUB_APP_CLIENT_ID;
  if (!clientId) {
    return res.status(500).send("Sign-in isn't set up yet: add GITHUB_APP_CLIENT_ID and GITHUB_APP_CLIENT_SECRET (see the README).");
  }
  const state = randomBytes(16).toString("hex");
  const secure = origin(req).startsWith("https") ? "; Secure" : "";
  res.setHeader("Set-Cookie", `gw_state=${state}; Path=/api/auth; HttpOnly; SameSite=Lax; Max-Age=600${secure}`);
  const url = new URL("https://github.com/login/oauth/authorize");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", `${origin(req)}/api/auth/callback`);
  url.searchParams.set("state", state);
  res.redirect(302, url.toString());
}

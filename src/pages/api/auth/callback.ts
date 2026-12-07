import type { NextApiRequest, NextApiResponse } from "next";
import { origin } from "./login";

export default async function callback(req: NextApiRequest, res: NextApiResponse) {
  const site = origin(req);
  const { code, state, setup_action } = req.query as Record<string, string | undefined>;
  const cookieState = (req.headers.cookie || "").match(/(?:^|;\s*)gw_state=([a-f0-9]+)/)?.[1];
  res.setHeader("Set-Cookie", "gw_state=; Path=/api/auth; HttpOnly; SameSite=Lax; Max-Age=0");

  if (setup_action && !state) return res.redirect(302, "/api/auth/login");

  if (!code || !state || !cookieState || state !== cookieState) {
    return res.redirect(302, "/?signin=expired");
  }
  try {
    const r = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: process.env.GITHUB_APP_CLIENT_ID,
        client_secret: process.env.GITHUB_APP_CLIENT_SECRET,
        code,
        redirect_uri: `${site}/api/auth/callback`,
      }),
    });
    const data = await r.json();
    if (!data.access_token) return res.redirect(302, "/?signin=failed");
    res.setHeader("Cache-Control", "no-store");
    res.redirect(302, `/?signedin=1#t=${encodeURIComponent(data.access_token)}`);
  } catch {
    res.redirect(302, "/?signin=failed");
  }
}

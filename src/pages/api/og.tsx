import { ImageResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getPublicStats } from "@/lib/publicStats";
import { pageFlags } from "@/lib/counter";
import { LOGIN_RE, SITE_HOST } from "@/lib/site";
import type { Stats } from "@/lib/wrapped";

export const config = { runtime: "edge" };

const fraunces = fetch(new URL("../../assets/fonts/fraunces-latin-800-normal.woff", import.meta.url)).then((r) => r.arrayBuffer());
const sans500 = fetch(new URL("../../assets/fonts/instrument-sans-latin-500-normal.woff", import.meta.url)).then((r) => r.arrayBuffer());
const sans700 = fetch(new URL("../../assets/fonts/instrument-sans-latin-700-normal.woff", import.meta.url)).then((r) => r.arrayBuffer());

const INK = "#1c1712", PAPER = "#fbf3e4", PINK = "#ff6fb5", IRIS = "#5a4fe0", CORAL = "#ff7a59";

function headline(s: Stats, screen: string | null): { big: string; small: string } {
  const n = (x: number) => x.toLocaleString("en-US");
  switch (screen) {
    case "streak":
      if (s.longestStreak) return { big: `${s.longestStreak}`, small: s.longestStreak === 1 ? "day streak" : "days in a row" };
      break;
    case "weekday":
      if (s.mostActiveDay.name) return { big: s.mostActiveDay.name, small: "favorite day to ship" };
      break;
    case "month":
      if (s.mostActiveMonth.name) return { big: s.mostActiveMonth.name, small: "busiest month" };
      break;
    case "prs":
      if (s.prs?.opened) return { big: n(s.prs.opened), small: `pull requests, ${n(s.prs.merged)} merged` };
      break;
    case "issues":
      if (s.issues?.opened) return { big: n(s.issues.opened), small: "issues opened" };
      break;
    case "languages":
      if (s.topLanguages[0]) return { big: s.topLanguages[0], small: "top language" };
      break;
    case "opensource":
      if (s.openSource?.count) return { big: `★ ${n(s.openSource.stars)}`, small: `open source stars, ${s.openSource.count} ${s.openSource.count === 1 ? "repo" : "repos"}` };
      break;
    case "stars":
      if (s.starsEarned) return { big: n(s.starsEarned), small: "stars earned" };
      break;
  }
  return s.totalCommits ? { big: n(s.totalCommits), small: "contributions" } : { big: "A quiet year", small: "still counts" };
}

function graph(s: Stats) {
  const days = s.calendarData.slice(-26 * 7);
  const max = Math.max(1, ...days.map((d) => d.contributionCount));
  const shade = (c: number) => (c === 0 ? "#2e2620" : c / max < 0.25 ? "#5c2d48" : c / max < 0.6 ? "#a03f78" : PINK);
  const weeks: number[][] = [];
  days.forEach((d, i) => (weeks[Math.floor(i / 7)] ||= []).push(d.contributionCount));
  return (
    <div style={{ display: "flex", gap: 5 }}>
      {weeks.map((w, i) => (
        <div key={i} style={{ display: "flex", flexDirection: "column", gap: 5 }}>
          {w.map((c, j) => (
            <div key={j} style={{ width: 15, height: 15, borderRadius: 4, background: shade(c) }} />
          ))}
        </div>
      ))}
    </div>
  );
}

export default async function handler(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const login = searchParams.get("u") || "";
  const screen = searchParams.get("s");
  const fonts = [
    { name: "Fraunces", data: await fraunces, weight: 800 as const },
    { name: "Sans", data: await sans500, weight: 500 as const },
    { name: "Sans", data: await sans700, weight: 700 as const },
  ];
  let s: Stats | null = null;
  if (LOGIN_RE.test(login) && !(await pageFlags(login)).hidden) s = await getPublicStats(login).catch(() => null);

  const brand = (
    <div style={{ display: "flex", alignItems: "center", gap: 12, fontFamily: "Sans", fontWeight: 700, fontSize: 28 }}>
      <div style={{ width: 26, height: 26, borderRadius: 13, background: PAPER }} />
      commit wrapped
    </div>
  );

  const body = s ? (
    (() => {
      const h = headline(s, screen);
      const who = s.name || s.login;
      return (
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            {brand}
            <div style={{ display: "flex", alignItems: "center", gap: 14, fontFamily: "Sans", fontWeight: 700, fontSize: 28, color: PINK }}>
              {s.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
                <img src={s.avatarUrl} width={56} height={56} style={{ borderRadius: 28, border: `3px solid ${PAPER}` }} />
              ) : null}
              {`@${s.login}`}
            </div>
          </div>
          <div style={{ fontFamily: "Fraunces", fontSize: 64, lineHeight: 1, marginTop: 44, maxWidth: 1000 }}>{`${who.length > 22 ? who.slice(0, 21) + "…" : who}'s ${s.year}`}</div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 22, marginTop: 18 }}>
            <div style={{ fontFamily: "Fraunces", fontSize: h.big.length > 8 ? 120 : 168, lineHeight: 0.9, color: PINK }}>{h.big}</div>
            <div style={{ fontFamily: "Sans", fontWeight: 500, fontSize: 36, marginBottom: 14, opacity: 0.9 }}>{h.small}</div>
          </div>
          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginTop: "auto" }}>
            {graph(s)}
            <div style={{ fontFamily: "Sans", fontWeight: 700, fontSize: 26, opacity: 0.85 }}>{SITE_HOST}</div>
          </div>
        </div>
      );
    })()
  ) : (
    <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
      {brand}
      <div style={{ fontFamily: "Fraunces", fontSize: 110, lineHeight: 0.95, marginTop: 80 }}>GitHub Wrapped</div>
      <div style={{ fontFamily: "Sans", fontWeight: 500, fontSize: 36, marginTop: 24 }}>Your year in code, private repos included.</div>
      <div style={{ fontFamily: "Sans", fontWeight: 700, fontSize: 28, color: PINK, marginTop: "auto" }}>{SITE_HOST}</div>
    </div>
  );

  return new ImageResponse(
    (
      <div style={{ width: 1200, height: 630, display: "flex", background: INK, color: PAPER, padding: "56px 64px", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", right: -140, top: -180, width: 480, height: 480, borderRadius: 240, background: IRIS, opacity: 0.8 }} />
        <div style={{ position: "absolute", left: -110, bottom: -130, width: 260, height: 260, borderRadius: 130, background: CORAL, opacity: 0.7 }} />
        {body}
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts,
      headers: { "Cache-Control": s ? "public, s-maxage=3600, stale-while-revalidate=86400" : "public, s-maxage=300" },
    }
  );
}

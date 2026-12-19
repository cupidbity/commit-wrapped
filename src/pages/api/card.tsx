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

const WIDTH = 1200;
const HEIGHT = 560;

const THEMES = {
  dark: { bg: "#1c1712", fg: "#fbf3e4", muted: "#b9ab98", line: "#3a302a", accent: "#ff6fb5", cells: ["#2e2620", "#5c2d48", "#a03f78", "#ff6fb5"] },
  light: { bg: "#fbf3e4", fg: "#1c1712", muted: "#7a6b5c", line: "#e6d9c4", accent: "#d63d8a", cells: ["#ece0cc", "#f6bcd9", "#ee7fb6", "#d63d8a"] },
};
type Theme = (typeof THEMES)["dark"];

function graph(s: Stats, theme: Theme) {
  const days = s.calendarData.slice(-53 * 7);
  const max = Math.max(1, ...days.map((d) => d.contributionCount));
  const shade = (c: number) => (c === 0 ? theme.cells[0] : c / max < 0.25 ? theme.cells[1] : c / max < 0.6 ? theme.cells[2] : theme.cells[3]);
  const weeks: number[][] = [];
  days.forEach((d, i) => (weeks[Math.floor(i / 7)] ||= []).push(d.contributionCount));
  return (
    <div style={{ display: "flex", gap: 5 }}>
      {weeks.map((week, i) => (
        <div key={i} style={{ display: "flex", flexDirection: "column", gap: 5 }}>
          {week.map((count, j) => (
            <div key={j} style={{ width: 15, height: 15, borderRadius: 4, background: shade(count) }} />
          ))}
        </div>
      ))}
    </div>
  );
}

function stat(label: string, value: string, theme: Theme) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <div style={{ fontFamily: "Sans", fontWeight: 700, fontSize: 18, letterSpacing: 2, color: theme.muted }}>{label.toUpperCase()}</div>
      <div style={{ fontFamily: "Sans", fontWeight: 700, fontSize: 34, color: theme.fg }}>{value}</div>
    </div>
  );
}

export default async function handler(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const login = searchParams.get("u") || "";
  const theme = THEMES[searchParams.get("theme") === "light" ? "light" : "dark"];
  const fonts = [
    { name: "Fraunces", data: await fraunces, weight: 800 as const },
    { name: "Sans", data: await sans500, weight: 500 as const },
    { name: "Sans", data: await sans700, weight: 700 as const },
  ];
  let s: Stats | null = null;
  if (LOGIN_RE.test(login) && !(await pageFlags(login)).hidden) s = await getPublicStats(login).catch(() => null);

  const year = s?.year || new Date().getUTCFullYear();
  const top = (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, fontFamily: "Sans", fontWeight: 700, fontSize: 22, letterSpacing: 3 }}>
        <div style={{ width: 18, height: 18, borderRadius: 9, background: theme.accent }} />
        {`COMMIT WRAPPED ${year}`}
      </div>
      {s ? <div style={{ fontFamily: "Sans", fontWeight: 700, fontSize: 26, color: theme.accent }}>{`@${s.login}`}</div> : null}
    </div>
  );

  const body = s ? (
    <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
      {top}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginTop: 34 }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontFamily: "Fraunces", fontSize: 150, lineHeight: 0.9, color: theme.accent }}>{s.totalCommits.toLocaleString("en-US")}</div>
          <div style={{ fontFamily: "Sans", fontWeight: 500, fontSize: 30, marginTop: 12 }}>contributions on GitHub</div>
        </div>
        <div style={{ display: "flex", gap: 44, marginBottom: 6 }}>
          {stat("Streak", s.longestStreak ? `${s.longestStreak} ${s.longestStreak === 1 ? "day" : "days"}` : "–", theme)}
          {stat("Language", s.topLanguages[0] || "–", theme)}
          {stat("Best month", s.mostActiveMonth.name ? s.mostActiveMonth.name.slice(0, 3) : "–", theme)}
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", gap: 14 }}>
        {graph(s, theme)}
        <div style={{ display: "flex", justifyContent: "flex-end", fontFamily: "Sans", fontWeight: 500, fontSize: 20, color: theme.muted }}>{SITE_HOST}</div>
      </div>
    </div>
  ) : (
    <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
      {top}
      <div style={{ fontFamily: "Fraunces", fontSize: 96, lineHeight: 0.95, marginTop: 70, color: theme.accent }}>GitHub Wrapped</div>
      <div style={{ fontFamily: "Sans", fontWeight: 500, fontSize: 32, marginTop: 20 }}>Your year in code, private repos included.</div>
      <div style={{ fontFamily: "Sans", fontWeight: 700, fontSize: 24, color: theme.muted, marginTop: "auto" }}>{SITE_HOST}</div>
    </div>
  );

  return new ImageResponse(
    (
      <div style={{ width: WIDTH, height: HEIGHT, display: "flex", background: theme.bg, color: theme.fg, padding: "44px 54px 34px", border: `3px solid ${theme.line}`, borderRadius: 36 }}>
        {body}
      </div>
    ),
    {
      width: WIDTH,
      height: HEIGHT,
      fonts,
      headers: { "Cache-Control": s ? "public, max-age=3600, s-maxage=21600, stale-while-revalidate=86400" : "public, s-maxage=300" },
    }
  );
}

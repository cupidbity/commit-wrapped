import { Deep, demoDeep } from "./deep";

export interface ContributionDay {
  contributionCount: number;
  date: string;
  weekday: number;
}

export interface Stats {
  login: string;
  name: string | null;
  avatarUrl: string;
  longestStreak: number;
  streakStart: string | null;
  streakEnd: string | null;
  bestDay: { date: string; commits: number } | null;
  monthTotals: number[];
  weekdayTotals: number[];
  activeDays: number;
  totalCommits: number;
  commitRank: string;
  calendarData: ContributionDay[];
  mostActiveDay: { name: string; commits: number };
  mostActiveMonth: { name: string; commits: number };
  starsEarned: number;
  topLanguages: string[];
  languageShares?: { name: string; share: number }[];
  year: number;
  prs?: {
    opened: number;
    merged: number;
    sampled: number;
    stillOpen: number;
    reviews: number;
    repos: number;
    fastest: { title: string; repo: string; hours: number } | null;
    biggest: { title: string; repo: string; lines: number } | null;
  };
  issues?: {
    opened: number;
    closed: number;
    sampled: number;
    mostTalkedAbout: { title: string; repo: string; comments: number } | null;
  };
  openSource?: {
    repos: { name: string; stars: number; commits: number; prs: number; merged: number; mine: boolean }[];
    count: number;
    stars: number;
    others: number;
  };
  deep?: Deep;
}

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function shortDate(d: string | null): string {
  if (!d) return "";
  const [, m, day] = d.split("-").map(Number);
  return `${MONTHS[m - 1]} ${day}`;
}

export function firstName(s: Stats): string {
  return (s.name || s.login).trim().split(/\s+/)[0];
}

export function level(count: number, max: number): number {
  if (count <= 0) return 0;
  const r = count / Math.max(1, max);
  return r > 0.75 ? 4 : r > 0.5 ? 3 : r > 0.25 ? 2 : 1;
}

export function demoStats(): Stats {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const year = new Date().getFullYear();
  const days: ContributionDay[] = [];
  const today = new Date();
  for (let d = new Date(Date.UTC(year, 0, 1)); d <= today; d.setUTCDate(d.getUTCDate() + 1)) {
    const wd = d.getUTCDay();
    const month = d.getUTCMonth();
    const busy = month >= 3 && month <= 6 ? 0.85 : 0.6;
    const on = rnd() < (wd === 0 ? busy * 0.5 : busy);
    days.push({
      date: d.toISOString().slice(0, 10),
      weekday: wd,
      contributionCount: on ? Math.round(1 + rnd() * rnd() * 22) : 0,
    });
  }
  const start = days.findIndex((x) => x.date === `${year}-04-20`);
  for (let i = start; i >= 0 && i < start + 41 && i < days.length; i++) days[i].contributionCount ||= 2;
  if (start + 41 < days.length) days[start + 41].contributionCount = 0;
  if (start > 0) days[start - 1].contributionCount = 0;

  const monthTotals = Array(12).fill(0);
  const weekdayTotals = Array(7).fill(0);
  let best = days[0];
  let run = 0, maxRun = 0, sEnd = "", sStart = "";
  days.forEach((d, i) => {
    monthTotals[Number(d.date.slice(5, 7)) - 1] += d.contributionCount;
    weekdayTotals[d.weekday] += d.contributionCount;
    if (d.contributionCount > best.contributionCount) best = d;
    if (d.contributionCount > 0) {
      run++;
      if (run > maxRun) { maxRun = run; sEnd = d.date; sStart = days[i - run + 1].date; }
    } else run = 0;
  });
  const total = days.reduce((a, d) => a + d.contributionCount, 0);
  const topWd = weekdayTotals.indexOf(Math.max(...weekdayTotals));
  const topM = monthTotals.indexOf(Math.max(...monthTotals));
  const full = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const fullM = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  return {
    login: "cupid-demo",
    name: "Demo Person",
    avatarUrl: "",
    longestStreak: maxRun,
    streakStart: sStart,
    streakEnd: sEnd,
    bestDay: { date: best.date, commits: best.contributionCount },
    monthTotals,
    weekdayTotals,
    activeDays: days.filter((d) => d.contributionCount > 0).length,
    totalCommits: total,
    commitRank: total >= 1000 ? "Top 5%-10%" : "Top 10%-15%",
    calendarData: days,
    mostActiveDay: { name: full[topWd], commits: Math.round(weekdayTotals[topWd] / (days.length / 7)) },
    mostActiveMonth: { name: fullM[topM], commits: monthTotals[topM] },
    starsEarned: 23,
    topLanguages: ["TypeScript", "C++", "Python"],
    languageShares: [
      { name: "TypeScript", share: 0.41 },
      { name: "C++", share: 0.24 },
      { name: "Python", share: 0.17 },
      { name: "Rust", share: 0.11 },
      { name: "Shell", share: 0.07 },
    ],
    year,
    openSource: {
      repos: [
        { name: "pixel-lab/tiny-ui", stars: 12480, commits: 9, prs: 4, merged: 3, mine: false },
        { name: "nightowl/shelltools", stars: 3105, commits: 2, prs: 2, merged: 2, mine: false },
        { name: "cupid-demo/weekend-game", stars: 612, commits: 188, prs: 0, merged: 0, mine: true },
      ],
      count: 3,
      stars: 16197,
      others: 2,
    },
    prs: {
      opened: 64,
      merged: 57,
      sampled: 64,
      stillOpen: 3,
      reviews: 38,
      repos: 9,
      fastest: { title: "fix typo in README", repo: "weekend-game", hours: 0.12 },
      biggest: { title: "Rewrite the save system", repo: "weekend-game", lines: 4812 },
    },
    issues: {
      opened: 27,
      closed: 19,
      sampled: 27,
      mostTalkedAbout: { title: "Dark mode when?", repo: "work-app", comments: 41 },
    },
    deep: demoDeep(),
  };
}

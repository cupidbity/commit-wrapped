import { VIEWER_QUERY, computeStats, yearRange } from "./github";
import type { Stats } from "./wrapped";

export interface Deep {
  privateRepos: number;
  publicRepos: number;
  privateCommits: number;
  publicCommits: number;
  hours: number[];
  lateNight: number;
  latest: { time: string; message: string; repo: string } | null;
  words: [string, number][];
  counts: { fix: number; add: number; wip: number; final: number; please: number; oops: number };
  longest: { message: string; repo: string } | null;
  shortest: { message: string; repo: string } | null;
  dramatic: { message: string; repo: string } | null;
  added: number;
  deleted: number;
  topFiles: [string, number][];
  repoOfYear: { name: string; commits: number; private: boolean } | null;
  ghosted: { name: string; days: number }[];
  commitsRead: number;
}

type Progress = (pct: number, what: string) => void;

const API = "https://api.github.com";

async function gh(token: string, path: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(path.startsWith("http") ? path : API + path, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", ...(init?.headers || {}) },
  });
  if (res.status === 401) throw new Error("Your GitHub sign-in expired. Sign in again.");
  return res;
}
async function json<T = any>(token: string, path: string): Promise<T> {
  const res = await gh(token, path);
  if (!res.ok) throw new Error(`GitHub said ${res.status} for ${path.split("?")[0]}`);
  return res.json();
}
async function pool<T>(items: T[], n: number, job: (t: T) => Promise<void>) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) await job(items[i++]); }));
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function installationCount(token: string): Promise<number> {
  const r = await json<{ total_count: number }>(token, "/user/installations?per_page=1");
  return r.total_count;
}

const STOP = new Set("the a an and or to of in on for with from at by is it this that be as into update updated updates add added adds fix fixed fixes use using via when so then now more new not no out up remove removed".split(" "));
const DRAMA = /(!{2,}|\b(why|ugh|finally|please|pls|hate|help|omg|wtf|dear god|actually works|for real)\b)/gi;

export async function signedInWrapped(token: string, year: number, progress: Progress): Promise<Stats> {
  const { from, to } = yearRange(year);

  progress(6, "Reading your contribution graph");
  const gqlRes = await gh(token, "/graphql", { method: "POST", body: JSON.stringify({ query: VIEWER_QUERY, variables: { from: from.toISOString(), to: to.toISOString() } }) });
  const gql = await gqlRes.json();
  if (!gql.data?.viewer) throw new Error(gql.errors?.[0]?.message || "Couldn't read your GitHub profile");
  const stats = computeStats(gql.data.viewer, year, to);
  const login = stats.login;

  progress(14, "Finding your repos");
  const repos: any[] = [];
  for (let page = 1; page <= 5; page++) {
    const batch = await json<any[]>(token, `/user/repos?per_page=100&page=${page}&sort=pushed&affiliation=owner,collaborator,organization_member`);
    repos.push(...batch);
    if (batch.length < 100) break;
  }
  const active = repos.filter((r) => r.pushed_at && r.pushed_at >= from.toISOString()).slice(0, 40);

  type C = { sha: string; repo: string; full: string; private: boolean; date: Date; message: string };
  const commits: C[] = [];
  const perRepo = new Map<string, { name: string; private: boolean; dates: Date[] }>();
  let done = 0;
  await pool(active, 4, async (r) => {
    for (let page = 1; page <= 3; page++) {
      const res = await gh(token, `/repos/${r.full_name}/commits?author=${encodeURIComponent(login)}&since=${from.toISOString()}&until=${to.toISOString()}&per_page=100&page=${page}`);
      if (!res.ok) break;
      const list: any[] = await res.json();
      for (const c of list) {
        const date = new Date(c.commit?.author?.date || c.commit?.committer?.date);
        const message = String(c.commit?.message || "").split("\n")[0].trim();
        if (/^Merge (pull request|branch)/.test(message)) continue;
        commits.push({ sha: c.sha, repo: r.name, full: r.full_name, private: r.private, date, message });
        const e = perRepo.get(r.full_name) || { name: r.name, private: r.private, dates: [] as Date[] };
        e.dates.push(date);
        perRepo.set(r.full_name, e);
      }
      if (list.length < 100) break;
    }
    done++;
    progress(14 + Math.round((done / Math.max(1, active.length)) * 50), `Reading commits in ${r.name}`);
  });

  progress(66, "Counting lines written");
  let added = 0, deleted = 0;
  const lineRepos = Array.from(perRepo.keys()).slice(0, 25);
  await pool(lineRepos, 4, async (full) => {
    for (let tryN = 0; tryN < 3; tryN++) {
      const res = await gh(token, `/repos/${full}/stats/contributors`);
      if (res.status === 202) { await sleep(1500); continue; }
      if (!res.ok) return;
      const all: any[] = await res.json();
      const me = Array.isArray(all) ? all.find((x) => x.author?.login?.toLowerCase() === login.toLowerCase()) : null;
      for (const w of me?.weeks || []) {
        const t = w.w * 1000;
        if (t >= from.getTime() && t <= to.getTime()) { added += w.a; deleted += w.d; }
      }
      return;
    }
  });

  progress(80, "Finding your most-edited file");
  const files = new Map<string, number>();
  const sample = [...commits].sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, 60);
  await pool(sample, 6, async (c) => {
    const res = await gh(token, `/repos/${c.full}/commits/${c.sha}`);
    if (!res.ok) return;
    const d = await res.json();
    for (const f of d.files || []) {
      if (/(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|.*\.min\.js)$/.test(f.filename)) continue;
      files.set(f.filename, (files.get(f.filename) || 0) + 1);
    }
  });

  progress(94, "Writing your comments");
  stats.deep = analyse(commits, perRepo, repos, active, added, deleted, files, to);
  return stats;
}

function analyse(
  commits: { repo: string; private: boolean; date: Date; message: string }[],
  perRepo: Map<string, { name: string; private: boolean; dates: Date[] }>,
  repos: any[],
  active: any[],
  added: number,
  deleted: number,
  files: Map<string, number>,
  to: Date
): Deep {
  const hours = Array(24).fill(0);
  let latest: Deep["latest"] = null, latestScore = -1;
  const words = new Map<string, number>();
  const counts = { fix: 0, add: 0, wip: 0, final: 0, please: 0, oops: 0 };
  let longest: Deep["longest"] = null, shortest: Deep["shortest"] = null, dramatic: Deep["dramatic"] = null, dramaScore = 0;
  for (const c of commits) {
    const h = c.date.getHours();
    hours[h]++;
    if (h < 5) {
      const score = h * 60 + c.date.getMinutes();
      if (score > latestScore) {
        latestScore = score;
        latest = { time: c.date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }), message: c.message, repo: c.repo };
      }
    }
    const m = c.message.toLowerCase();
    if (/\bfix/.test(m)) counts.fix++;
    if (/\b(add|feat|create|new)\b/.test(m)) counts.add++;
    if (/\bwip\b/.test(m)) counts.wip++;
    if (/\bfinal/.test(m)) counts.final++;
    if (/\b(please|pls|plz)\b/.test(m)) counts.please++;
    if (/\b(oops|typo|whoops|revert)\b/.test(m)) counts.oops++;
    for (const w of m.match(/[a-z][a-z'-]{2,}/g) || []) if (!STOP.has(w)) words.set(w, (words.get(w) || 0) + 1);
    if (c.message.length > 3 && (!longest || c.message.length > longest.message.length)) longest = { message: c.message, repo: c.repo };
    if (c.message && (!shortest || c.message.length < shortest.message.length)) shortest = { message: c.message, repo: c.repo };
    const drama = (c.message.match(DRAMA) || []).length + (c.message.length > 8 && c.message === c.message.toUpperCase() && /[A-Z]/.test(c.message) ? 2 : 0);
    if (drama > dramaScore) { dramaScore = drama; dramatic = { message: c.message, repo: c.repo }; }
  }
  const lateNight = hours.slice(0, 5).reduce((a, b) => a + b, 0);
  let repoOfYear: Deep["repoOfYear"] = null;
  const month = 30 * 864e5;
  const ghosted: Deep["ghosted"] = [];
  for (const r of Array.from(perRepo.values())) {
    if (!repoOfYear || r.dates.length > repoOfYear.commits) repoOfYear = { name: r.name, commits: r.dates.length, private: r.private };
    const t = r.dates.map((d) => d.getTime());
    const first = Math.min(...t), last = Math.max(...t);
    const span = Math.round((last - first) / 864e5) + 1;
    if (span <= 7 && to.getTime() - last > month) ghosted.push({ name: r.name, days: span });
  }
  ghosted.sort((a, b) => a.days - b.days);
  return {
    privateRepos: active.filter((r) => r.private).length,
    publicRepos: active.filter((r) => !r.private).length,
    privateCommits: commits.filter((c) => c.private).length,
    publicCommits: commits.filter((c) => !c.private).length,
    hours,
    lateNight,
    latest,
    words: Array.from(words.entries()).sort((a, b) => b[1] - a[1]).slice(0, 8),
    counts,
    longest,
    shortest,
    dramatic,
    added,
    deleted,
    topFiles: Array.from(files.entries()).sort((a, b) => b[1] - a[1]).slice(0, 3),
    repoOfYear,
    ghosted: ghosted.slice(0, 3),
    commitsRead: commits.length,
  };
}

export function demoDeep(): Deep {
  return {
    privateRepos: 9,
    publicRepos: 6,
    privateCommits: 812,
    publicCommits: 431,
    hours: [14, 9, 6, 2, 1, 0, 0, 1, 4, 12, 28, 41, 37, 52, 66, 71, 63, 58, 44, 49, 61, 70, 55, 31],
    lateNight: 32,
    latest: { time: "4:12 AM", message: "please work please work please work", repo: "side-project" },
    words: [["button", 61], ["layout", 44], ["api", 39], ["tests", 31], ["login", 27], ["cache", 22], ["docs", 18], ["bug", 15]],
    counts: { fix: 214, add: 187, wip: 23, final: 9, please: 6, oops: 17 },
    longest: { message: "Rewrite the whole renderer so the sprites stop flickering on phones and the menu finally opens", repo: "weekend-game" },
    shortest: { message: "ok", repo: "dotfiles" },
    dramatic: { message: "WHY IS THE BUILD RED AGAIN!!!", repo: "work-app" },
    added: 48210,
    deleted: 19877,
    topFiles: [["src/App.tsx", 88], ["README.md", 61], ["styles.css", 47]],
    repoOfYear: { name: "weekend-game", commits: 214, private: true },
    ghosted: [{ name: "todo-app-v4", days: 1 }, { name: "rust-learning", days: 3 }, { name: "portfolio-redesign-2", days: 6 }],
    commitsRead: 1243,
  };
}

import type { ContributionDay, Stats } from "./wrapped";

const MIN_YEAR_COMMITS = 3;

export function getTopLanguages(userData: any): string[] {
  return getLanguageShares(userData).slice(0, 3).map((lang) => lang.name);
}

export function getLanguageShares(userData: any): { name: string; share: number }[] {
  const byRepo: any[] =
    userData.contributionsCollection.commitContributionsByRepository ?? [];
  const yearCommits = byRepo.reduce(
    (sum, item) => sum + (item?.contributions?.totalCount || 0),
    0
  );

  const sizes: Record<string, number> = {};
  if (yearCommits >= MIN_YEAR_COMMITS) {
    for (const item of byRepo) {
      const total = item?.repository?.languages?.totalSize || 0;
      const weight = Math.sqrt(item?.contributions?.totalCount || 0);
      if (total <= 0 || weight <= 0) continue;
      for (const edge of item.repository.languages.edges || []) {
        sizes[edge.node.name] =
          (sizes[edge.node.name] || 0) + (edge.size / total) * weight;
      }
    }
  }

  if (Object.keys(sizes).length === 0) {
    for (const repo of userData.repositories.nodes) {
      if (repo.primaryLanguage?.name) {
        sizes[repo.primaryLanguage.name] =
          (sizes[repo.primaryLanguage.name] || 0) + 1;
      }
    }
  }

  const top = Object.entries(sizes)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5);
  const sum = top.reduce((acc, [, size]) => acc + size, 0) || 1;
  return top.map(([name, size]) => ({ name, share: size / sum }));
}

export function getCommitRank(totalCommits: number): string {
  if (totalCommits >= 5000) return "Top 0.5%-1%";
  if (totalCommits >= 2000) return "Top 1%-3%";
  if (totalCommits >= 1000) return "Top 5%-10%";
  if (totalCommits >= 500) return "Top 10%-15%";
  if (totalCommits >= 200) return "Top 25%-30%";
  if (totalCommits >= 50) return "Median 50%";
  return "Bottom 30%";
}

const WEEKDAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const FIELDS = `
          login
          name
          avatarUrl(size: 400)
          contributionsCollection(from: $from, to: $to) {
            restrictedContributionsCount
            totalPullRequestContributions
            totalPullRequestReviewContributions
            totalIssueContributions
            totalRepositoriesWithContributedPullRequests
            pullRequestContributions(first: 100) {
              nodes {
                pullRequest {
                  title
                  merged
                  state
                  createdAt
                  mergedAt
                  additions
                  deletions
                  comments {
                    totalCount
                  }
                  repository {
                    name
                    nameWithOwner
                    stargazerCount
                    isPrivate
                    owner {
                      login
                    }
                  }
                }
              }
            }
            issueContributions(first: 100) {
              nodes {
                issue {
                  title
                  state
                  createdAt
                  closedAt
                  comments {
                    totalCount
                  }
                  repository {
                    name
                  }
                }
              }
            }
            commitContributionsByRepository(maxRepositories: 100) {
              contributions {
                totalCount
              }
              repository {
                nameWithOwner
                stargazerCount
                isPrivate
                owner {
                  login
                }
                languages(first: 6, orderBy: {field: SIZE, direction: DESC}) {
                  totalSize
                  edges {
                    size
                    node {
                      name
                    }
                  }
                }
              }
            }
            contributionCalendar {
              totalContributions
              weeks {
                contributionDays {
                  contributionCount
                  date
                  weekday
                }
              }
            }
          }
          repositories(first: 100, orderBy: {field: STARGAZERS, direction: DESC}) {
            nodes {
              stargazerCount
              primaryLanguage {
                name
              }
            }
          }`;

export const USER_QUERY = `query($username: String!, $from: DateTime!, $to: DateTime!) { user(login: $username) {${FIELDS}} }`;
export const VIEWER_QUERY = `query($from: DateTime!, $to: DateTime!) { viewer {${FIELDS}} }`;

export function yearRange(year: number) {
  const from = new Date(`${year}-01-01T00:00:00Z`);
  const end = new Date(`${year}-12-31T23:59:59Z`);
  const now = new Date();
  return { from, to: now < end ? now : end };
}

export function prsAndIssues(cc: any): Pick<Stats, "prs" | "issues"> {
  const prs = (cc.pullRequestContributions?.nodes || []).map((n: any) => n.pullRequest).filter(Boolean);
  const merged = prs.filter((p: any) => p.merged);
  const hours = (a: string, b: string) => (new Date(b).getTime() - new Date(a).getTime()) / 36e5;
  let fastest: { title: string; repo: string; hours: number } | null = null;
  for (const p of merged) {
    const h = hours(p.createdAt, p.mergedAt);
    if (!fastest || h < fastest.hours) fastest = { title: p.title, repo: p.repository?.name || "", hours: h };
  }
  let biggest: { title: string; repo: string; lines: number } | null = null;
  for (const p of prs) {
    const lines = (p.additions || 0) + (p.deletions || 0);
    if (!biggest || lines > biggest.lines) biggest = { title: p.title, repo: p.repository?.name || "", lines };
  }
  const issues = (cc.issueContributions?.nodes || []).map((n: any) => n.issue).filter(Boolean);
  let talked: { title: string; repo: string; comments: number } | null = null;
  for (const i of [...prs, ...issues]) {
    const c = i.comments?.totalCount || 0;
    if (c > 0 && (!talked || c > talked.comments)) talked = { title: i.title, repo: i.repository?.name || "", comments: c };
  }
  const opened = cc.totalPullRequestContributions || 0;
  return {
    prs: {
      opened,
      merged: merged.length,
      sampled: prs.length,
      stillOpen: prs.filter((p: any) => p.state === "OPEN").length,
      reviews: cc.totalPullRequestReviewContributions || 0,
      repos: cc.totalRepositoriesWithContributedPullRequests || 0,
      fastest,
      biggest: biggest && biggest.lines > 0 ? biggest : null,
    },
    issues: {
      opened: cc.totalIssueContributions || 0,
      closed: issues.filter((i: any) => i.state === "CLOSED").length,
      sampled: issues.length,
      mostTalkedAbout: talked,
    },
  };
}

export function openSource(userData: any): Stats["openSource"] {
  const MIN_STARS = 500;
  const me = String(userData.login || "").toLowerCase();
  const byRepo = new Map<string, { name: string; stars: number; commits: number; prs: number; merged: number; mine: boolean }>();
  const add = (repo: any) => {
    if (!repo || repo.isPrivate || !repo.nameWithOwner || (repo.stargazerCount ?? 0) < MIN_STARS) return null;
    const key = repo.nameWithOwner.toLowerCase();
    if (!byRepo.has(key))
      byRepo.set(key, { name: repo.nameWithOwner, stars: repo.stargazerCount, commits: 0, prs: 0, merged: 0, mine: String(repo.owner?.login || "").toLowerCase() === me });
    return byRepo.get(key)!;
  };
  for (const r of userData.contributionsCollection.commitContributionsByRepository ?? []) {
    const e = add(r.repository);
    if (e) e.commits += r.contributions?.totalCount ?? 0;
  }
  for (const n of userData.contributionsCollection.pullRequestContributions?.nodes ?? []) {
    const e = add(n?.pullRequest?.repository);
    if (e) {
      e.prs += 1;
      if (n.pullRequest.merged) e.merged += 1;
    }
  }
  const repos = Array.from(byRepo.values()).sort((a, b) => b.stars - a.stars);
  if (!repos.length) return undefined;
  return { repos: repos.slice(0, 5), count: repos.length, stars: repos.reduce((a, r) => a + r.stars, 0), others: repos.filter((r) => !r.mine).length };
}

export function computeStats(userData: any, year: number, to: Date): Stats {
    const fromDay = `${year}-01-01`;
    const toDay = to.toISOString().slice(0, 10);
    const contributionDays: ContributionDay[] =
      userData.contributionsCollection.contributionCalendar.weeks
        .flatMap((week: any) => week.contributionDays)
        .filter((day: any) => day.date >= fromDay && day.date <= toDay);

    const monthlyCommits: Record<string, number> = {};
    contributionDays.forEach((day: ContributionDay) => {
      const month = new Date(day.date).getMonth() + 1;
      const monthKey = month.toString().padStart(2, "0");
      monthlyCommits[monthKey] =
        (monthlyCommits[monthKey] || 0) + day.contributionCount;
    });

    const dailyCommits: Record<string, number> = {};
    contributionDays.forEach((day: ContributionDay) => {
      dailyCommits[day.weekday] =
        (dailyCommits[day.weekday] || 0) + day.contributionCount;
    });

    const [mostActiveMonth] = Object.entries(monthlyCommits).sort(
      ([, a], [, b]) => b - a
    );

    const [mostActiveDay] = Object.entries(dailyCommits).sort(
      ([, a], [, b]) => b - a
    );

    const totalStars = userData.repositories.nodes.reduce(
      (acc: number, repo: any) => acc + repo.stargazerCount,
      0
    );

    const languageShares = getLanguageShares(userData);
    const topLanguages = languageShares.slice(0, 3).map((lang) => lang.name);

    let currentStreak = 0;
    let maxStreak = 0;
    let streakStart: string | null = null;
    let streakEnd: string | null = null;
    for (let i = 0; i < contributionDays.length; i++) {
      const day = contributionDays[i];
      if (day.contributionCount > 0) {
        currentStreak++;
        if (currentStreak > maxStreak) {
          maxStreak = currentStreak;
          streakEnd = day.date;
          streakStart = contributionDays[i - currentStreak + 1].date;
        }
      } else {
        currentStreak = 0;
      }
    }

    let bestDay: Stats["bestDay"] = null;
    for (const day of contributionDays) {
      if (day.contributionCount > 0 && (!bestDay || day.contributionCount > bestDay.commits)) {
        bestDay = { date: day.date, commits: day.contributionCount };
      }
    }
    const monthTotals = Array.from({ length: 12 }, (_, m) => monthlyCommits[String(m + 1).padStart(2, "0")] || 0);
    const weekdayTotals = Array.from({ length: 7 }, (_, d) => dailyCommits[d] || 0);
    const activeDays = contributionDays.filter((d) => d.contributionCount > 0).length;

    const totalCommits = contributionDays.reduce(
      (sum, day) => sum + day.contributionCount,
      0
    );

    return {
      login: userData.login,
      name: userData.name,
      avatarUrl: userData.avatarUrl,
      longestStreak: maxStreak,
      streakStart,
      streakEnd,
      bestDay,
      monthTotals,
      weekdayTotals,
      activeDays,
      totalCommits,
      commitRank: getCommitRank(totalCommits),
      calendarData: contributionDays,
      mostActiveDay: {
        name: mostActiveDay ? WEEKDAY_NAMES[parseInt(mostActiveDay[0])] : "",
        commits: mostActiveDay ? Math.round(mostActiveDay[1] / (contributionDays.length / 7)) : 0,
      },
      mostActiveMonth: {
        name: mostActiveMonth ? MONTH_NAMES[parseInt(mostActiveMonth[0]) - 1] : "",
        commits: mostActiveMonth ? mostActiveMonth[1] : 0,
      },
      starsEarned: totalStars,
      topLanguages,
      languageShares,
      year,
      ...prsAndIssues(userData.contributionsCollection),
      ...(() => {
        const os = openSource(userData);
        return os ? { openSource: os } : {};
      })(),
    };
}

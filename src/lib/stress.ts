import { Stats, demoStats } from "./wrapped";
import { demoDeep } from "./deep";

const long = (n: number) => "Refactor ".concat("the renderer, the router and the whole settings page ".repeat(8)).slice(0, n).trim();

export const VARIANTS = {
  demo: "Normal (demo)",
  long: "Worst case: long everything",
  light: "Nearly empty year",
  public: "Public only (no sign-in screens)",
} as const;

export type Variant = keyof typeof VARIANTS;

export function stressStats(variant: Variant): Stats {
  const base = demoStats();
  if (variant === "demo") return base;
  if (variant === "public") return { ...base, deep: undefined };
  if (variant === "light") {
    const days = base.calendarData.map((d, i) => ({ ...d, contributionCount: i === 40 || i === 41 || i === 90 ? 1 : 0 }));
    return {
      ...base,
      login: "a",
      name: "Al",
      calendarData: days,
      totalCommits: 3,
      activeDays: 3,
      longestStreak: 2,
      commitRank: "Median 50%",
      starsEarned: 0,
      topLanguages: ["Go"],
      languageShares: [{ name: "Go", share: 1 }],
      openSource: undefined,
      prs: { opened: 1, merged: 0, sampled: 1, stillOpen: 1, reviews: 0, repos: 1, fastest: null, biggest: null },
      issues: { opened: 1, closed: 0, sampled: 1, mostTalkedAbout: null },
      deep: {
        ...demoDeep(),
        privateCommits: 1,
        publicCommits: 2,
        hours: Array.from({ length: 24 }, (_, h) => (h === 14 ? 3 : 0)),
        lateNight: 0,
        latest: null,
        words: [["init", 1]],
        longest: { message: "init", repo: "x" },
        shortest: { message: "x", repo: "x" },
        dramatic: null,
        log: [{ sha: "a1b2c3d", message: "init", pick: true }],
        added: 12,
        deleted: 0,
        topFiles: [["a.go", 1]],
        repoOfYear: { name: "x", commits: 3, private: false },
        ghosted: [],
        commitsRead: 3,
        ai: { commits: 1, tools: [["Claude", 1]] },
      },
    };
  }
  const days = base.calendarData.map((d) => ({ ...d, contributionCount: d.contributionCount * 40 + 3 }));
  return {
    ...base,
    login: "a-very-long-github-username-of-39-chars",
    name: "Maximiliana Alexandrina Featherstonehaugh-Smythe",
    calendarData: days,
    totalCommits: 987654,
    activeDays: days.length,
    longestStreak: days.length,
    commitRank: "Top 0.5%-1%",
    mostActiveDay: { name: "Wednesday", commits: 4321 },
    mostActiveMonth: { name: "September", commits: 98765 },
    starsEarned: 1234567,
    topLanguages: ["Jupyter Notebook", "Visual Basic .NET", "Objective-C++"],
    languageShares: [
      { name: "Jupyter Notebook", share: 0.24 },
      { name: "Visual Basic .NET", share: 0.22 },
      { name: "Objective-C++", share: 0.2 },
      { name: "PowerShell", share: 0.18 },
      { name: "Dockerfile", share: 0.16 },
    ],
    openSource: {
      repos: [
        { name: "microsoft/vscode-extension-samples-and-more", stars: 1234567, commits: 9999, prs: 999, merged: 998, mine: false },
        { name: "facebook/react-native-community-packages", stars: 987654, commits: 8888, prs: 888, merged: 887, mine: false },
        { name: "a-very-long-github-username-of-39-chars/another-very-long-repo-name", stars: 543210, commits: 7777, prs: 0, merged: 0, mine: true },
      ],
      count: 3,
      stars: 2765431,
      others: 2,
    },
    prs: {
      opened: 98765,
      merged: 98000,
      sampled: 100,
      stillOpen: 765,
      reviews: 123456,
      repos: 999,
      fastest: { title: long(140), repo: "a-very-long-repository-name-for-testing", hours: 0.01 },
      biggest: { title: long(140), repo: "a-very-long-repository-name-for-testing", lines: 9876543 },
    },
    issues: {
      opened: 98765,
      closed: 87654,
      sampled: 100,
      mostTalkedAbout: { title: long(160), repo: "a-very-long-repository-name-for-testing", comments: 9876 },
    },
    deep: {
      ...demoDeep(),
      privateRepos: 999,
      publicRepos: 999,
      privateCommits: 987654,
      publicCommits: 123456,
      hours: [999, 888, 777, 666, 555, 444, 333, 222, 111, 1234, 2345, 3456, 4567, 5678, 6789, 7890, 8901, 9012, 8123, 7234, 6345, 5456, 4567, 3678],
      lateNight: 3330,
      latest: { time: "4:59 AM", message: long(160), repo: "a-very-long-repository-name-for-testing" },
      words: [["internationalization", 9999], ["authentication", 8888], ["configuration", 7777], ["documentation", 6666], ["infrastructure", 5555], ["accessibility", 4444]],
      counts: { fix: 99999, add: 88888, wip: 7777, final: 666, please: 555, oops: 444 },
      longest: { message: long(400), repo: "a-very-long-repository-name-for-testing" },
      shortest: { message: "x", repo: "a-very-long-repository-name-for-testing" },
      dramatic: { message: "WHY IS THE BUILD RED AGAIN AND AGAIN AND AGAIN AND AGAIN!!!!!!!!!!!!!!!!", repo: "a-very-long-repository-name-for-testing", when: "September 30, 12:59 AM" },
      log: Array.from({ length: 14 }, (_, i) => ({
        sha: (9999999 - i * 1111).toString(16).padStart(7, "0").slice(0, 7),
        message: i === 7 ? "WHY IS THE BUILD RED AGAIN AND AGAIN AND AGAIN AND AGAIN!!!!!!!!!!!!!!!!" : long(120),
        pick: i === 7 || undefined,
      })),
      added: 98765432,
      deleted: 87654321,
      topFiles: [["src/components/really/deeply/nested/folder/structure/ComponentWithAVeryLongName.tsx", 9999], ["packages/some-package/src/internal/utils/helpers.ts", 8888], ["README.md", 7777]],
      repoOfYear: { name: "a-very-long-repository-name-for-testing-things", commits: 99999, private: true },
      ghosted: [
        { name: "a-very-long-abandoned-repository-name-number-one", days: 1 },
        { name: "another-very-long-abandoned-repository-name", days: 3 },
        { name: "yet-another-repo-left-behind-after-a-weekend", days: 6 },
      ],
      commitsRead: 1111110,
      ai: { commits: 1111109, tools: [["Claude", 999999], ["Copilot", 888888], ["Cursor", 777777], ["Windsurf", 666666]] },
    },
  };
}

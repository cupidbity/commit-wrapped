import { MONTHS, Stats, firstName, level, shortDate } from "./wrapped";
import { quips } from "./quips";
import { SITE_HOST } from "@/lib/site";

function powerHour(hours: number[]) {
  const peak = hours.indexOf(Math.max(...hours));
  return `${peak % 12 || 12} ${peak < 12 ? "a.m." : "p.m."}`;
}

export type ImageStyle = "story" | "receipt";

export interface Theme {
  id: string;
  name: string;
  bg: string;
  fg: string;
  title: string;
  tiles: [string, string][];
  shades: string[];
  best: string;
  blobs: [string, string];
}
const INK = "#1c1712", PAPER = "#fbf3e4", IRIS = "#5a4fe0", BUTTER = "#ffd45c", MOSS = "#6cc485", CORAL = "#ff7a59";
const ink = (a: number) => `rgba(28,23,18,${a})`, white = (a: number) => `rgba(255,255,255,${a})`;
export const THEMES: Theme[] = [
  {
    id: "cream", name: "Cream", bg: PAPER, fg: INK, title: IRIS,
    tiles: [[MOSS, INK], [IRIS, PAPER], [CORAL, INK], ["#ffffff", INK], [BUTTER, INK], [INK, PAPER], ["#efe3cc", INK], [MOSS, INK]],
    shades: ["#ebdfc8", "#c4e3c9", "#94d1a4", "#5fb47a", "#2f8a52"], best: CORAL, blobs: [CORAL, BUTTER],
  },
  {
    id: "midnight", name: "Midnight", bg: INK, fg: PAPER, title: BUTTER,
    tiles: [[MOSS, INK], [IRIS, PAPER], [CORAL, INK], [PAPER, INK], [BUTTER, INK], ["#3a3129", PAPER], [PAPER, INK], [MOSS, INK]],
    shades: ["#2a241e", "#2f4a36", "#3f6e4c", "#56a06a", MOSS], best: BUTTER, blobs: [IRIS, CORAL],
  },
  {
    id: "coral", name: "Coral", bg: CORAL, fg: INK, title: PAPER,
    tiles: [[PAPER, INK], [INK, PAPER], [BUTTER, INK], [PAPER, INK], [IRIS, PAPER], [PAPER, INK], [BUTTER, INK], [INK, PAPER]],
    shades: [ink(0.1), ink(0.3), ink(0.5), ink(0.75), INK], best: PAPER, blobs: [BUTTER, IRIS],
  },
  {
    id: "iris", name: "Iris", bg: IRIS, fg: PAPER, title: BUTTER,
    tiles: [[PAPER, INK], [BUTTER, INK], [CORAL, INK], [MOSS, INK], [PAPER, INK], [INK, PAPER], [BUTTER, INK], [CORAL, INK]],
    shades: [white(0.12), white(0.32), white(0.55), white(0.8), PAPER], best: BUTTER, blobs: [CORAL, BUTTER],
  },
  {
    id: "moss", name: "Moss", bg: "#2f4a36", fg: PAPER, title: BUTTER,
    tiles: [[BUTTER, INK], [CORAL, INK], [PAPER, INK], [IRIS, PAPER], [MOSS, INK], [PAPER, INK], [CORAL, INK], [BUTTER, INK]],
    shades: ["#3d5c45", "#5e8a68", "#86b88f", "#b8e0bd", PAPER], best: BUTTER, blobs: [CORAL, IRIS],
  },
];

export async function makeStoryImage(s: Stats, style: ImageStyle = "story", themeId = "midnight"): Promise<Blob> {
  const T = THEMES.find((t) => t.id === themeId) || THEMES[0];
  const c = document.createElement("canvas");
  c.width = 1080;
  c.height = 1920;
  const g = c.getContext("2d")!;
  try {
    await document.fonts.ready;
    await Promise.all([
      document.fonts.load('800 100px "Fraunces"'),
      document.fonts.load('600 30px "Instrument Sans"'),
      document.fonts.load('400 30px "Courier Prime"'),
      document.fonts.load('700 30px "Courier Prime"'),
    ]);
  } catch {}
  if (style === "receipt") drawReceipt(g, s, T);
  else drawStory(g, s, T, await loadAvatar(s.avatarUrl));
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("Couldn't make the image"))), "image/png"));
}

function loadAvatar(url: string): Promise<HTMLImageElement | null> {
  if (!url) return Promise.resolve(null);
  return new Promise((ok) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const t = setTimeout(() => ok(null), 4000);
    img.onload = () => {
      clearTimeout(t);
      ok(img);
    };
    img.onerror = () => {
      clearTimeout(t);
      ok(null);
    };
    img.src = url;
  });
}

const C = { ink: "#1c1712", paper: "#fbf3e4", blue: "#5a4fe0", lime: "#ffd45c", green: "#6cc485", pink: "#ff7a59", dim: "#2a241e" };

function blob(g: CanvasRenderingContext2D, cx: number, cy: number, r: number, seed: number) {
  const n = 7, pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 0.82 + 0.3 * Math.abs(Math.sin(seed * 9.1 + i * 2.3));
    pts.push([cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k]);
  }
  g.beginPath();
  for (let i = 0; i <= n; i++) {
    const p = pts[i % n], q = pts[(i + 1) % n];
    const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
    if (i === 0) g.moveTo(mx, my);
    else g.quadraticCurveTo(p[0], p[1], mx, my);
  }
  g.closePath();
}

function drawStory(g: CanvasRenderingContext2D, s: Stats, T: Theme, avatar: HTMLImageElement | null = null) {
  const W = 1080, H = 1920;
  const display = (px: number) => `800 ${px}px Fraunces, Georgia, serif`;
  const sans = (px: number, w = 600) => `${w} ${px}px "Instrument Sans", system-ui, sans-serif`;
  const fit = (text: string, max: number, px: number, font = display, min = 26) => {
    let size = px;
    g.font = font(size);
    while (g.measureText(text).width > max && size > min) g.font = font(--size);
    return size;
  };
  const rr = (x: number, y: number, w: number, h: number, r: number | number[]) => {
    g.beginPath();
    g.roundRect(x, y, w, h, r);
  };
  const fmt = (n: number) => n.toLocaleString("en-US");

  g.fillStyle = T.bg;
  g.fillRect(0, 0, W, H);
  g.fillStyle = T.blobs[0];
  blob(g, 1075, 560, 120, 1);
  g.fill();
  g.fillStyle = T.blobs[1];
  blob(g, 1062, 1290, 54, 4);
  g.fill();

  g.fillStyle = T.fg;
  blob(g, 94, 104, 24, 2);
  g.fill();
  g.font = sans(34);
  g.textBaseline = "middle";
  g.fillText(`commit wrapped ${s.year}`, 136, 106);
  g.textAlign = "right";
  g.fillText(`@${s.login}`, W - 72, 106);
  g.textAlign = "left";
  {
    const r = 44;
    const cx = W - 72 - g.measureText(`@${s.login}`).width - 24 - r;
    g.save();
    g.beginPath();
    g.arc(cx, 106, r + 5, 0, Math.PI * 2);
    g.fillStyle = T.title;
    g.fill();
    g.beginPath();
    g.arc(cx, 106, r, 0, Math.PI * 2);
    g.clip();
    if (avatar) g.drawImage(avatar, cx - r, 106 - r, r * 2, r * 2);
    else {
      g.fillStyle = T.bg;
      g.fill();
      g.fillStyle = T.fg;
      g.font = display(46);
      g.textAlign = "center";
      g.fillText(firstName(s).slice(0, 1).toUpperCase() || "@", cx, 108);
    }
    g.restore();
  }

  const titleY = 230;
  g.textBaseline = "alphabetic";
  g.fillStyle = T.fg;
  const name = `${firstName(s)}'s`;
  fit(name, W - 144, 140);
  g.fillText(name, 72, titleY + 110);
  g.fillStyle = T.title;
  fit("year in code.", W - 144, 140);
  g.fillText("year in code.", 72, titleY + 238);

  const sticker = (label: string, x: number, y: number, bg: string, tilt: number) => {
    g.font = display(40);
    const w = g.measureText(label).width + 60;
    g.save();
    g.translate(x, y);
    g.rotate(tilt);
    g.fillStyle = bg;
    rr(0, -38, w, 76, [38, 42, 36, 44]);
    g.fill();
    g.fillStyle = [INK, IRIS, "#3a3129"].includes(bg) ? PAPER : INK;
    g.textBaseline = "middle";
    g.fillText(label, 30, 4);
    g.restore();
    return w;
  };
  const w1 = sticker(quips.type(s), 72, titleY + 318, T.tiles[2][0] === T.bg ? T.tiles[0][0] : T.tiles[2][0], -0.035);
  if (s.totalCommits >= 50) sticker(s.commitRank, 72 + w1 + 18, titleY + 318, T.tiles[4][0], 0.03);
  g.textBaseline = "alphabetic";

  const d = s.deep && s.deep.commitsRead > 0 ? s.deep : null;
  const best = s.bestDay ? `${shortDate(s.bestDay.date)} · ${s.bestDay.commits}` : "–";
  const pct = d ? `${Math.round((d.privateCommits / Math.max(1, d.privateCommits + d.publicCommits)) * 100)}%` : "";
  const p = s.prs && s.prs.opened > 0 ? s.prs : null;
  const iss = s.issues && s.issues.opened > 0 ? s.issues : null;
  const merged = p && p.merged > 0 ? ` · ${Math.round((p.merged / Math.max(1, p.sampled)) * 100)}% merged` : "";
  const pool: [string, string | false][] = [
    ["contributions", s.totalCommits ? fmt(s.totalCommits) : "a quiet year"],
    ["longest streak", s.longestStreak > 0 && `${s.longestStreak} ${s.longestStreak === 1 ? "day" : "days"}`],
    ["private work", !!d && d.privateCommits > 0 && pct],
    ["power hour", !!d && d.hours.some((n) => n > 0) && powerHour(d.hours)],
    ["lines written", !!d && d.added > 0 && `+${fmt(d.added)}`],
    ["pull requests", !!p && `${fmt(p.opened)}${merged}`],
    ["issues opened", !!iss && fmt(iss.opened)],
    ["open source", !!s.openSource?.count && `★ ${s.openSource.stars >= 10000 ? `${Math.round(s.openSource.stars / 1000)}k` : fmt(s.openSource.stars)}`],
    ["repo of the year", !!d && !!d.repoOfYear && d.repoOfYear.name],
    ["busiest day", !!s.bestDay && best],
    ["favorite day", s.totalCommits > 0 && s.mostActiveDay.name],
    ["stars earned", s.starsEarned > 0 && fmt(s.starsEarned)],
    ["peak month", s.totalCommits > 0 && s.mostActiveMonth.name],
    ["days active", s.activeDays > 0 && fmt(s.activeDays)],
    ["reviews given", !!p && p.reviews > 0 && fmt(p.reviews)],
  ];
  const stats = pool.filter((x): x is [string, string] => !!x[1]).slice(0, 8);
  const tiles = stats.map(([k, v], i) => [k, v, T.tiles[i][0], T.tiles[i][1]] as [string, string, string, string]);
  const rows = Math.ceil(tiles.length / 2);
  const corners = [[44, 58, 36, 62], [58, 38, 62, 42], [38, 60, 44, 54], [56, 40, 58, 36]];
  const langs = (s.languageShares?.length ? s.languageShares : s.topLanguages.map((name) => ({ name, share: 1 / s.topLanguages.length }))).slice(0, 5);
  const top = titleY + 400, gap = 20, tw = (W - 144 - gap) / 2, th = langs.length ? 150 : 180;
  tiles.forEach(([k, v, bg, fg], i) => {
    const x = 72 + (i % 2) * (tw + gap), y = top + Math.floor(i / 2) * (th + gap);
    g.fillStyle = bg;
    rr(x, y, tw, th, corners[i % 4]);
    g.fill();
    g.fillStyle = fg;
    g.font = sans(28);
    g.fillText(k, x + 30, y + (th < 180 ? 44 : 54));
    fit(v, tw - 60, th < 180 ? 66 : 70);
    g.fillText(v, x + 30, y + th - (th < 180 ? 28 : 40));
  });

  const qy = top + rows * (th + gap) + 66;
  g.fillStyle = T.fg;
  const quip = `“${quips.total(s)}”`;
  fit(quip, W - 144, 46);
  g.fillText(quip, 72, qy);

  const days = s.calendarData;
  const max = Math.max(1, ...days.map((x) => x.contributionCount));
  const first = days[0]?.weekday ?? 0;
  const cols = 53, cg = 4, side = 24;
  const cell = (W - side * 2 - cg * (cols - 1)) / cols;
  const bandH = 7 * cell + 6 * cg;
  const by = H - 112 - bandH;
  g.fillStyle = T.fg;
  g.globalAlpha = 0.75;
  g.font = sans(28);
  g.fillText("your year, square by square", side + 4, by - 28);
  g.globalAlpha = 1;

  if (langs.length) drawLanguages(g, langs, T, qy + 60, sans);

  days.forEach((day, i) => {
    const k = i + first;
    const col = Math.floor(k / 7), row = k % 7;
    g.fillStyle = s.bestDay?.date === day.date ? T.best : T.shades[level(day.contributionCount, max)];
    rr(side + col * (cell + cg), by + row * (cell + cg), cell, cell, cell * 0.45);
    g.fill();
  });
  g.fillStyle = T.fg;
  g.font = sans(20, 600);
  g.globalAlpha = 0.6;
  MONTHS.forEach((m, mi) => {
    const firstOfMonth = days.findIndex((x) => Number(x.date.slice(5, 7)) === mi + 1);
    if (firstOfMonth < 0) return;
    const col = Math.floor((firstOfMonth + first) / 7);
    g.fillText(m[0], side + col * (cell + cg), by + bandH + 28);
  });
  g.globalAlpha = 1;

  g.fillStyle = T.fg;
  g.font = sans(34);
  g.textAlign = "center";
  g.fillText(SITE_HOST, W / 2, H - 34);
  g.textAlign = "left";
}

function languageColors(T: Theme) {
  return [IRIS, CORAL, MOSS, BUTTER, PAPER, INK].filter((color) => color !== T.bg).slice(0, 5);
}

function drawLanguages(
  g: CanvasRenderingContext2D,
  langs: { name: string; share: number }[],
  T: Theme,
  labelY: number,
  sans: (px: number, weight?: number) => string,
) {
  const left = 72, width = 1080 - 144, barHeight = 34, segmentGap = 6, minimum = 16;
  const colors = languageColors(T);
  const total = langs.reduce((sum, lang) => sum + lang.share, 0) || 1;

  g.font = sans(30);
  const keyGap = 34, dot = 18, lineHeight = 46;
  const keys = langs.map((lang) => {
    const percent = `${Math.round((lang.share / total) * 100)}%`;
    g.font = sans(30);
    const nameWidth = g.measureText(`${lang.name} `).width;
    g.font = sans(30, 500);
    return { name: lang.name, percent, nameWidth, width: dot + 12 + nameWidth + g.measureText(percent).width };
  });
  const lines: (typeof keys)[] = [[]];
  let used = 0;
  for (const key of keys) {
    if (used > 0 && used + keyGap + key.width > width) {
      lines.push([]);
      used = 0;
    }
    used += (used > 0 ? keyGap : 0) + key.width;
    lines[lines.length - 1].push(key);
  }

  const barTop = labelY + 22;
  const firstKey = barTop + barHeight + 44;

  g.fillStyle = T.fg;
  g.globalAlpha = 0.75;
  g.font = sans(28);
  g.fillText("top languages", left + 4, labelY);
  g.globalAlpha = 1;

  const room = width - segmentGap * (langs.length - 1);
  const widths = langs.map((lang) => Math.max(minimum, (lang.share / total) * room));
  const stretch = room / widths.reduce((sum, value) => sum + value, 0);
  let x = left;
  langs.forEach((_, index) => {
    const segment = widths[index] * stretch;
    g.fillStyle = colors[index % colors.length];
    g.beginPath();
    g.roundRect(x, barTop, segment, barHeight, barHeight / 2);
    g.fill();
    x += segment + segmentGap;
  });

  lines.forEach((line, row) => {
    let keyX = left;
    const y = firstKey + row * lineHeight;
    for (const key of line) {
      const index = keys.indexOf(key);
      g.fillStyle = colors[index % colors.length];
      g.beginPath();
      g.arc(keyX + dot / 2, y - 10, dot / 2, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = T.fg;
      g.font = sans(30);
      g.fillText(`${key.name} `, keyX + dot + 12, y);
      g.globalAlpha = 0.65;
      g.font = sans(30, 500);
      g.fillText(key.percent, keyX + dot + 12 + key.nameWidth, y);
      g.globalAlpha = 1;
      keyX += key.width + keyGap;
    }
  });
}

function drawReceipt(g: CanvasRenderingContext2D, s: Stats, T: Theme) {
  const W = 1080, H = 1920;
  const scratch = document.createElement("canvas");
  scratch.width = W;
  scratch.height = H;
  const end = printReceipt(scratch.getContext("2d")!, s, T, 110, H - 220, 1);
  const length = end - 110 + 90;
  const scale = Math.min(1, (H - 80) / length);
  const top = Math.max(40, (H - length * scale) / 2 / scale);
  printReceipt(g, s, T, top, length, scale);
}

function printReceipt(g: CanvasRenderingContext2D, s: Stats, T: Theme, top: number, length: number, scale: number) {
  const W = 1080, H = 1920;
  const font = (px: number, bold = false) => `${bold ? 700 : 400} ${px}px "Courier Prime", "Courier New", monospace`;
  const PW = 800, PX = (W - PW) / 2, PY = top, PH = length;
  const L = PX + 64, R = PX + PW - 64;

  g.fillStyle = T.bg;
  g.fillRect(0, 0, W, H);
  g.fillStyle = T.blobs[1];
  blob(g, 120, 260, 160, 3);
  g.fill();
  g.fillStyle = T.blobs[0];
  blob(g, 980, 1700, 210, 5);
  g.fill();

  const paper = (dx: number, dy: number) => {
    g.beginPath();
    const tooth = 20;
    g.moveTo(PX + dx, PY + dy + tooth);
    for (let x = PX; x < PX + PW; x += tooth * 2) {
      g.lineTo(x + tooth + dx, PY + dy);
      g.lineTo(x + tooth * 2 + dx, PY + dy + tooth);
    }
    g.lineTo(PX + PW + dx, PY + PH + dy - tooth);
    for (let x = PX + PW; x > PX; x -= tooth * 2) {
      g.lineTo(x - tooth + dx, PY + PH + dy);
      g.lineTo(x - tooth * 2 + dx, PY + PH + dy - tooth);
    }
    g.closePath();
  };
  g.save();
  g.translate(W / 2, H / 2);
  g.rotate(-0.018);
  g.translate(-W / 2, -H / 2);
  g.translate(W / 2, 0);
  g.scale(scale, scale);
  g.translate(-W / 2, 0);
  paper(10, 14);
  g.fillStyle = "rgba(0,0,0,0.18)";
  g.fill();
  paper(0, 0);
  g.fillStyle = "#fffdf7";
  g.fill();

  g.fillStyle = C.ink;
  g.textBaseline = "alphabetic";
  let y = PY + 120;
  const center = (t: string, px: number, bold = false) => {
    g.font = font(px, bold);
    g.textAlign = "center";
    g.fillText(t, W / 2, y);
    g.textAlign = "left";
  };
  const dashes = () => {
    g.font = font(30);
    g.textAlign = "center";
    g.fillText("-".repeat(36), W / 2, y);
    g.textAlign = "left";
  };
  let lineSize = 32;
  const line = (k: string, v: string, bold = false) => {
    g.font = font(lineSize, bold);
    g.fillText(k.toUpperCase(), L, y);
    g.textAlign = "right";
    g.fillText(v.toUpperCase(), R, y);
    g.textAlign = "left";
    const a = L + g.measureText(k.toUpperCase()).width + 14;
    const b = R - g.measureText(v.toUpperCase()).width - 14;
    g.globalAlpha = 0.45;
    for (let x = a; x < b; x += 14) g.fillRect(x, y - 6, 4, 4);
    g.globalAlpha = 1;
  };

  center("COMMIT WRAPPED", 60, true);
  y += 52;
  const now = new Date();
  center(`RECEIPT NO. ${s.year}-${String(s.totalCommits).padStart(4, "0")}`, 28);
  y += 40;
  center(`${MONTHS[now.getMonth()].toUpperCase()} ${now.getDate()}, ${now.getFullYear()}  ·  @${s.login.toUpperCase()}`, 28);
  y += 50;
  dashes();
  y += 62;

  const d = s.deep;
  const items: [string, string][] = [
    ["Contributions", s.totalCommits.toLocaleString("en-US")],
    ["Days active", String(s.activeDays)],
    ["Longest streak", s.longestStreak ? `${s.longestStreak} ${s.longestStreak === 1 ? "day" : "days"}` : "0"],
    ["Favorite day", s.mostActiveDay.name || "–"],
    ["Peak month", s.mostActiveMonth.name || "–"],
    ["Top language", s.topLanguages[0] || "–"],
    ["Stars earned", s.starsEarned.toLocaleString("en-US")],
  ];
  if (d && d.commitsRead > 0) {
    items.push(
      ["Private work", `${Math.round((d.privateCommits / Math.max(1, d.privateCommits + d.publicCommits)) * 100)}%`],
      ["Power hour", d.hours.some((n) => n > 0) ? powerHour(d.hours) : "–"],
      ["Lines written", `+${d.added.toLocaleString("en-US")}`],
      ["Lines deleted", `-${d.deleted.toLocaleString("en-US")}`]
    );
    if (d.repoOfYear) items.push(["Repo of the year", d.repoOfYear.name.length > 16 ? d.repoOfYear.name.slice(0, 15) + "…" : d.repoOfYear.name]);
  }
  if (s.prs && s.prs.opened > 0) {
    items.push(["Pull requests", s.prs.opened.toLocaleString("en-US")], ["PRs merged", s.prs.merged ? `${Math.round((s.prs.merged / Math.max(1, s.prs.sampled)) * 100)}%` : "0"]);
    if (s.prs.reviews > 0) items.push(["Reviews given", s.prs.reviews.toLocaleString("en-US")]);
  }
  if (s.issues && s.issues.opened > 0) items.push(["Issues opened", s.issues.opened.toLocaleString("en-US")], ["Issues closed", String(s.issues.closed)]);
  if (s.openSource?.count) items.push(["Open source stars", s.openSource.stars.toLocaleString("en-US")]);
  for (let i = items.length - 1; i > 0; i--) if (/^[-+]?0%?$|^0 days$|^–$/.test(items[i][1])) items.splice(i, 1);
  const step = Math.min(54, 720 / items.length);
  lineSize = step >= 50 ? 32 : step >= 44 ? 30 : 27;
  for (const [k, v] of items) {
    line(k, v);
    y += step;
  }
  lineSize = 32;
  y += 4;
  dashes();
  y += 64;
  line("Coder type", quips.type(s), true);
  y += 56;
  line("Total", s.totalCommits >= 50 ? s.commitRank : `${s.totalCommits} contributions`, true);
  y += 44;
  dashes();
  y += 50;

  const days = s.calendarData;
  const max = Math.max(1, ...days.map((x) => x.contributionCount));
  const first = days[0]?.weekday ?? 0;
  const cols = 53, gap = 3;
  const cell = (R - L - gap * (cols - 1)) / cols;
  days.forEach((day, i) => {
    const k = i + first, col = Math.floor(k / 7), row = k % 7;
    const lv = level(day.contributionCount, max);
    g.globalAlpha = [0.08, 0.3, 0.5, 0.75, 1][lv];
    g.beginPath();
    g.roundRect(L + col * (cell + gap), y + row * (cell + gap), cell, cell, cell * 0.4);
    g.fill();
  });
  g.globalAlpha = 1;
  y += 7 * (cell + gap) + 64;

  const weeks = Array.from({ length: 53 }, (_, w) => days.slice(w * 7, w * 7 + 7).reduce((a, x) => a + x.contributionCount, 0));
  const wmax = Math.max(1, ...weeks);
  let bx = L;
  for (const w of weeks) {
    const bw = 3 + Math.round((w / wmax) * 9);
    if (bx + bw > R) break;
    g.fillRect(bx, y, bw, 110);
    bx += bw + 4;
  }
  y += 170;
  center("THANK YOU FOR SHIPPING", 34, true);
  y += 48;
  center(quips.total(s).toUpperCase().slice(0, 40), 24);
  y += 58;
  center(SITE_HOST.toUpperCase(), 30);
  g.restore();
  return y;
}

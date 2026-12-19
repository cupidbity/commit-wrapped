import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { SITE_HOST } from "@/lib/site";
import { animate, motion, useReducedMotion } from "framer-motion";
import { DAYS, MONTHS, Stats, firstName, level, shortDate } from "@/lib/wrapped";
import { ImageStyle, THEMES, makeStoryImage } from "@/lib/storyImage";
import { deepQuips, prQuips, quips } from "@/lib/quips";
import { bouncy, fromCorner, grow, letter, letters, pop, row, slam, slide, up } from "@/lib/motion";

function useCount(to: number, delay = 0.35) {
  const reduce = useReducedMotion();
  const [n, setN] = useState(reduce ? to : 0);
  useEffect(() => {
    if (reduce) return setN(to);
    const c = animate(0, to, { duration: 1.6, delay, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => setN(Math.round(v)) });
    return () => c.stop();
  }, [to, delay, reduce]);
  return n;
}

const fmt = (n: number) => n.toLocaleString("en-US");
const megaSize = (text: string) => {
  const n = text.length;
  return { fontSize: n <= 2 ? undefined : n <= 3 ? "clamp(72px, min(33vw, 19vh), 168px)" : n <= 5 ? "clamp(60px, min(25vw, 15vh), 124px)" : "clamp(48px, min(19vw, 12vh), 96px)" };
};

function Letters({ text, className }: { text: string; className?: string }) {
  return (
    <motion.span className={`letters ${className || ""}`} variants={letters} aria-label={text}>
      {text.split(" ").map((word, w) => (
        <span key={w} className="word-wrap" aria-hidden>
          {Array.from(word).map((ch, i) => (
            <span key={i} className="mask">
              <motion.span className="ch" variants={letter}>
                {ch}
              </motion.span>
            </span>
          ))}
          {"\u00a0"}
        </span>
      ))}
    </motion.span>
  );
}

function Squiggle() {
  return (
    <motion.svg className="squiggle" viewBox="0 0 300 24" aria-hidden variants={{ hidden: {}, show: {}, exit: { opacity: 0 } }}>
      <motion.path
        d="M4 15 C 38 3, 66 25, 104 13 S 172 2, 214 14 S 276 23, 296 9"
        fill="none"
        stroke="currentColor"
        strokeWidth="7"
        strokeLinecap="round"
        variants={{
          hidden: { pathLength: 0 },
          show: { pathLength: 1, transition: { duration: 0.9, ease: [0.65, 0, 0.35, 1], delay: 0.55 } },
          exit: { pathLength: 0, transition: { duration: 0.2 } },
        }}
      />
    </motion.svg>
  );
}

function Burst({ color }: { color: string }) {
  const reduce = useReducedMotion();
  if (reduce) return null;
  return (
    <div className="burst" aria-hidden>
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2 + 0.3;
        const r = 120 + (i % 3) * 55;
        return (
          <motion.i
            key={i}
            style={{ background: color }}
            initial={{ x: 0, y: 0, scale: 0.2, opacity: 0, rotate: 0 }}
            animate={{ x: Math.cos(a) * r, y: Math.sin(a) * r * 0.7, scale: [0.2, 1, 0.6], opacity: [0, 1, 0], rotate: i * 47 }}
            transition={{ duration: 1.4, delay: 0.45 + (i % 4) * 0.04, ease: [0.1, 0.8, 0.3, 1] }}
          />
        );
      })}
    </div>
  );
}

const M = {
  blockquote: motion.blockquote,
  p: motion.p,
  h1: motion.h1,
  h2: motion.h2,
  div: motion.div,
};

export interface Slide {
  id: string;
  bg: string;
  fg: string;
  accent: string;
  label: string;
  deep?: boolean;
  when?: (s: Stats) => boolean;
  render: (s: Stats) => JSX.Element | null;
}

function Intro({ s }: { s: Stats }) {
  return (
    <motion.div className="sl intro" variants={slide}>
      <motion.div
        className="avatar-wrap"
        variants={{
          hidden: { y: -420, rotate: -70, scale: 0.5 },
          show: { y: 0, rotate: -6, scale: 1, transition: { type: "spring", stiffness: 120, damping: 11 } },
          exit: { y: -200, rotate: -30, opacity: 0, transition: { duration: 0.25 } },
        }}
        whileHover={{ rotate: 3, scale: 1.04 }}
      >
        {s.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="avatar" src={s.avatarUrl} alt="" draggable={false} />
        ) : (
          <div className="avatar avatar-blank">{firstName(s)[0]}</div>
        )}
      </motion.div>
      <h1 className="huge">
        <Letters text="Hey," />
        <br />
        <Letters text={`${firstName(s)}.`} />
      </h1>
      <M.p className="lead" variants={up}>
        You shipped a whole year of code. Let&apos;s play it back.
      </M.p>
      <M.div className="shape shape-corner" style={{ background: "var(--blue)" }} variants={fromCorner(-8)} />
      <M.p className="foot mono" variants={up}>
        @{s.login}
        <br />
        <span className="dim">{s.year} edition</span>
      </M.p>
    </motion.div>
  );
}

function Total({ s }: { s: Stats }) {
  const n = useCount(s.totalCommits);
  if (s.totalCommits === 0)
    return (
      <motion.div className="sl" variants={slide}>
        <M.p className="kicker mono" variants={up}>Contributions</M.p>
        <h2 className="huge">
          <Letters text="A quiet year." />
        </h2>
        <M.p className="lead" variants={up}>
          No public contributions this year. Maybe you were busy living. Maybe it&apos;s all in private repos: sign in to count those.
        </M.p>
        <M.p className="quip" variants={up}>Every legend starts with git init.</M.p>
      </motion.div>
    );
  return (
    <motion.div className="sl" variants={slide}>
      <M.p className="kicker mono" variants={up}>Contributions</M.p>
      <M.h2 className="big" variants={up}>This year you made</M.h2>
      <Burst color="var(--lime)" />
      <M.div className="mega" variants={slam} aria-label={fmt(s.totalCommits)} style={megaSize(fmt(s.totalCommits))}>
        {fmt(n)}
      </M.div>
      <Squiggle />
      <M.h2 className="big" variants={up}>contributions.</M.h2>
      {s.totalCommits >= 50 && (
        <M.div className="chip mono" variants={pop}>
          {s.commitRank} of GitHub
        </M.div>
      )}
      <M.p className="quip" variants={up}>{quips.total(s)}</M.p>
      <M.p className="foot mono" variants={up}>
        {s.activeDays} days with at least one
        <br />
        {Math.round((s.activeDays / Math.max(1, s.calendarData.length)) * 100)}% of the year
      </M.p>
    </motion.div>
  );
}

function Calendar({ s }: { s: Stats }) {
  const max = Math.max(1, ...s.calendarData.map((x) => x.contributionCount));
  const first = s.calendarData[0]?.weekday ?? 0;
  const cells = [...Array(first).fill(null), ...s.calendarData];
  const cut = 27 * 7;
  const half = (part: typeof cells, off: number) => (
    <div className="cal">
      {part.map((c, k) =>
        c ? (
          <i
            key={k}
            className={`l${level(c.contributionCount, max)}${s.bestDay?.date === c.date ? " best" : ""}`}
            style={{ animationDelay: `${450 + Math.floor((k + off) / 7) * 22 + (k % 7) * 18}ms` }}
            title={`${shortDate(c.date)}: ${c.contributionCount}`}
          />
        ) : (
          <b key={k} />
        )
      )}
    </div>
  );
  return (
    <motion.div className="sl" variants={slide}>
      <M.p className="kicker mono" variants={up}>Your year</M.p>
      <h2 className="big">
        <Letters text="Square by square." />
      </h2>
      <M.div className="cals" role="img" aria-label="Contribution calendar for the year" variants={up}>
        <span className="mono">Jan → Jun</span>
        {half(cells.slice(0, cut), 0)}
        <span className="mono">Jul → Dec</span>
        {half(cells.slice(cut), cut)}
      </M.div>
      {s.bestDay && (
        <M.p className="lead" variants={up}>
          Busiest day: <strong>{shortDate(s.bestDay.date)}</strong>, with {s.bestDay.commits} contributions in one day.
        </M.p>
      )}
      <M.p className="quip" variants={up}>{quips.calendar(s)}</M.p>
    </motion.div>
  );
}

function Streak({ s }: { s: Stats }) {
  const n = useCount(s.longestStreak, 0.3);
  return (
    <motion.div className="sl" variants={slide}>
      <M.p className="kicker mono accent" variants={up}>Longest streak</M.p>
      <M.h2 className="big" variants={up}>You showed up every single day for</M.h2>
      <M.div className="mega accent" variants={slam} style={megaSize(String(s.longestStreak))}>
        {n}
      </M.div>
      <Squiggle />
      <h2 className="huge">
        <Letters text={s.longestStreak === 1 ? "day." : "days."} />
      </h2>
      <M.div
        className="run"
        aria-hidden
        variants={{ hidden: { x: "100%" }, show: { x: "0%", transition: { type: "spring", stiffness: 60, damping: 16 } }, exit: { x: "-100%", transition: { duration: 0.3 } } }}
      >
        <div className="ticker">
          {Array.from({ length: 24 }, (_, i) => (
            <i key={i} />
          ))}
        </div>
      </M.div>
      <M.p className="quip" variants={up}>{quips.streak(s)}</M.p>
      <M.div className="shape shape-low" style={{ background: "var(--pink)" }} variants={fromCorner(-8)} />
      {s.streakStart && (
        <M.p className="foot mono" variants={up}>
          {shortDate(s.streakStart)} → {shortDate(s.streakEnd)}
          <br />
          Your best run of {s.year}
        </M.p>
      )}
    </motion.div>
  );
}

function Bars({ values, labels, each }: { values: number[]; labels: string[]; each: number }) {
  const max = Math.max(1, ...values);
  return (
    <M.div className={`bars${values.length > 7 ? " months" : ""}`} aria-hidden variants={row(each, 0.15)}>
      {values.map((v, i) => (
        <div key={i} className={v === max ? "on" : ""}>
          <motion.i style={{ height: `${(v / max) * 100}%`, originY: 1 }} variants={grow} />
          <span className="mono">{labels[i]}</span>
        </div>
      ))}
    </M.div>
  );
}

function Weekday({ s }: { s: Stats }) {
  return (
    <motion.div className="sl" variants={slide}>
      <M.p className="kicker mono" variants={up}>Favorite day</M.p>
      <M.h2 className="big" variants={up}>You shipped the most on</M.h2>
      <div className="word">
        <Letters text={`${s.mostActiveDay.name}s.`} />
      </div>
      <Bars values={s.weekdayTotals} labels={DAYS.map((x) => x[0])} each={0.07} />
      <M.p className="quip" variants={up}>{quips.weekday(s)}</M.p>
      <M.p className="foot mono" variants={up}>
        About {s.mostActiveDay.commits} {s.mostActiveDay.commits === 1 ? "contribution" : "contributions"}
        <br />
        on an average {s.mostActiveDay.name}
      </M.p>
    </motion.div>
  );
}

function Month({ s }: { s: Stats }) {
  return (
    <motion.div className="sl" variants={slide}>
      <M.p className="kicker mono accent" variants={up}>Peak month</M.p>
      <div className="word">
        <Letters text={s.mostActiveMonth.name} />
      </div>
      <M.h2 className="big" variants={up}>
        was your month: {fmt(s.mostActiveMonth.commits)} contributions.
      </M.h2>
      <Bars values={s.monthTotals} labels={MONTHS.map((x) => x[0])} each={0.05} />
      <M.p className="quip" variants={up}>{quips.month(s)}</M.p>
    </motion.div>
  );
}

function Languages({ s }: { s: Stats }) {
  const langs = s.topLanguages.length ? s.topLanguages : ["Mystery"];
  const tones = ["var(--lime)", "var(--pink)", "var(--paper)"];
  const tilt = [-4, 3, -2];
  return (
    <motion.div className="sl" variants={slide}>
      <M.p className="kicker mono" variants={up}>Top languages</M.p>
      <M.h2 className="big" variants={up}>You spoke mostly</M.h2>
      <M.div className="langs" variants={row(0.16, 0.1)}>
        {langs.map((l, i) => (
          <motion.div
            key={l}
            className="lang"
            style={{ background: tones[i] }}
            variants={{
              hidden: { x: i % 2 ? 420 : -420, rotate: i % 2 ? 28 : -28, opacity: 0 },
              show: { x: 0, rotate: tilt[i], opacity: 1, transition: { type: "spring", stiffness: 110, damping: 12 } },
              exit: { x: i % 2 ? -300 : 300, opacity: 0, transition: { duration: 0.25 } },
            }}
            drag
            dragSnapToOrigin
            dragElastic={0.6}
            whileDrag={{ scale: 1.06, rotate: 0 }}
            whileTap={{ scale: 0.97 }}
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
          >
            <span className="mono">#{i + 1}</span>
            <strong>{l}</strong>
          </motion.div>
        ))}
      </M.div>
      <M.p className="quip" variants={up}>{quips.languages(s)}</M.p>
    </motion.div>
  );
}

const fmtK = (n: number) => (n >= 10000 ? `${Math.round(n / 1000)}k` : n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k` : fmt(n));

function OpenSource({ s }: { s: Stats }) {
  const o = s.openSource!;
  const n = useCount(o.stars, 0.35);
  const detail = (r: (typeof o.repos)[number]) =>
    r.mine
      ? "your repo"
      : r.merged > 0
        ? `${r.merged} ${r.merged === 1 ? "PR" : "PRs"} merged`
        : r.prs > 0
          ? `${r.prs} ${r.prs === 1 ? "PR" : "PRs"} opened`
          : `${fmt(r.commits)} ${r.commits === 1 ? "commit" : "commits"}`;
  return (
    <motion.div className="sl" variants={slide}>
      <M.p className="kicker mono accent" variants={up}>Open source</M.p>
      <M.h2 className="big" variants={up}>
        {o.others > 0 ? "You helped build open source with" : "Your code found its people:"}
      </M.h2>
      <M.div className="mega accent" variants={slam} style={megaSize(fmtK(o.stars))}>
        {fmtK(n)}
      </M.div>
      <h2 className="big">
        <Letters text={o.count === 1 ? "stars." : `stars, across ${o.count} repos.`} />
      </h2>
      <motion.ul className="oss-list" variants={row(0.12, 0.5)}>
        {o.repos.slice(0, 3).map((r, i) => (
          <motion.li key={r.name} variants={pop} style={{ rotate: i % 2 ? 1.2 : -1.2 }}>
            <span className="oss-name mono">{r.name}</span>
            <span className="oss-star">★ {fmtK(r.stars)}</span>
            <span className="oss-what">{detail(r)}</span>
          </motion.li>
        ))}
      </motion.ul>
      <M.p className="quip" variants={up}>{prQuips.oss(s)}</M.p>
      <div className="sparkles" aria-hidden>
        {Array.from({ length: 7 }, (_, i) => (
          <i key={i} style={{ left: `${[4, 12, 86, 93, 8, 90, 50][i]}%`, animationDelay: `${i * 410}ms` }}>
            ★
          </i>
        ))}
      </div>
    </motion.div>
  );
}

function Stars({ s }: { s: Stats }) {
  const n = useCount(s.starsEarned, 0.3);
  if (s.starsEarned === 0)
    return (
      <motion.div className="sl" variants={slide}>
        <M.p className="kicker mono accent" variants={up}>Stars</M.p>
        <h2 className="huge">
          <Letters text="No stars yet." />
        </h2>
        <M.p className="lead" variants={up}>
          Your repos are a hidden gem. The kind people brag about finding first.
        </M.p>
        <M.p className="quip" variants={up}>{quips.stars(s)}</M.p>
      </motion.div>
    );
  return (
    <motion.div className="sl" variants={slide}>
      <M.p className="kicker mono accent" variants={up}>Stars</M.p>
      <M.h2 className="big" variants={up}>People liked your repos so much they left</M.h2>
      <Burst color="var(--blue)" />
      <M.div className="mega accent" variants={slam} style={megaSize(fmt(s.starsEarned))}>
        {fmt(n)}
      </M.div>
      <Squiggle />
      <h2 className="huge">
        <Letters text={s.starsEarned === 1 ? "star." : "stars."} />
      </h2>
      <M.p className="quip" variants={up}>{quips.stars(s)}</M.p>
      <div className="sparkles" aria-hidden>
        {Array.from({ length: 9 }, (_, i) => (
          <i key={i} style={{ left: `${[2, 8, 14, 84, 90, 96, 5, 88, 11][i]}%`, animationDelay: `${i * 340}ms` }}>
            ★
          </i>
        ))}
      </div>
    </motion.div>
  );
}

function SaveImage({ s }: { s: Stats }) {
  const [url, setUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [style, setStyle] = useState<ImageStyle>("story");
  const [theme, setTheme] = useState("cream");
  const file = () => new File([blob!], `commit-wrapped-${style === "receipt" ? "receipt-" : ""}${s.login}-${s.year}.png`, { type: "image/png" });
  const open = async (which: ImageStyle = style, colors: string = theme) => {
    setBusy(true);
    setStyle(which);
    setTheme(colors);
    try {
      const b = await makeStoryImage(s, which, colors);
      setBlob(b);
      setUrl((old) => {
        if (old) URL.revokeObjectURL(old);
        return URL.createObjectURL(b);
      });
    } catch (e: any) {
      setNote(e.message || "Couldn't make the image");
    } finally {
      setBusy(false);
    }
  };
  const save = async () => {
    if (!blob) return;
    const f = file();
    try {
      if (navigator.canShare && navigator.canShare({ files: [f] })) {
        await navigator.share({ files: [f], title: `My GitHub Wrapped ${s.year}`, text: `Made with ${SITE_HOST}` });
        return;
      }
    } catch (e: any) {
      if (e?.name === "AbortError") return;
    }
    const a = document.createElement("a");
    a.href = url!;
    a.download = f.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setNote("If nothing downloaded, press and hold the image to save it.");
  };
  const close = () => {
    if (url) URL.revokeObjectURL(url);
    setUrl(null);
    setBlob(null);
    setNote("");
  };
  return (
    <>
      <button className="btn" onClick={() => open()} disabled={busy}>
        {busy ? "Making it…" : "Save image"}
      </button>
      {url && createPortal(
        <div className="sheet" role="dialog" aria-modal="true" aria-label="Your story image" onClick={close}>
          <div className="sheet-in" onClick={(e) => e.stopPropagation()}>
            <div className="seg" role="group" aria-label="Image style">
              {(["story", "receipt"] as ImageStyle[]).map((k) => (
                <button key={k} aria-pressed={style === k} onClick={() => style !== k && open(k)} disabled={busy}>
                  {k === "story" ? "Story" : "Receipt"}
                </button>
              ))}
            </div>
            <div className="swatches" role="group" aria-label="Colors">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  aria-label={t.name}
                  aria-pressed={theme === t.id}
                  title={t.name}
                  disabled={busy}
                  onClick={() => theme !== t.id && open(style, t.id)}
                  style={{ background: `linear-gradient(135deg, ${t.bg} 0 55%, ${t.title} 55% 100%)` }}
                />
              ))}
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt={`Commit Wrapped: GitHub Wrapped ${s.year} summary for @${s.login}`} />
            <div className="actions">
              <button className="btn" onClick={save}>Save image</button>
              <button className="btn ghost" onClick={close}>Close</button>
            </div>
            <p className="mono hint">{note || "1080 × 1920, sized for stories"}</p>
          </div>
        </div>,
        document.body
      )}
      {!url && note && <p className="err">{note}</p>}
    </>
  );
}

function Secret({ s }: { s: Stats }) {
  const d = s.deep!;
  const pct = Math.round((d.privateCommits / Math.max(1, d.privateCommits + d.publicCommits)) * 100);
  const n = useCount(pct, 0.3);
  return (
    <motion.div className="sl" variants={slide}>
      <M.p className="kicker mono accent" variants={up}>Top secret</M.p>
      <M.h2 className="big" variants={up}>Of every commit you made this year,</M.h2>
      <M.div className="mega accent" variants={slam} style={megaSize(`${pct}%`)}>
        {n}%
      </M.div>
      <Squiggle />
      <h2 className="huge">
        <Letters text="were private." />
      </h2>
      <M.div className="pills" variants={row(0.1, 0.2)}>
        <motion.span className="pill dark" variants={pop}>🔒 {d.privateRepos} private repos</motion.span>
        <motion.span className="pill" variants={pop}>{d.publicRepos} public</motion.span>
      </M.div>
      <M.p className="quip" variants={up}>{deepQuips.secret(s)}</M.p>
    </motion.div>
  );
}

function hourLabel(hour: number) {
  return `${hour % 12 || 12} ${hour < 12 ? "a.m." : "p.m."}`;
}

function Clock({ s }: { s: Stats }) {
  const d = s.deep!;
  const max = Math.max(1, ...d.hours);
  const peak = d.hours.indexOf(Math.max(...d.hours));
  const total = Math.max(1, d.hours.reduce((a, b) => a + b, 0));
  const share = Math.round((d.hours[peak] / total) * 100);
  return (
    <motion.div className="sl" variants={slide}>
      <M.p className="kicker mono accent" variants={up}>Your power hour</M.p>
      <div className="word">
        <Letters text={hourLabel(peak)} />
      </div>
      <M.h2 className="big" variants={up}>
        {`${fmt(d.hours[peak])} ${d.hours[peak] === 1 ? "commit" : "commits"} in that one hour, ${share}% of your whole year.`}
      </M.h2>
      <M.div className="bars hours" aria-hidden variants={row(0.025, 0.1)}>
        {d.hours.map((v, i) => (
          <div key={i} className={i === peak ? "on" : ""}>
            <motion.i style={{ height: `${(v / max) * 100}%`, originY: 1 }} variants={grow} />
            <span className="mono">{i % 6 === 0 ? ["12a", "6a", "12p", "6p"][i / 6] : ""}</span>
          </div>
        ))}
      </M.div>
      {d.latest && d.lateNight > 0 && (
        <M.div className="terminal" variants={up}>
          <span className="mono">Latest-night commit · {d.latest.time} · {d.latest.repo}</span>
          <code>{d.latest.message}</code>
        </M.div>
      )}
      <M.p className="quip" variants={up}>{deepQuips.clock(s)}</M.p>
    </motion.div>
  );
}

function Voice({ s }: { s: Stats }) {
  const d = s.deep!;
  const top = d.words.slice(0, 6);
  const max = Math.max(1, ...top.map((w) => w[1]));
  const total = Math.max(1, d.counts.fix + d.counts.add);
  const extras = (["wip", "final", "please", "oops"] as const).filter((k) => d.counts[k] > 0).map((k) => `${k} ×${d.counts[k]}`);
  return (
    <motion.div className="sl" variants={slide}>
      <M.p className="kicker mono accent" variants={up}>In your own words</M.p>
      <M.h2 className="big" variants={up}>Your commit messages kept saying</M.h2>
      <M.div className="cloud" variants={row(0.08, 0.15)}>
        {top.map(([w, n], i) => (
          <motion.span
            key={w}
            className={`cword c${i % 3}`}
            style={{ fontSize: `${20 + (n / max) * 26}px` }}
            variants={pop}
            whileHover={{ scale: 1.1, rotate: i % 2 ? 4 : -4 }}
          >
            {w} <small className="mono">×{n}</small>
          </motion.span>
        ))}
      </M.div>
      {total > 1 && (
        <M.div className="tug" variants={up}>
          <div className="tug-bar">
            <motion.i className="fix" initial={{ width: 0 }} animate={{ width: `${(d.counts.fix / total) * 100}%` }} transition={{ delay: 0.9, type: "spring", stiffness: 60, damping: 14 }} />
            <motion.i className="add" initial={{ width: 0 }} animate={{ width: `${(d.counts.add / total) * 100}%` }} transition={{ delay: 0.9, type: "spring", stiffness: 60, damping: 14 }} />
          </div>
          <div className="tug-labels mono">
            <span>fix ×{d.counts.fix}</span>
            <span>add ×{d.counts.add}</span>
          </div>
          {extras.length > 0 && <p className="mono small">{extras.join(" · ")}</p>}
        </M.div>
      )}
      <M.p className="quip" variants={up}>{deepQuips.voice(s)}</M.p>
    </motion.div>
  );
}

function CommitLog({ s }: { s: Stats }) {
  const d = s.deep!;
  const pick = d.dramatic || d.longest!;
  const log = d.log!;
  const where = [d.dramatic?.when, `in ${pick.repo}`].filter(Boolean).join(" · ");
  return (
    <motion.div className="sl gitlog-sl" variants={slide}>
      <motion.ol className="gitlog mono" variants={row(0.05, 0.05)}>
        {log.map((c, i) => (
          <motion.li key={`${c.sha}${i}`} className={c.pick ? "pick" : ""} variants={c.pick ? slam : up}>
            <span className="sha">{c.sha}</span>
            <span className="msg">{c.message}</span>
          </motion.li>
        ))}
      </motion.ol>
      <div className="gitlog-foot">
        <M.h2 className="big2" variants={up}>{d.dramatic ? "Your most dramatic commit of the year" : "Your longest commit message"}</M.h2>
        <M.p className="mono gitlog-when" variants={up}>{where}</M.p>
        <M.p className="quip" variants={up}>{deepQuips.drama(s)}</M.p>
      </div>
    </motion.div>
  );
}

function Drama({ s }: { s: Stats }) {
  const d = s.deep!;
  const pick = d.dramatic || d.longest;
  if (!pick) return null;
  if (d.log && d.log.some((c) => c.pick)) return <CommitLog s={s} />;
  const words = pick.message.trim();
  const text = words.length > 150 ? `${words.slice(0, 150).replace(/\s+\S*$/, "")}…` : words;
  const size = text.length > 90 ? "drama-long" : text.length > 45 ? "drama-mid" : "";
  return (
    <motion.div className="sl" variants={slide}>
      <M.p className="kicker mono" variants={up}>{d.dramatic ? "Most dramatic commit" : "Longest commit message"}</M.p>
      <M.blockquote
        className={`drama ${size}`}
        variants={{
          hidden: { opacity: 0, scale: 0.6, rotate: -6 },
          show: { opacity: 1, scale: 1, rotate: -2, transition: { type: "spring", stiffness: 140, damping: 9, delay: 0.1 } },
          exit: { opacity: 0, scale: 0.8, transition: { duration: 0.2 } },
        }}
      >
        “{text}”
      </M.blockquote>
      <M.p className="mono" variants={up}>
        in {pick.repo}
      </M.p>
      <M.p className="quip" variants={up}>{deepQuips.drama(s)}</M.p>
    </motion.div>
  );
}

function Ai({ s }: { s: Stats }) {
  const d = s.deep!;
  const ai = d.ai!;
  const exact = (ai.commits / Math.max(1, d.commitsRead)) * 100;
  const pct = ai.commits >= d.commitsRead ? 100 : Math.min(99, Math.max(1, Math.round(exact)));
  const n = useCount(pct, 0.3);
  const filled = Math.max(1, Math.round(exact));
  return (
    <motion.div className="sl" variants={slide}>
      <M.p className="kicker mono accent" variants={up}>Your year with AI</M.p>
      <M.div className="ai-row" variants={up}>
        <M.div className="waffle" variants={row(0.004, 0.15)} aria-hidden>
          {Array.from({ length: 100 }, (_, i) => (
            <motion.i key={i} className={i < filled ? "on" : ""} variants={pop} />
          ))}
        </M.div>
        <div>
          <M.div className="mega accent" variants={slam} style={megaSize(`${pct}%`)}>
            {n}%
          </M.div>
          <M.h2 className="big" variants={up}>of your commits had an AI co-author.</M.h2>
        </div>
      </M.div>
      {ai.tools.length > 0 && (
        <M.div className="pills" variants={row(0.1, 0.2)}>
          {ai.tools.map(([name, count], i) => (
            <motion.span key={name} className={`pill${i === 0 ? " dark" : ""}`} variants={pop}>
              {name} · {fmt(count)}
            </motion.span>
          ))}
        </M.div>
      )}
      <M.p className="quip" variants={up}>{deepQuips.ai(s)}</M.p>
      <M.p className="mono small-note" variants={up}>From the co-author lines in {fmt(d.commitsRead)} commits.</M.p>
    </motion.div>
  );
}

function Lines({ s }: { s: Stats }) {
  const d = s.deep!;
  const a = useCount(d.added, 0.3);
  const del = useCount(d.deleted, 0.55);
  const file = d.topFiles[0];
  return (
    <motion.div className="sl" variants={slide}>
      <M.p className="kicker mono accent" variants={up}>Lines of code</M.p>
      {d.added > 0 && (
        <>
          <M.div className="plus" variants={slam}>+{fmt(a)}</M.div>
          <M.h2 className="big" variants={up}>{d.deleted > 0 ? "lines written," : "lines written. Nothing deleted."}</M.h2>
        </>
      )}
      {d.deleted > 0 && (
        <>
          <M.div className="minus" variants={slam}>−{fmt(del)}</M.div>
          <M.h2 className="big" variants={up}>{d.added > 0 ? "lines deleted." : "lines deleted, and not one written. Pure cleanup."}</M.h2>
        </>
      )}
      {file && (
        <M.div className="filecard" variants={pop}>
          <span className="mono">Most-edited file</span>
          <code>{file[0]}</code>
          <span className="mono">touched {file[1]} times</span>
        </M.div>
      )}
      <M.p className="quip" variants={up}>{deepQuips.lines(s)}</M.p>
    </motion.div>
  );
}

function Repo({ s }: { s: Stats }) {
  const d = s.deep!;
  if (!d.repoOfYear) return null;
  return (
    <motion.div className="sl" variants={slide}>
      <M.p className="kicker mono accent" variants={up}>Repo of the year</M.p>
      <M.div className="word repo-name" variants={slam}>
        {d.repoOfYear.name}
      </M.div>
      <M.h2 className="big" variants={up}>
        {fmt(d.repoOfYear.commits)} commits{d.repoOfYear.private ? ", all top secret." : "."}
      </M.h2>
      {d.ghosted.length > 0 && (
        <>
          <M.p className="kicker mono ghost-title" variants={up}>Ghosted 👻</M.p>
          <M.div className="ghosts" variants={row(0.12, 0.1)}>
            {d.ghosted.map((g, i) => (
              <motion.div key={g.name} className="ghost" variants={pop} style={{ rotate: [-2, 1.5, -1][i] }}>
                <strong>{g.name}</strong>
                <span className="mono">lasted {g.days} {g.days === 1 ? "day" : "days"}</span>
              </motion.div>
            ))}
          </M.div>
        </>
      )}
      <M.p className="quip" variants={up}>{deepQuips.repo(s)}</M.p>
    </motion.div>
  );
}

const ago = (h: number) => (h < 1 ? `${Math.max(1, Math.round(h * 60))} minutes` : h < 48 ? `${Math.round(h)} hours` : `${Math.round(h / 24)} days`);

function Prs({ s }: { s: Stats }) {
  const p = s.prs!;
  const n = useCount(p.opened, 0.3);
  const rate = Math.round((p.merged / Math.max(1, p.sampled)) * 100);
  return (
    <motion.div className="sl" variants={slide}>
      <M.p className="kicker mono accent" variants={up}>Pull requests</M.p>
      <M.h2 className="big" variants={up}>You opened</M.h2>
      <M.div className="mega accent" variants={slam} style={megaSize(fmt(p.opened))}>
        {fmt(n)}
      </M.div>
      <Squiggle />
      <h2 className="huge">
        <Letters text={p.opened === 1 ? "pull request." : "pull requests."} />
      </h2>
      {p.sampled > 0 && p.merged === 0 && (
        <M.p className="lead" variants={up}>
          None merged yet. {p.reviews > 0 ? `But you reviewed ${fmt(p.reviews)} for other people.` : "Patience is a virtue."}
        </M.p>
      )}
      {p.merged > 0 && (
      <M.div className="ring-row" variants={up}>
        <div className="ring-wrap">
          <div className="ring" style={{ ["--p" as string]: rate } as React.CSSProperties} />
          <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }}>
            {rate}%
          </motion.span>
        </div>
        <p>
          <strong>merged.</strong>
          <br />
          {p.reviews > 0 && <>You also reviewed {fmt(p.reviews)} for other people.</>}
        </p>
      </M.div>
      )}
      {p.fastest && (
        <M.div className="filecard" variants={pop}>
          <span className="mono">Fastest merge · {ago(p.fastest.hours)}</span>
          <code>{p.fastest.title}</code>
        </M.div>
      )}
      <M.p className="quip" variants={up}>{prQuips.prs(s)}</M.p>
    </motion.div>
  );
}

function Issues({ s }: { s: Stats }) {
  const i = s.issues!;
  const n = useCount(i.opened, 0.3);
  const open = Math.max(0, i.sampled - i.closed);
  return (
    <motion.div className="sl" variants={slide}>
      <M.p className="kicker mono accent" variants={up}>Issues</M.p>
      <M.h2 className="big" variants={up}>You reported</M.h2>
      <M.div className="mega accent" variants={slam} style={megaSize(fmt(i.opened))}>
        {fmt(n)}
      </M.div>
      <Squiggle />
      <h2 className="huge">
        <Letters text={i.opened === 1 ? "issue." : "issues."} />
      </h2>
      <M.div className="pills" variants={row(0.1, 0.2)}>
        {i.closed > 0 ? (
          <motion.span className="pill dark" variants={pop}>✓ {i.closed} closed</motion.span>
        ) : (
          <motion.span className="pill dark" variants={pop}>none closed yet</motion.span>
        )}
        {open > 0 && <motion.span className="pill" variants={pop}>{open} still open</motion.span>}
      </M.div>
      {i.mostTalkedAbout && (
        <M.div className="filecard" variants={pop}>
          <span className="mono">Most talked about · {i.mostTalkedAbout.comments} comments</span>
          <code>{i.mostTalkedAbout.title}</code>
        </M.div>
      )}
      <M.p className="quip" variants={up}>{prQuips.issues(s)}</M.p>
    </motion.div>
  );
}

function MiniGraph({ s }: { s: Stats }) {
  const max = Math.max(1, ...s.calendarData.map((x) => x.contributionCount));
  const first = s.calendarData[0]?.weekday ?? 0;
  const cells = [...Array(first).fill(null), ...s.calendarData];
  return (
    <div className="mini-graph">
      {cells.map((c, k) =>
        c ? (
          <i
            key={k}
            className={`l${level(c.contributionCount, max)}${s.bestDay?.date === c.date ? " best" : ""}`}
            style={{ animationDelay: `${700 + Math.floor(k / 7) * 14}ms` }}
          />
        ) : (
          <b key={k} />
        )
      )}
    </div>
  );
}

function useFitSummary() {
  const box = useRef<HTMLDivElement>(null);
  const fit = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const outer = box.current, inner = fit.current;
    if (!outer || !inner) return;
    const measure = () => {
      inner.style.zoom = "1";
      const over = outer.scrollHeight - outer.clientHeight;
      if (over > 0) inner.style.zoom = String(Math.max(0.6, (inner.offsetHeight - over - 2) / inner.offsetHeight));
    };
    measure();
    const later = setTimeout(measure, 1400);
    const watch = new ResizeObserver(measure);
    watch.observe(outer);
    return () => {
      clearTimeout(later);
      watch.disconnect();
    };
  }, []);
  return { box, fit };
}

function Summary({ s, onReplay }: { s: Stats; onReplay: () => void }) {
  const [copied, setCopied] = useState(false);
  const { box, fit } = useFitSummary();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${location.origin}/u/${s.login}`);
      setCopied(true);
      fetch("/api/shared", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ login: s.login }), keepalive: true }).catch(() => {});
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };
  const weekMax = Math.max(1, ...s.weekdayTotals);
  const monthMax = Math.max(1, ...s.monthTotals);
  const yearDays = Math.max(1, s.calendarData.length);
  const viz: Record<string, JSX.Element | null> = {
    Contributions: (
      <span className="tv tv-bars">
        {s.monthTotals.map((v, i) => <i key={i} style={{ height: `${15 + (v / monthMax) * 85}%` }} />)}
      </span>
    ),
    "Longest streak": s.longestStreak ? (
      <span className="tv tv-dots">
        {Array.from({ length: Math.min(7, s.longestStreak) }, (_, i) => <i key={i} />)}
      </span>
    ) : null,
    "Favorite day": (
      <span className="tv tv-bars">
        {s.weekdayTotals.map((v, i) => <i key={i} className={v === weekMax ? "hi" : ""} style={{ height: `${15 + (v / weekMax) * 85}%` }} />)}
      </span>
    ),
    "Peak month": (
      <span className="tv tv-bars">
        {s.monthTotals.map((v, i) => <i key={i} className={v === monthMax ? "hi" : ""} style={{ height: `${15 + (v / monthMax) * 85}%` }} />)}
      </span>
    ),
    "Active days": (
      <svg className="tv tv-ring" viewBox="0 0 36 36">
        <circle cx="18" cy="18" r="14" />
        <circle cx="18" cy="18" r="14" className="fill" style={{ strokeDasharray: `${(s.activeDays / yearDays) * 88} 88` }} />
      </svg>
    ),
    Stars: <span className="tv tv-star">★</span>,
  };
  const tiles = [
    { k: "Contributions", v: s.totalCommits ? fmt(s.totalCommits) : "a quiet year", bg: "var(--green)", fg: "var(--ink)" },
    { k: "Longest streak", v: s.longestStreak ? `${s.longestStreak} ${s.longestStreak === 1 ? "day" : "days"}` : "next year", bg: "var(--blue)", fg: "var(--paper)" },
    { k: "Favorite day", v: s.mostActiveDay.name || "every day", bg: "var(--lime)", fg: "var(--ink)" },
    { k: "Peak month", v: s.mostActiveMonth.name || "coming soon", bg: "var(--pink)", fg: "var(--ink)" },
    { k: "Active days", v: fmt(s.activeDays), bg: "#ffffff", fg: "var(--ink)" },
    { k: "Stars", v: s.starsEarned ? fmt(s.starsEarned) : "hidden gem", bg: "var(--ink)", fg: "var(--paper)" },
  ];
  const langs = s.languageShares?.length
    ? s.languageShares
    : s.topLanguages.map((name) => ({ name, share: 1 / s.topLanguages.length }));
  return (
    <motion.div className="sl summary" variants={slide} ref={box}>
      <div className="sum-fit" ref={fit}>
      <M.div className="sum-who" variants={up}>
        {s.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="sum-avatar" src={s.avatarUrl} alt="" draggable={false} />
        ) : (
          <span className="sum-avatar avatar-blank">{firstName(s)[0]}</span>
        )}
        <span className="kicker mono">
          @{s.login} · {s.year}
        </span>
      </M.div>
      <h2 className="big">
        <Letters text="That was your year." />
      </h2>
      <M.div className="badges" variants={row(0.1, 0)}>
        <motion.div className="type" variants={pop}>
          <span className="mono">Your coder type</span>
          <strong>{quips.type(s)}</strong>
        </motion.div>
        {s.totalCommits >= 50 && (
          <motion.div className="type rank" variants={pop}>
            <span className="mono">On GitHub</span>
            <strong>{s.commitRank}</strong>
          </motion.div>
        )}
      </M.div>
      <M.div className="tiles" variants={row(0.08, 0.1)}>
        {tiles.map((t, i) => (
          <motion.div
            key={t.k}
            className="tile"
            style={{ background: t.bg, color: t.fg }}
            variants={{
              hidden: { opacity: 0, scale: 0.4, rotate: i % 2 ? 18 : -18, y: 60 },
              show: { opacity: 1, scale: 1, rotate: 0, y: 0, transition: bouncy },
              exit: { opacity: 0, scale: 0.6, transition: { duration: 0.18 } },
            }}
            whileHover={{ rotate: i % 2 ? 2 : -2, scale: 1.04 }}
            whileTap={{ scale: 0.95 }}
          >
            <span className="mono">{t.k}</span>
            {viz[t.k]}
            <strong className={t.v.length > 9 ? "long" : t.v.length > 7 ? "mid" : undefined}>{t.v}</strong>
          </motion.div>
        ))}
      </M.div>
      {langs.length > 0 && (
        <M.div className="sum-langs" variants={up} role="img" aria-label={`Top languages: ${langs.map((lang) => `${lang.name} ${Math.round(lang.share * 100)}%`).join(", ")}`}>
          <span className="mono">Top languages</span>
          <div className="sum-lang-bar">
            {langs.map((lang, i) => (
              <motion.i
                key={lang.name}
                className={`lc${i}`}
                style={{ flexGrow: lang.share, originX: 0 }}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: 0.5 + i * 0.08, type: "spring", stiffness: 140, damping: 18 }}
              />
            ))}
          </div>
          <ul className="sum-lang-keys">
            {langs.map((lang, i) => (
              <li key={lang.name}>
                <b className={`lc${i}`} />
                {lang.name} <span className="dim">{Math.round(lang.share * 100)}%</span>
              </li>
            ))}
          </ul>
        </M.div>
      )}
      <M.div className="mini" variants={up} role="img" aria-label="Your contribution graph for the year">
        <span className="mono">Your year</span>
        <MiniGraph s={s} />
        <span className="sum-site">{SITE_HOST}</span>
      </M.div>
      </div>
      <M.div className="actions" variants={up} onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
        <SaveImage s={s} />
        <motion.button className="btn ghost" onClick={onReplay} whileTap={{ scale: 0.94 }}>
          Watch again
        </motion.button>
        <motion.button className="btn ghost" onClick={copy} whileTap={{ scale: 0.94 }}>
          {copied ? "Link copied" : "Copy link"}
        </motion.button>
      </M.div>
    </motion.div>
  );
}

export const C = { ink: "#1c1712", paper: "#fbf3e4", blue: "#5a4fe0", lime: "#ffd45c", green: "#6cc485", pink: "#ff7a59" };

export function slides(onReplay: () => void): Slide[] {
  return [
    { id: "intro", bg: C.green, fg: C.ink, accent: C.ink, label: "Hello", render: (s) => <Intro s={s} /> },
    { id: "total", bg: C.ink, fg: C.paper, accent: C.lime, label: "Contributions", render: (s) => <Total s={s} /> },
    { id: "secret", deep: true, when: (s) => !!(s.deep && s.deep.privateCommits > 0), bg: C.paper, fg: C.ink, accent: C.pink, label: "Private work", render: (s) => <Secret s={s} /> },
    { id: "calendar", when: (s) => s.activeDays > 0, bg: C.pink, fg: C.ink, accent: C.ink, label: "Your year", render: (s) => <Calendar s={s} /> },
    { id: "streak", when: (s) => s.longestStreak > 0, bg: C.blue, fg: C.paper, accent: C.lime, label: "Streak", render: (s) => <Streak s={s} /> },
    { id: "weekday", when: (s) => s.totalCommits > 0 && !!s.mostActiveDay.name, bg: C.lime, fg: C.ink, accent: C.blue, label: "Favorite day", render: (s) => <Weekday s={s} /> },
    { id: "clock", deep: true, when: (s) => !!(s.deep && s.deep.commitsRead > 0), bg: C.ink, fg: C.paper, accent: C.lime, label: "Commit clock", render: (s) => <Clock s={s} /> },
    { id: "month", when: (s) => s.totalCommits > 0 && !!s.mostActiveMonth.name, bg: C.green, fg: C.ink, accent: C.blue, label: "Peak month", render: (s) => <Month s={s} /> },
    { id: "voice", deep: true, when: (s) => !!(s.deep && s.deep.words.length > 0), bg: C.paper, fg: C.ink, accent: C.blue, label: "Commit messages", render: (s) => <Voice s={s} /> },
    { id: "drama", deep: true, when: (s) => !!(s.deep?.dramatic || s.deep?.longest), bg: C.pink, fg: C.ink, accent: C.ink, label: "Most dramatic commit", render: (s) => <Drama s={s} /> },
    { id: "ai", deep: true, when: (s) => !!(s.deep?.ai && s.deep.ai.commits > 0), bg: C.blue, fg: C.paper, accent: C.lime, label: "Your year with AI", render: (s) => <Ai s={s} /> },
    { id: "lines", deep: true, when: (s) => !!(s.deep && s.deep.added + s.deep.deleted > 0), bg: C.ink, fg: C.paper, accent: C.green, label: "Lines of code", render: (s) => <Lines s={s} /> },
    { id: "prs", when: (s) => !!s.prs && s.prs.opened > 0, bg: C.paper, fg: C.ink, accent: C.blue, label: "Pull requests", render: (s) => <Prs s={s} /> },
    { id: "issues", when: (s) => !!s.issues && s.issues.opened > 0, bg: C.pink, fg: C.ink, accent: C.ink, label: "Issues", render: (s) => <Issues s={s} /> },
    { id: "opensource", when: (s) => !!s.openSource?.count, bg: C.ink, fg: C.paper, accent: C.pink, label: "Open source", render: (s) => <OpenSource s={s} /> },
    { id: "languages", when: (s) => s.topLanguages.length > 0, bg: C.blue, fg: C.paper, accent: C.lime, label: "Languages", render: (s) => <Languages s={s} /> },
    { id: "repo", deep: true, when: (s) => !!s.deep?.repoOfYear, bg: C.lime, fg: C.ink, accent: C.blue, label: "Repo of the year", render: (s) => <Repo s={s} /> },
    { id: "stars", bg: C.green, fg: C.ink, accent: C.blue, label: "Stars", render: (s) => <Stars s={s} /> },
    { id: "summary", bg: C.paper, fg: C.ink, accent: C.blue, label: "Summary", render: (s) => <Summary s={s} onReplay={onReplay} /> },
  ];
}

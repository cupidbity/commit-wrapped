import { useEffect, useState } from "react";
import { AnimatePresence, animate, motion, useInView } from "framer-motion";
import { useRef } from "react";
import Globe from "./Globe";
import { LOGIN_RE, SITE_URL, SOURCE_URL } from "@/lib/site";
import { demoStats } from "@/lib/wrapped";
import { CARD_COLORS, CardColor, DEFAULT_CARD_COLOR } from "@/lib/cardColors";
import { ImageStyle, makeStoryImage } from "@/lib/storyImage";

const REPO = SOURCE_URL;

const rise = {
  initial: { opacity: 0, y: 40 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.25 },
  transition: { type: "spring" as const, stiffness: 90, damping: 18 },
};

const FREE = [
  ["Contributions", "Every green square, counted."],
  ["Your year, square by square", "The whole graph, with your busiest day lit up."],
  ["Longest streak", "How many days in a row you showed up."],
  ["Favorite day and month", "When you ship the most."],
  ["Pull requests and issues", "Opened, merged, and the fastest merge."],
  ["Top languages and stars", "What you spoke, and who noticed."],
];
const EXTRA = [
  ["Top secret", "How much of your work was in private repos."],
  ["Power hour", "Your commits by the hour, and the one hour you ship the most."],
  ["In your own words", "The words your commit messages keep using."],
  ["Most dramatic commit", "We all have one. Yours is on a slide."],
  ["Lines of code", "Written, deleted, and your most-edited file."],
  ["Repo of the year", "Plus the repos you ghosted after a few days."],
];
function Peek({ bg, fg, accent, label, big, word, tilt, delay }: { bg: string; fg: string; accent: string; label: string; big: string; word: string; tilt: number; delay: number }) {
  return (
    <motion.div
      className="peek"
      style={{ background: bg, color: fg }}
      initial={{ opacity: 0, y: 80, rotate: tilt * 3 }}
      animate={{ opacity: 1, y: 0, rotate: tilt }}
      transition={{ type: "spring", stiffness: 80, damping: 13, delay }}
      whileHover={{ y: -10, rotate: 0, scale: 1.03 }}
    >
      <span className="peek-top">commit wrapped</span>
      <span className="peek-label" style={{ color: accent }}>
        {label}
      </span>
      <strong style={{ color: accent }}>{big}</strong>
      <span className="peek-word">{word}</span>
    </motion.div>
  );
}

function Counter({ total, live, year }: { total: number; live: number | null; year: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.5 });
  const [n, setN] = useState(0);
  const shown = useRef(0);
  useEffect(() => {
    if (!seen) return;
    const c = animate(shown.current, total, {
      duration: shown.current ? 0.8 : 1.8,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        shown.current = v;
        setN(Math.round(v));
      },
    });
    return () => c.stop();
  }, [seen, total]);
  const quip = total < 50 ? "Early. You could be one of the first." : total < 1000 ? "A nice little crowd so far." : total < 100000 ? "That's a lot of green squares." : "That's a lot of power hours.";
  return (
    <section className="lp-sec lp-count" ref={ref}>
      <div className="lp-wrap">
        <span className="lp-kicker">so far in {year}</span>
        <div className="lp-big">
          {n.toLocaleString()}
          <motion.span className="lp-plus" animate={{ rotate: [0, 14, 0] }} transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}>
            +
          </motion.span>
        </div>
        <p className="lp-count-sub">years unwrapped. {quip}</p>
      </div>
    </section>
  );
}

function readmeMarkdown(login: string, year: number, color: CardColor) {
  const card = `${SITE_URL}/api/card?u=${login}${color === DEFAULT_CARD_COLOR ? "" : `&color=${color}`}`;
  return [
    `<a href="${SITE_URL}/u/${login}">`,
    `  <picture>`,
    `    <source media="(prefers-color-scheme: dark)" srcset="${card}&theme=dark">`,
    `    <img alt="Commit Wrapped ${year}" src="${card}&theme=light" width="600">`,
    `  </picture>`,
    `</a>`,
  ].join("\n");
}

function readmePreview(login: string, color: CardColor) {
  if (!login && color === DEFAULT_CARD_COLOR) return "/readme-card-sample.png";
  return `/api/card?u=${login}&theme=dark${color === DEFAULT_CARD_COLOR ? "" : `&color=${color}`}`;
}

function ReadmeCard({ year }: { year: number }) {
  const [typed, setTyped] = useState("");
  const [copied, setCopied] = useState(false);
  const [color, setColor] = useState<CardColor>(DEFAULT_CARD_COLOR);
  const login = typed.trim().replace(/^@/, "");
  const valid = LOGIN_RE.test(login);
  const shown = valid ? login : "your-username";
  const markdown = readmeMarkdown(shown, year, color);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };
  return (
    <section className="lp-sec lp-ink" id="readme">
      <motion.div {...rise} className="lp-wrap lp-readme">
        <div>
          <h2 className="lp-h2">Put it on your README.</h2>
          <p className="lp-lead">A card for your GitHub profile that keeps itself up to date until December 31. Paste it once and it stays there all year.</p>
          <label className="lp-readme-name">
            <span>Your GitHub username</span>
            <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="your-username" spellCheck={false} autoCapitalize="off" autoComplete="off" />
          </label>
          <div className="lp-readme-colors">
            <span id="readme-color-label">Card color</span>
            <div className="swatches" role="group" aria-labelledby="readme-color-label">
              {CARD_COLORS.map((choice) => (
                <button
                  key={choice.id}
                  aria-label={choice.name}
                  aria-pressed={color === choice.id}
                  title={choice.name}
                  onClick={() => setColor(choice.id)}
                  style={{ background: `linear-gradient(135deg, #1c1712 0 50%, ${choice.dark} 50% 100%)` }}
                />
              ))}
            </div>
          </div>
          <div className="lp-code">
            <div className="lp-code-top">
              <span>Markdown for your README</span>
              <button className="btn" onClick={copy} disabled={!valid}>
                {copied ? "Copied" : "Copy markdown"}
              </button>
            </div>
            <pre>{markdown}</pre>
          </div>
        </div>
        <figure className="lp-readme-preview">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={readmePreview(valid ? login : "", color)} alt={valid ? `README card for @${login}` : "Example README card"} />
          <figcaption>{valid ? "Updates every few hours" : color === DEFAULT_CARD_COLOR ? "Sample data" : "Type your username to see yours"}</figcaption>
        </figure>
      </motion.div>
    </section>
  );
}

export default function Landing({
  year,
  error,
  signInHref = "/api/auth/login",
  demoHref = "?demo",
  onLookup,
  count,
  onSignOut,
  onReopen,
}: {
  onSignOut?: () => void;
  onReopen?: () => void;
  count?: { total: number | null; live: number | null; countries?: Record<string, number> | null };
  year: number;
  error?: string;
  signInHref?: string;
  demoHref?: string;
  onLookup: (username: string) => void;
}) {
  const [name, setName] = useState("");
  const [mode, setMode] = useState<"public" | "private">("public");
  const signedIn = !!onSignOut;
  useEffect(() => {
    if (signedIn) setMode("private");
  }, [signedIn]);
  const [shots, setShots] = useState<{ url: string; label: string }[]>([]);

  useEffect(() => {
    let urls: string[] = [];
    let live = true;
    (async () => {
      const s = demoStats();
      const list: [ImageStyle, string, string][] = [
        ["story", "midnight", "Story card · Midnight"],
        ["receipt", "coral", "Receipt · Coral"],
        ["story", "cream", "Story card · Cream"],
      ];
      const out: { url: string; label: string }[] = [];
      for (const [style, theme, label] of list) {
        try {
          const url = URL.createObjectURL(await makeStoryImage(s, style, theme));
          urls.push(url);
          out.push({ url, label });
        } catch {}
      }
      if (live) setShots(out);
    })();
    return () => {
      live = false;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const lookup = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) onLookup(name);
  };

  return (
    <div className="lp">
      {count?.live ? (
        <div className="lp-live" aria-live="polite">
          <span className="lp-dot" /> <b>{count.live.toLocaleString()}</b> unwrapping right now
        </div>
      ) : null}
      <nav className="lp-nav">
        <a className="lp-brand" href="#top">
          <span className="logo" /> commit wrapped <span className="dim">{year}</span>
        </a>
        <div className="lp-links">
          <a href="#inside">What&apos;s inside</a>
          <a href="#privacy">Privacy</a>
          {REPO && <a href={REPO}>Code</a>}
          {onSignOut ? (
            <button className="btn small-btn" onClick={onSignOut}>
              Sign out
            </button>
          ) : (
            <a className="btn small-btn" href={signInHref}>
              Sign in
            </a>
          )}
        </div>
      </nav>

      <header className="lp-hero" id="top">
        <div className="lp-blob b1" aria-hidden />
        <div className="lp-blob b2" aria-hidden />
        <div className="lp-hero-text">
          <motion.h1 className="lp-h1" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 90, damping: 16 }}>
            <span className="lp-eyebrow">GitHub Wrapped {year}</span>
            Your year in code, <em>private repos included.</em>
          </motion.h1>
          <motion.p className="lp-sub" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            Your GitHub year in review, told like a story: streaks, pull requests, your power hour and your most dramatic commit message. Then save it as a card or a receipt.
          </motion.p>
          <motion.div className="lp-cta" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
            <div className="lp-mode" role="tablist" aria-label="What to include">
              {(
                [
                  ["public", "Public only", "no sign-in"],
                  ["private", "Public + private", "sign in"],
                ] as const
              ).map(([id, t, d]) => (
                <button key={id} role="tab" aria-selected={mode === id} className={mode === id ? "on" : ""} onClick={() => setMode(id)}>
                  {mode === id && <motion.span layoutId="lp-mode-pill" className="lp-mode-pill" transition={{ type: "spring", stiffness: 380, damping: 30 }} />}
                  <span className="lp-mode-t">{t}</span>
                  <span className="lp-mode-d">{d}</span>
                </button>
              ))}
            </div>
            <AnimatePresence mode="wait" initial={false}>
              {mode === "public" ? (
                <motion.div key="pub" className="lp-mode-body" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.22 }}>
                  <form className="field lp-field" onSubmit={lookup}>
                    <span className="mono">@</span>
                    <input value={name} onChange={(e) => setName(e.target.value)} placeholder="any username" aria-label="GitHub username" autoComplete="off" autoCapitalize="off" spellCheck={false} />
                    <button className="btn small-btn" type="submit">
                      Unwrap
                    </button>
                  </form>
                  <p className="lp-mode-note">Works for anyone, including you. Only public repos and activity GitHub already shows on the profile.</p>
                </motion.div>
              ) : (
                <motion.div key="priv" className="lp-mode-body" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.22 }}>
                  {onSignOut ? (
                    <>
                      <div className="lp-signed">
                        <button className="btn big-btn lp-signin" onClick={onReopen}>
                          See my year again
                        </button>
                        <button className="lp-link lp-signout" onClick={onSignOut}>
                          Sign out
                        </button>
                      </div>
                      <p className="lp-mode-note">
                        You&apos;re signed in with GitHub in this tab. To switch to a different account, sign out here, then{" "}
                        <a href="https://github.com/logout" target="_blank" rel="noreferrer">
                          sign out on github.com
                        </a>{" "}
                        before signing in again.
                      </p>
                    </>
                  ) : (
                    <>
                      <a className="btn big-btn lp-signin" href={signInHref}>
                        Sign in with GitHub
                      </a>
                      <p className="lp-mode-note">Adds six extra screens from your private repos. Read-only, you pick which repos, and it all runs in your browser.</p>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
            {error && (
              <p className="err" role="alert">
                {error}
              </p>
            )}
            <a className="lp-demo" href={demoHref}>
              Watch the demo →
            </a>
          </motion.div>
        </div>
        <div className="lp-peeks" aria-hidden>
          <Peek bg="#5a4fe0" fg="#fbf3e4" accent="#ff8fc4" label="longest streak" big="41" word="days." tilt={-7} delay={0.2} />
          <Peek bg="#1c1712" fg="#fbf3e4" accent="#6cc485" label="your commit clock" big="32" word="commits after midnight" tilt={4} delay={0.35} />
          <Peek bg="#ff7a59" fg="#1c1712" accent="#1c1712" label="top secret" big="65%" word="was private." tilt={-2} delay={0.5} />
        </div>
      </header>

      {count?.total ? <Counter total={count.total} live={count.live} year={year} /> : null}
      {count?.countries && Object.keys(count.countries).length ? <Globe countries={count.countries} year={year} /> : null}

      <section className="lp-sec lp-cream" id="inside">
        <motion.div {...rise} className="lp-wrap">
          <h2 className="lp-h2">Fifteen-ish screens about you.</h2>
          <p className="lp-lead">Signing in adds the screens only your private repos can make.</p>
          <div className="lp-cols">
            <div>
              <h3 className="lp-h3">For everyone</h3>
              <ul className="lp-list">
                {FREE.map(([t, d], i) => (
                  <motion.li key={t} initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }}>
                    <strong>{t}</strong>
                    <span>{d}</span>
                  </motion.li>
                ))}
              </ul>
            </div>
            <div className="lp-extra">
              <h3 className="lp-h3">
                Signed-in extras <span className="lp-tag">private repos</span>
              </h3>
              <ul className="lp-list">
                {EXTRA.map(([t, d], i) => (
                  <motion.li key={t} initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }}>
                    <strong>{t}</strong>
                    <span>{d}</span>
                  </motion.li>
                ))}
              </ul>
            </div>
          </div>
        </motion.div>
      </section>

      <section className="lp-sec lp-moss">
        <motion.div {...rise} className="lp-wrap">
          <h2 className="lp-h2">Then post it.</h2>
          <p className="lp-lead">The last screen saves a story-size image. Pick a colorful card or a paper receipt, in one of five color schemes.</p>
          <div className="lp-shots">
            {(shots.length ? shots : [null, null, null]).map((sh, i) => (
              <motion.figure key={i} initial={{ opacity: 0, y: 50, rotate: [-4, 2, 5][i] * 2 }} whileInView={{ opacity: 1, y: 0, rotate: [-4, 2, 5][i] }} viewport={{ once: true }} transition={{ type: "spring", stiffness: 70, damping: 14, delay: i * 0.12 }}>
                {sh ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={sh.url} alt={`Example: ${sh.label}`} loading="lazy" />
                ) : (
                  <div className="lp-shot-wait" />
                )}
                <figcaption>{sh ? sh.label : "Drawing an example…"}</figcaption>
              </motion.figure>
            ))}
          </div>
        </motion.div>
      </section>

      <ReadmeCard year={year} />

      <section className="lp-sec lp-coral" id="privacy">
        <motion.div {...rise} className="lp-wrap lp-privacy">
          <h2 className="lp-h2">Your code stays yours.</h2>
          <ul className="lp-promises">
            <li>
              <strong>Read-only.</strong> The app can&apos;t change anything in your repos.
            </li>
            <li>
              <strong>Worked out in your browser.</strong> Your commits and messages never touch our server.
            </li>
            <li>
              <strong>Nothing private saved.</strong> Close the tab and your private stats are gone.
            </li>
            <li>
              <strong>You&apos;re in control.</strong> Remove access anytime in your GitHub settings.
            </li>
          </ul>
          <p className="lp-small">
            Organization repos show up once the organization approves the app. It&apos;s free
            {REPO ? " and open source" : ""}.
          </p>
          {REPO && (
            <a className="lp-link" href={REPO}>
              Don&apos;t take our word for it: read the code →
            </a>
          )}
        </motion.div>
      </section>

      <section className="lp-sec lp-cream lp-aka">
        <motion.div {...rise} className="lp-wrap">
          <h2 className="lp-h2">Whatever you call it.</h2>
          <p className="lp-lead">
            GitHub Wrapped, a GitHub year in review, GitHub Rewind, GitHub Replay, your year in code, or Spotify Wrapped for developers: Commit Wrapped turns a year of commits, pull requests and green contribution squares into a story you can tap through and share. It works for any public GitHub profile, and for your private repos once you sign in.
          </p>
        </motion.div>
      </section>

      <section className="lp-sec lp-ink lp-credit" aria-labelledby="credit-h">
        <motion.div {...rise} className="lp-wrap">
          <div className="lp-credit-card">
            <span className="lp-kicker">a fork, with love</span>
            <h2 className="lp-h2" id="credit-h">
              Built on <a href="https://git-wrapped.com">Git Wrapped</a>.
            </h2>
            <p>
              Commit Wrapped is {REPO ? "an open-source" : "a"} fork and extension of <a href="https://git-wrapped.com">Git Wrapped</a> by{" "}
              <a href="https://github.com/gabriel-pineda">Gabriel Pineda</a>. The original stats and the whole idea of a Wrapped for your GitHub year are theirs. This version adds
              sign-in for private repos, the extra screens, the story and receipt images, and this homepage.
            </p>
            <p className="lp-credit-fine">
              It isn&apos;t made or run by the Git Wrapped team or by GitHub. Want the original? Go to <a href="https://git-wrapped.com">git-wrapped.com</a>.
            </p>
            <div className="lp-credit-links">
              <a className="btn small-btn" href="https://git-wrapped.com">
                Visit Git Wrapped →
              </a>
              <a className="lp-link" href="https://github.com/gabriel-pineda/git-wrapped-api">
                Original code
              </a>
              {REPO && (
                <a className="lp-link" href={REPO}>
                  This fork&apos;s code
                </a>
              )}
            </div>
          </div>
        </motion.div>
      </section>

      <footer className="lp-foot">
        <span>
          commit wrapped {year} · made by <a href="https://github.com/cupidbity">@cupidbity</a> · built on{" "}
          <a href="https://github.com/gabriel-pineda/git-wrapped-api">git-wrapped</a> by <a href="https://github.com/gabriel-pineda">@gabriel-pineda</a>
        </span>
        <span>
          {REPO && (
            <>
              <a href={REPO}>Source code</a> ·{" "}
            </>
          )}
          not affiliated with GitHub
        </span>
      </footer>
    </div>
  );
}

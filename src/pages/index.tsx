import Head from "next/head";
import { useEffect, useRef, useState } from "react";
import Story from "@/components/Story";
import Loading from "@/components/Loading";
import Landing from "@/components/Landing";
import { Stats, demoStats } from "@/lib/wrapped";
import { LOGIN_RE, SITE_NAME, SITE_URL } from "@/lib/site";
import { useRouter } from "next/router";
import { countWrapped, useCount, usePresence } from "@/lib/useCounter";
import { installationCount, signedInWrapped } from "@/lib/deep";

import { TOKEN_KEY, cacheStats, forgetToken, readCachedStats, readToken } from "@/lib/token";
const APP_SLUG = process.env.NEXT_PUBLIC_GITHUB_APP_SLUG;

const DESCRIPTION =
  "Your GitHub year in review, Spotify Wrapped style: streaks, pull requests, top languages, your power hour and private repos. Save it as a story card or receipt. Free.";

export default function Home() {
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ pct: number; what: string } | null>(null);
  const [error, setError] = useState("");
  const [needsRepos, setNeedsRepos] = useState<string | null>(null);
  const year = new Date().getFullYear();
  usePresence();
  const count = useCount(!stats);
  const [isDemo, setIsDemo] = useState(false);
  useEffect(() => {
    if (stats && !isDemo) countWrapped(stats.login);
  }, [stats, isDemo]);

  const loadPublic = async (name: string) => {
    const login = name
      .trim()
      .replace(/^@/, "")
      .replace(/^(https?:\/\/)?(www\.)?github\.com\//i, "")
      .replace(/[/?#].*$/, "");
    if (!login) return;
    if (!LOGIN_RE.test(login)) {
      setError("That doesn't look like a GitHub username.");
      return;
    }
    setError("");
    setLoading(login);
    await Promise.all([router.push(`/u/${login}`), new Promise((r) => setTimeout(r, 2200))]).catch(() => setLoading(null));
  };

  const run = useRef(0);
  const [signedIn, setSignedIn] = useState(false);

  const loadSignedIn = async (token: string, skipRepoCheck = false) => {
    const mine = ++run.current;
    setError("");
    setNeedsRepos(null);
    setLoading("you");
    try {
      const cached = await readCachedStats<Stats>(token, year);
      if (cached) {
        if (run.current === mine) setStats(cached);
        return;
      }
      if (!skipRepoCheck && APP_SLUG && (await installationCount(token)) === 0) {
        setNeedsRepos(token);
        return;
      }
      const s = await signedInWrapped(token, year, (pct, what) => run.current === mine && setProgress({ pct, what }));
      cacheStats(token, year, s);
      if (run.current === mine) setStats(s);
    } catch (e: any) {
      if (run.current !== mine) return;
      if (/expired|401/.test(e.message || "")) forgetToken();
      setError(e.message || "Couldn't read your GitHub");
    } finally {
      setLoading(null);
      setProgress(null);
    }
  };

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const hashToken = new URLSearchParams(location.hash.slice(1)).get("t");
    if (hashToken) {
      try {
        sessionStorage.setItem(TOKEN_KEY, hashToken);
      } catch {}
      history.replaceState(null, "", "/");
    }
    if (q.get("signin") === "expired") setError("That sign-in took too long. Try again.");
    if (q.get("signin") === "failed") setError("GitHub didn't let us sign you in. Try again.");
    const token = hashToken || readToken();
    setSignedIn(!!token);
    if (q.has("demo")) {
      setIsDemo(true);
      setLoading("cupid-demo");
      const mine = ++run.current;
      setTimeout(() => {
        if (run.current !== mine) return;
        setStats(demoStats());
        setLoading(null);
      }, 2200);
    } else if (hashToken) {
      loadSignedIn(hashToken);
    } else if (q.get("u") && LOGIN_RE.test(q.get("u")!)) {
      router.replace(`/u/${q.get("u")}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const exitDemo = () => {
    run.current++;
    setLoading(null);
    setProgress(null);
    setStats(null);
    setIsDemo(false);
    router.replace("/", undefined, { shallow: true });
  };

  const signOut = () => {
    forgetToken();
    run.current++;
    setSignedIn(false);
    setLoading(null);
    setProgress(null);
    setStats(null);
    setNeedsRepos(null);
    setIsDemo(false);
    router.replace("/", undefined, { shallow: true });
  };

  return (
    <>
      <Head>
        <title>{`GitHub Wrapped ${year}: Your Year in Code | Commit Wrapped`}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content={DESCRIPTION} />
        <link rel="canonical" href={`${SITE_URL}/`} />
        <meta name="theme-color" content="#1c1712" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content={SITE_NAME} />
        <meta property="og:url" content={`${SITE_URL}/`} />
        <meta property="og:title" content={`GitHub Wrapped ${year} · Commit Wrapped`} />
        <meta property="og:description" content={DESCRIPTION} />
        <meta property="og:image" content={`${SITE_URL}/og.png`} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={`GitHub Wrapped ${year}: your year in code, private repos included.`} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={`GitHub Wrapped ${year} · Commit Wrapped`} />
        <meta name="twitter:description" content={DESCRIPTION} />
        <meta name="twitter:image" content={`${SITE_URL}/og.png`} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "WebSite",
                  name: SITE_NAME,
                  alternateName: ["commit-wrapped.com", "GitHub Wrapped"],
                  url: `${SITE_URL}/`,
                },
                {
                  "@type": "WebApplication",
                  name: SITE_NAME,
                  alternateName: ["GitHub Wrapped", `GitHub Wrapped ${year}`, "GitHub year in review", "Year in code"],
                  url: `${SITE_URL}/`,
                  description: DESCRIPTION,
                  applicationCategory: "DeveloperApplication",
                  operatingSystem: "Any",
                  isAccessibleForFree: true,
                  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
                  image: `${SITE_URL}/og.png`,
                },
              ],
            }),
          }}
        />
      </Head>
      {!stats && !loading && !needsRepos && (
        <Landing
          year={year}
          error={error}
          onLookup={loadPublic}
          count={count}
          onSignOut={signedIn ? signOut : undefined}
          onReopen={signedIn ? () => { const token = readToken(); if (token) loadSignedIn(token, true); } : undefined}
        />
      )}
      {(stats || loading || needsRepos) && (
      <main className="wrapped">
        {stats ? (
          <Story stats={stats} onExit={exitDemo} />
        ) : loading && !needsRepos ? (
          <Loading login={loading} year={year} progress={progress?.pct} status={progress?.what} onExit={exitDemo} />
        ) : needsRepos ? (
          <div className="stage">
            <div className="card landing">
              <header className="top mono">
                <span className="logo" />
                Commit Wrapped
                <span className="year">{year}</span>
              </header>
              <h1 className="big2">Pick the repos you want in your Wrapped.</h1>
              <p className="lead dim">
                GitHub will ask which repos this app can read. Choose all of them or just a few. It can only read, never change anything.
              </p>
              <a className="btn big-btn center" href={`https://github.com/apps/${APP_SLUG}/installations/new`}>
                Choose repos on GitHub
              </a>
              <button className="btn ghost big-btn" onClick={() => loadSignedIn(needsRepos, true)}>
                Skip, public activity only
              </button>
              <button className="mono demo" onClick={signOut}>
                Sign out
              </button>
            </div>
          </div>
        ) : null}
      </main>
      )}

    </>
  );
}

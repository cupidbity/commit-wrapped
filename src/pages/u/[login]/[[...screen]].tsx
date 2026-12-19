import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useCallback, useEffect } from "react";
import type { GetServerSideProps } from "next";
import Story from "@/components/Story";
import { slides } from "@/components/Slides";
import type { Stats } from "@/lib/wrapped";
import { describe, getPublicStats } from "@/lib/publicStats";
import { pageFlags } from "@/lib/counter";
import { LOGIN_RE, SITE_HOST, SITE_NAME, SITE_URL } from "@/lib/site";
import { countWrapped, usePresence } from "@/lib/useCounter";

const PUBLIC_SCREENS = slides(() => {})
  .filter((x) => !x.deep)
  .map((x) => ({ id: x.id, label: x.label }));

type Props =
  | { state: "ok"; stats: Stats; screen: string | null; indexable: boolean }
  | { state: "missing" | "hidden" | "error"; login: string };

export const getServerSideProps: GetServerSideProps<Props> = async ({ params, res }) => {
  const login = String(params?.login || "");
  const screen = (params?.screen as string[] | undefined)?.[0] || null;
  if (!LOGIN_RE.test(login) || ((params?.screen as string[] | undefined)?.length || 0) > 1) return { notFound: true };
  if (screen && !PUBLIC_SCREENS.some((x) => x.id === screen)) return { redirect: { destination: `/u/${login}`, permanent: false } };

  const flags = await pageFlags(login);
  if (flags.hidden) {
    res.statusCode = 404;
    return { props: { state: "hidden", login } };
  }
  try {
    const stats = await getPublicStats(login);
    if (!stats) {
      res.statusCode = 404;
      res.setHeader("Cache-Control", "public, s-maxage=600");
      return { props: { state: "missing", login } };
    }
    if (stats.login !== login) return { redirect: { destination: `/u/${stats.login}${screen ? `/${screen}` : ""}`, permanent: true } };
    res.setHeader("Cache-Control", "public, s-maxage=900, stale-while-revalidate=86400");
    return { props: { state: "ok", stats, screen, indexable: flags.shared } };
  } catch {
    res.statusCode = 503;
    return { props: { state: "error", login } };
  }
};

export default function PersonPage(props: Props) {
  const router = useRouter();
  usePresence();
  const ok = props.state === "ok";
  const stats = ok ? props.stats : null;
  useEffect(() => {
    if (stats) countWrapped(stats.login);
  }, [stats]);

  const onScreen = useCallback(
    (id: string) => {
      if (!stats) return;
      const path = `/u/${stats.login}${id === "intro" ? "" : `/${id}`}`;
      if (location.pathname !== path) router.replace(path, undefined, { shallow: true, scroll: false });
    },
    [router, stats]
  );

  if (!ok) {
    const msg =
      props.state === "hidden"
        ? `@${props.login} has chosen to keep their page private.`
        : props.state === "missing"
          ? `There's no GitHub account called @${props.login}.`
          : "GitHub didn't answer just now. Try again in a minute.";
    return (
      <>
        <Head>
          <title>{`Not found | ${SITE_NAME}`}</title>
          <meta name="robots" content="noindex" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
        </Head>
        <main className="lp lp-nf">
          <div className="lp-wrap">
            <h1 className="lp-h2">{msg}</h1>
            <Link className="btn big-btn" href="/">
              Make your own GitHub Wrapped
            </Link>
          </div>
        </main>
      </>
    );
  }

  const s = props.stats;
  const who = s.name || s.login;
  const desc = describe(s);
  const url = `${SITE_URL}/u/${s.login}`;
  const screenLabel = props.screen ? PUBLIC_SCREENS.find((x) => x.id === props.screen)?.label : null;
  const title = `${who}'s GitHub Wrapped ${s.year}${screenLabel ? `: ${screenLabel}` : ""} | ${SITE_NAME}`;
  const og = `${SITE_URL}/api/og?u=${encodeURIComponent(s.login)}${props.screen ? `&s=${props.screen}` : ""}`;

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content={desc} />
        <link rel="canonical" href={url} />
        <meta name="robots" content={props.indexable ? "index, follow" : "noindex, follow"} />
        <meta name="theme-color" content="#1c1712" />
        <meta property="og:type" content="profile" />
        <meta property="og:site_name" content={SITE_NAME} />
        <meta property="og:url" content={url} />
        <meta property="og:title" content={title.replace(` | ${SITE_NAME}`, "")} />
        <meta property="og:description" content={desc} />
        <meta property="og:image" content={og} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title.replace(` | ${SITE_NAME}`, "")} />
        <meta name="twitter:description" content={desc} />
        <meta name="twitter:image" content={og} />
      </Head>
      <h1 className="sr-only">{`${who}'s GitHub Wrapped ${s.year}`}</h1>
      <p className="sr-only">{desc}</p>
      <main className="wrapped u-page">
        <Story stats={s} start={props.screen || undefined} onScreen={onScreen} onExit={() => router.push("/")} />
      </main>
      <nav className="u-bar" aria-label={SITE_NAME}>
        <Link href="/" className="u-home">
          ← {SITE_HOST}
        </Link>
      </nav>
    </>
  );
}

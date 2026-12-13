import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import { motion } from "framer-motion";
import { LOGIN_RE, SITE_NAME } from "@/lib/site";

export default function NotFound() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [bad, setBad] = useState(false);
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const login = name.trim().replace(/^@/, "");
    if (!LOGIN_RE.test(login)) return setBad(true);
    router.push(`/u/${login}`);
  };
  return (
    <>
      <Head>
        <title>{`Page not found | ${SITE_NAME}`}</title>
        <meta name="robots" content="noindex" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <main className="lp lp-nf lp-404">
        <div className="lp-blob b1" aria-hidden />
        <div className="lp-blob b2" aria-hidden />
        <div className="lp-wrap">
          <motion.p className="lp-404-code" initial={{ opacity: 0, y: 40, rotate: -6 }} animate={{ opacity: 1, y: 0, rotate: -3 }} transition={{ type: "spring", stiffness: 90, damping: 12 }}>
            404
          </motion.p>
          <motion.h1 className="lp-h2" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            This page never got committed.
          </motion.h1>
          <motion.p className="lp-404-sub mono" initial={{ opacity: 0 }} animate={{ opacity: 0.75 }} transition={{ delay: 0.3 }}>
            fatal: not a page we know about
          </motion.p>
          <motion.div className="lp-404-actions" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
            <form className="field lp-field" onSubmit={go}>
              <span className="mono">@</span>
              <input
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setBad(false);
                }}
                placeholder="look up a username"
                aria-label="GitHub username"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
              />
              <button className="btn small-btn" type="submit">
                Unwrap
              </button>
            </form>
            {bad && (
              <p className="err" role="alert">
                That doesn&apos;t look like a GitHub username.
              </p>
            )}
            <Link className="lp-link" href="/">
              Back to the homepage →
            </Link>
          </motion.div>
        </div>
      </main>
    </>
  );
}

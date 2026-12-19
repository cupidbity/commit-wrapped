import Head from "next/head";
import { useEffect, useState } from "react";
import Story from "@/components/Story";
import { SITE_HOST } from "@/lib/site";
import { Stats } from "@/lib/wrapped";
import { VARIANTS, Variant, stressStats } from "@/lib/stress";

type Check = { cut: number; wide: number; bar: number };

function measure(): Check {
  const card = document.querySelector(".card");
  const body = document.querySelector(".card .body");
  const sl = document.querySelector(".card .sl");
  if (!card || !body || !sl) return { cut: -1, wide: 0, bar: 0 };
  const box = body.getBoundingClientRect();
  const edge = card.getBoundingClientRect();
  let cut = 0, wide = 0;
  for (const el of Array.from(sl.querySelectorAll("*"))) {
    if (el.closest(".shape, .burst, .ticker, .run, [aria-hidden='true']")) continue;
    if (getComputedStyle(el).position === "absolute" && !el.classList.contains("foot")) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    if (!(el.textContent || "").trim()) continue;
    cut = Math.max(cut, r.bottom - box.bottom);
    wide = Math.max(wide, r.right - edge.right, edge.left - r.left);
  }
  const bar = document.querySelector(".u-bar")?.getBoundingClientRect();
  return { cut: Math.round(cut), wide: Math.round(wide), bar: bar ? Math.round(edge.bottom - bar.top) : 0 };
}

export default function Frame() {
  const [setup, setSetup] = useState<{ stats: Stats; screen: string; person: boolean; id: string } | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const v = (q.get("v") || "demo") as Variant;
    setSetup({ stats: stressStats(v in VARIANTS ? v : "demo"), screen: q.get("s") || "intro", person: q.get("layout") !== "home", id: q.get("id") || "" });
  }, []);
  useEffect(() => {
    if (!setup) return;
    let sent = false;
    const report = () => {
      if (sent) return;
      sent = true;
      parent.postMessage({ type: "screen-check", id: setup.id, ...measure() }, location.origin);
    };
    const timer = setTimeout(() => document.fonts.ready.then(report), 2800);
    return () => clearTimeout(timer);
  }, [setup]);
  if (!setup) return null;
  return (
    <>
      <Head>
        <title>Screen check</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <main className={`wrapped${setup.person ? " u-page" : ""}`}>
        <Story stats={setup.stats} start={setup.screen} still onExit={() => {}} />
      </main>
      {setup.person && (
        <nav className="u-bar">
          <a className="u-home">← {SITE_HOST}</a>
        </nav>
      )}
    </>
  );
}

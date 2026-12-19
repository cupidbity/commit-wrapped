import Head from "next/head";
import { useEffect, useMemo, useRef, useState } from "react";
import { slides } from "@/components/Slides";
import { VARIANTS, Variant, stressStats } from "@/lib/stress";

const SIZES = {
  se: { label: "iPhone SE · 375×667", w: 375, h: 667 },
  iphone: { label: "iPhone 15 · 393×852", w: 393, h: 852 },
  android: { label: "Android · 412×915", w: 412, h: 915 },
  small: { label: "Small phone · 360×640", w: 360, h: 640 },
  tablet: { label: "iPad · 820×1180", w: 820, h: 1180 },
  short: { label: "Short laptop window · 1280×600", w: 1280, h: 600 },
  laptop: { label: "Laptop · 1440×900", w: 1440, h: 900 },
  mac: { label: "MacBook Air · 1512×800", w: 1512, h: 800 },
  desktop: { label: "Desktop · 1920×1080", w: 1920, h: 1080 },
} as const;
type Size = keyof typeof SIZES;
type Layout = "person" | "home";
type Check = { cut: number; wide: number; bar: number };

const THUMB = 240;
const bad = (c?: Check) => !!c && (c.cut > 1 || c.wide > 1 || c.bar > 1 || c.cut < 0);

function screensFor(v: Variant) {
  const stats = stressStats(v);
  return slides(() => {})
    .filter((x) => (!x.deep || stats.deep) && (!x.when || x.when(stats)))
    .map((x) => ({ id: x.id, label: x.label }));
}

export default function Screens() {
  const [variant, setVariant] = useState<Variant>("long");
  const [size, setSize] = useState<Size>("se");
  const [layout, setLayout] = useState<Layout>("person");
  const [results, setResults] = useState<Record<string, Check>>({});
  const [all, setAll] = useState<{ running: boolean; step: number; problems: string[] }>({ running: false, step: 0, problems: [] });
  const list = useMemo(() => screensFor(variant), [variant]);
  const run = `${variant}-${size}-${layout}`;
  const combos = useMemo(() => {
    const out: [Variant, Size, Layout][] = [];
    for (const v of Object.keys(VARIANTS) as Variant[]) for (const z of Object.keys(SIZES) as Size[]) for (const l of ["person", "home"] as Layout[]) out.push([v, z, l]);
    return out;
  }, []);

  useEffect(() => {
    const got = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.data?.type !== "screen-check") return;
      const { id, cut, wide, bar } = e.data;
      setResults((r) => ({ ...r, [id]: { cut, wide, bar } }));
    };
    addEventListener("message", got);
    return () => removeEventListener("message", got);
  }, []);

  const doneHere = list.every((x) => results[`${run}/${x.id}`]);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => {
    if (!all.running) return;
    const next = () => {
      const found = list.filter((x) => bad(results[`${run}/${x.id}`]) || !results[`${run}/${x.id}`]).map((x) => {
        const c = results[`${run}/${x.id}`];
        return `${VARIANTS[variant]} · ${SIZES[size].label} · ${layout === "person" ? "person page" : "homepage"} · ${x.label}: ${c ? describe(c) : "didn't load"}`;
      });
      const step = all.step + 1;
      if (step >= combos.length) {
        setAll({ running: false, step, problems: [...all.problems, ...found] });
        return;
      }
      const [v, z, l] = combos[step];
      setAll({ running: true, step, problems: [...all.problems, ...found] });
      setVariant(v);
      setSize(z);
      setLayout(l);
    };
    clearTimeout(timer.current);
    timer.current = setTimeout(next, doneHere ? 300 : 12000);
    return () => clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all.running, all.step, doneHere]);

  const startAll = () => {
    const [v, z, l] = combos[0];
    setResults({});
    setVariant(v);
    setSize(z);
    setLayout(l);
    setAll({ running: true, step: 0, problems: [] });
  };

  const { w, h } = SIZES[size];
  const scale = THUMB / w;
  const problemsHere = list.filter((x) => bad(results[`${run}/${x.id}`])).length;
  return (
    <>
      <Head>
        <title>Screen tester · Commit Wrapped</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <div className="tester">
        <header className="tester-bar">
          <h1>Screen tester</h1>
          <label>
            Data
            <select value={variant} onChange={(e) => setVariant(e.target.value as Variant)} disabled={all.running}>
              {Object.entries(VARIANTS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
            </select>
          </label>
          <label>
            Size
            <select value={size} onChange={(e) => setSize(e.target.value as Size)} disabled={all.running}>
              {Object.entries(SIZES).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
            </select>
          </label>
          <label>
            Page
            <select value={layout} onChange={(e) => setLayout(e.target.value as Layout)} disabled={all.running}>
              <option value="person">Person page (/u/name)</option>
              <option value="home">Homepage story</option>
            </select>
          </label>
          <button onClick={startAll} disabled={all.running}>
            {all.running ? `Checking ${all.step + 1} of ${combos.length}…` : "Check everything"}
          </button>
          <span className={problemsHere ? "tester-bad" : "tester-ok"}>
            {list.filter((x) => results[`${run}/${x.id}`]).length}/{list.length} checked · {problemsHere ? `${problemsHere} cut off` : "nothing cut off"}
          </span>
        </header>

        {!all.running && all.step > 0 && (
          <section className={`tester-report ${all.problems.length ? "tester-bad" : "tester-ok"}`}>
            <h2>{all.problems.length ? `${all.problems.length} problems across ${combos.length} combinations` : `All ${combos.length} combinations fit. Nothing is cut off.`}</h2>
            {all.problems.length > 0 && <ul>{all.problems.map((p) => <li key={p}>{p}</li>)}</ul>}
          </section>
        )}

        <div className="tester-grid">
          {list.map((x) => {
            const id = `${run}/${x.id}`;
            const c = results[id];
            return (
              <figure key={id} className={`tester-cell${bad(c) ? " is-bad" : c ? " is-ok" : ""}`}>
                <div className="tester-frame" style={{ width: w * scale, height: h * scale }}>
                  <iframe
                    title={x.label}
                    src={`/screens/frame?v=${variant}&s=${x.id}&layout=${layout}&id=${encodeURIComponent(id)}`}
                    width={w}
                    height={h}
                    style={{ transform: `scale(${scale})` }}
                  />
                </div>
                <figcaption>
                  <strong>{x.label}</strong>
                  <span>{c ? describe(c) : "checking…"}</span>
                  <a href={`/screens/frame?v=${variant}&s=${x.id}&layout=${layout}`} target="_blank" rel="noreferrer">open</a>
                </figcaption>
              </figure>
            );
          })}
        </div>
      </div>
    </>
  );
}

function describe(c: Check) {
  if (c.cut < 0) return "didn't render";
  const out: string[] = [];
  if (c.cut > 1) out.push(`cut off by ${c.cut}px`);
  if (c.wide > 1) out.push(`${c.wide}px past the side`);
  if (c.bar > 1) out.push(`bottom bar overlaps by ${c.bar}px`);
  return out.length ? out.join(", ") : "fits";
}

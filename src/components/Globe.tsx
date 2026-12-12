import { lazy, Suspense, useCallback, useMemo, useState } from "react";
import { motion } from "framer-motion";
import type { GlobeMarker } from "./GlobeCanvas";

const GlobeCanvas = lazy(() => import("./GlobeCanvas"));
import { CENTERS, countryName, flag } from "@/lib/countries";

export default function Globe({ countries, year }: { countries: Record<string, number>; year: number }) {
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);

  const list = useMemo(
    () =>
      Object.entries(countries)
        .filter(([c, n]) => CENTERS[c] && n > 0)
        .sort((a, b) => b[1] - a[1]),
    [countries]
  );
  const max = list[0]?.[1] || 1;
  const markers = useMemo<GlobeMarker[]>(
    () =>
      list.map(([c, n]) => ({
        code: c,
        lat: CENTERS[c][0],
        lng: CENTERS[c][1],
        size: 0.022 + 0.04 * Math.sqrt(n / max),
        label: `${flag(c)} ${countryName(c)} · ${n.toLocaleString()}`,
      })),
    [list, max]
  );

  const people = list.reduce((a, [, n]) => a + n, 0);

  return (
    <section className="lp-sec lp-globe-sec">
      <div className="lp-wrap lp-globe-wrap">
        <div className="lp-globe-text">
          <span className="lp-kicker">from everywhere</span>
          <h2 className="lp-h2">
            Unwrapped in {list.length} {list.length === 1 ? "country" : "countries"}.
          </h2>
          <p className="lp-lead">Every dot is a country where someone watched their {year}. Bigger dot, more people. Grab the globe and spin it any way you like. Tap a dot to see the country.</p>
          <ol className="lp-countries">
            {list.slice(0, 6).map(([c, n], i) => (
              <motion.li key={c} initial={{ opacity: 0, x: -16 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }}>
                <span className="lp-flag" aria-hidden>
                  {flag(c)}
                </span>
                <span className="lp-cname">{countryName(c)}</span>
                <span className="lp-bar">
                  <motion.i initial={{ width: 0 }} whileInView={{ width: `${(n / max) * 100}%` }} viewport={{ once: true }} transition={{ type: "spring", stiffness: 60, damping: 16, delay: 0.2 + i * 0.06 }} />
                </span>
                <b>{n.toLocaleString()}</b>
              </motion.li>
            ))}
          </ol>
          {list.length > 6 && <p className="lp-more">+ {list.length - 6} more, {people.toLocaleString()} people in all</p>}
          <p className="lp-fine">Only a country count is kept, worked out by our host from the connection. No IP addresses, cities or usernames.</p>
        </div>
        <motion.div className="lp-globe" initial={{ opacity: 0, scale: 0.85 }} animate={ready ? { opacity: 1, scale: 1 } : undefined} transition={{ type: "spring", stiffness: 55, damping: 14 }}>
          <Suspense fallback={null}>
            <GlobeCanvas markers={markers} onReady={onReady} />
          </Suspense>
        </motion.div>
      </div>
    </section>
  );
}

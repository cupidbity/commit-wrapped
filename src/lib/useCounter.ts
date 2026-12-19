import { useEffect, useState } from "react";

export type Count = { total: number | null; live: number | null; countries?: Record<string, number> | null };

const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => (b % 36).toString(36)).join("");

let tabId = "";
const tab = () => (tabId ||= rid());

function browserId() {
  try {
    let id = localStorage.getItem("gw_browser");
    if (!id) localStorage.setItem("gw_browser", (id = rid()));
    return id;
  } catch {
    return rid();
  }
}

const post = (body: object) =>
  fetch("/api/count", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tab: tab(), ...body }), keepalive: true }).catch(() => {});

export const countWrapped = (login: string) => post({ wrapped: true, browser: browserId(), login });

export function usePresence() {
  useEffect(() => {
    const ping = () => document.visibilityState === "visible" && post({});
    ping();
    const t = setInterval(ping, 30_000);
    document.addEventListener("visibilitychange", ping);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", ping);
    };
  }, []);
}

export function useCount(enabled = true): Count {
  const [c, setC] = useState<Count>({ total: null, live: null, countries: null });
  useEffect(() => {
    if (!enabled) return;
    let on = true;
    const get = () =>
      fetch("/api/count")
        .then((r) => r.json())
        .then((d) => on && setC({ total: d.total ?? null, live: d.live ?? null, countries: d.countries ?? null }))
        .catch(() => {});
    get();
    const t = setInterval(get, 20_000);
    return () => {
      on = false;
      clearInterval(t);
    };
  }, [enabled]);
  return c;
}

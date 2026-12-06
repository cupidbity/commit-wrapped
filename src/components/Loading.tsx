import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

const QUIPS = [
  "Counting every green square…",
  "Next up: finding your power hour.",
  "Looking for the day you pushed 30 times.",
  "Checking how long your streak survived.",
  "Ranking your languages by vibes and bytes.",
];

const COLS = 22;
const ROWS = 7;
const SHADES = ["#2a241e", "#1f4d30", "#2e7d47", "#4fb36b", "#7ee29a"];

function targetShade(col: number, row: number) {
  const noise = Math.abs(Math.sin(col * 12.9898 + row * 78.233) * 43758.5453) % 1;
  const midweek = row >= 1 && row <= 4 ? 0.18 : -0.12;
  const quiet = col === 5 || col === 13 ? -0.45 : 0;
  const streak = col >= 15 && col <= 18 ? 0.35 : 0;
  const level = noise + midweek + quiet + streak;
  return level < 0.32 ? 0 : level < 0.52 ? 1 : level < 0.7 ? 2 : level < 0.86 ? 3 : 4;
}

const CELLS = Array.from({ length: COLS * ROWS }, (_, index) => {
  const col = Math.floor(index / ROWS);
  const row = index % ROWS;
  const jitter = (Math.abs(Math.sin(index * 3.7)) * 10) % 1;
  return { col, row, shade: targetShade(col, row), settleAt: (col / COLS) * 0.88 + jitter * 0.07, delay: Math.round(jitter * 400) };
});
const BEST = CELLS.findIndex((cell) => cell.col === 17 && cell.row === 3);

function FlapGraph({ progress }: { progress: number }) {
  const still = useReducedMotion();
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (still) return;
    const timer = setInterval(() => setTick((value) => value + 1), 130);
    return () => clearInterval(timer);
  }, [still]);
  return (
    <div className="flap-graph" aria-hidden style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}>
      {CELLS.map((cell, index) => {
        const settled = still || progress >= cell.settleAt;
        const flipping = SHADES[(index * 7 + tick * (1 + (index % 3))) % SHADES.length];
        const color = settled ? (index === BEST ? "#ff6fb5" : SHADES[cell.shade]) : flipping;
        return (
          <span
            key={settled ? `set-${index}` : `flip-${index}-${tick}`}
            className={settled ? "flap set" : "flap"}
            style={{ background: color, animationDelay: settled ? "0ms" : `${cell.delay % 130}ms` }}
          />
        );
      })}
    </div>
  );
}

export default function Loading({ login, year, progress, status, onExit }: { login: string; year: number; progress?: number; status?: string; onExit?: () => void }) {
  const [pct, setPct] = useState(4);
  const [q, setQ] = useState(0);
  useEffect(() => {
    const a = setInterval(() => setPct((p) => Math.min(96, p + Math.max(1, Math.round((96 - p) / 9)))), 180);
    const b = setInterval(() => setQ((n) => (n + 1) % QUIPS.length), 1800);
    return () => [a, b].forEach(clearInterval);
  }, []);
  const shown = progress ?? pct;
  return (
    <div className="stage">
      <div className="card loading" style={{ background: "var(--ink)", color: "var(--paper)" }}>
        {onExit && (
          <button className="exit load-exit" aria-label="Stop and go back to the homepage" title="Back to the homepage" onClick={onExit}>
            ×
          </button>
        )}
        <div className="flap-wrap">
          <FlapGraph progress={shown / 100} />
        </div>
        <div className="load-text">
          <p className="mono status">
            <span className="dot" /> git log {year} · {shown}%<span className="dim right">@{login}</span>
          </p>
          <motion.h1 className="big2" initial={{ opacity: 0, y: 40, filter: "blur(10px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ type: "spring", stiffness: 120, damping: 16, delay: 0.2 }}>
            Flipping through your year…
          </motion.h1>
          <div className="lead dim quip-swap" role="status">
            <AnimatePresence mode="wait">
              <motion.p key={q + (q % 2 && status ? status : "")} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.3 }}>
                {q % 2 && status ? status : QUIPS[q]}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>
        <footer className="top mono bottom">
          <span className="logo" />
          Commit Wrapped
        </footer>
      </div>
    </div>
  );
}

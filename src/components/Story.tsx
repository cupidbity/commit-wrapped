import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion, useInView } from "framer-motion";
import { Stats } from "@/lib/wrapped";
import { Slide, slides } from "./Slides";

const SLIDE_MS = 7000;

export default function Story({ stats, start, onScreen, onExit, still }: { stats: Stats; start?: string; onScreen?: (id: string) => void; onExit?: () => void; still?: boolean }) {
  const [mode, setMode] = useState<"story" | "scroll">("story");
  const [run, setRun] = useState(0);
  const replay = useCallback(() => {
    setMode("story");
    setRun((r) => r + 1);
  }, []);
  const list = useMemo(
    () => slides(replay).filter((x) => (!x.deep || stats.deep) && (!x.when || x.when(stats))),
    [replay, stats]
  );
  return (
    <MotionConfig reducedMotion="user">
      {mode === "story" ? (
        <StoryMode key={run} list={list} stats={stats} start={run === 0 ? start : undefined} onScreen={onScreen} onExit={onExit} onScroll={() => setMode("scroll")} still={still} />
      ) : (
        <ScrollMode list={list} stats={stats} onScreen={onScreen} onExit={onExit} />
      )}
    </MotionConfig>
  );
}

function StoryMode({ list, stats, start, onScreen, onExit, onScroll, still }: { list: Slide[]; stats: Stats; start?: string; onScreen?: (id: string) => void; onExit?: () => void; onScroll: () => void; still?: boolean }) {
  const [i, setI] = useState(() => Math.max(0, list.findIndex((x) => x.id === start)));
  const [paused, setPaused] = useState(false);
  const [run, setRun] = useState(0);
  const last = list.length - 1;
  const hold = useRef<{ t: number; x: number; y: number } | null>(null);
  const iRef = useRef(i);
  iRef.current = i;

  const go = useCallback(
    (n: number) => {
      setI((cur) => Math.max(0, Math.min(last, cur + n)));
      setRun((r) => r + 1);
    },
    [last]
  );
  const jump = (k: number) => {
    setI(k);
    setRun((r) => r + 1);
  };
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "ArrowDown" && iRef.current === 0) onScroll();
      else if (e.key === " ") {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    const wheel = (e: WheelEvent) => {
      if (iRef.current === 0 && e.deltaY > 12 && Math.abs(e.deltaY) > Math.abs(e.deltaX)) onScroll();
    };
    addEventListener("keydown", key);
    addEventListener("wheel", wheel, { passive: true });
    return () => {
      removeEventListener("keydown", key);
      removeEventListener("wheel", wheel);
    };
  }, [go, onScroll]);

  const s = list[i];
  useEffect(() => {
    onScreen?.(s.id);
  }, [s.id, onScreen]);
  return (
    <div className="stage">
      <button className="arrow left" aria-label="Previous" onClick={() => go(-1)} disabled={i === 0}>
        ←
      </button>
      <motion.div
        className={`card${paused ? " paused" : ""}`}
        initial={false}
        animate={{ backgroundColor: s.bg, color: s.fg }}
        transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
        style={{ ["--accent" as string]: s.accent } as React.CSSProperties}
        onPointerDown={(e) => {
          hold.current = { t: performance.now(), x: e.clientX, y: e.clientY };
          setPaused(true);
        }}
        onPointerMove={(e) => {
          const h = hold.current;
          if (h && i === 0 && h.y - e.clientY > 40 && Math.abs(h.y - e.clientY) > Math.abs(h.x - e.clientX)) {
            hold.current = null;
            onScroll();
          }
        }}
        onPointerUp={(e) => {
          const h = hold.current;
          hold.current = null;
          setPaused(false);
          if (!h || performance.now() - h.t > 300) return;
          const r = e.currentTarget.getBoundingClientRect();
          go(e.clientX - r.left < r.width * 0.3 ? -1 : 1);
        }}
        onPointerLeave={() => {
          hold.current = null;
          setPaused(false);
        }}
      >
        <div className="progress" role="tablist" aria-label="Screens">
          {list.map((x, k) => (
            <button
              key={x.id}
              type="button"
              role="tab"
              aria-selected={k === i}
              aria-label={`${x.label || x.id} (${k + 1} of ${list.length})`}
              title={x.label || undefined}
              onPointerDown={stop}
              onPointerUp={stop}
              onClick={(e) => {
                e.stopPropagation();
                jump(k);
              }}
            >
              <i
                key={k === i ? `on${run}` : "off"}
                className={k < i ? "done" : k === i ? "now" : ""}
                style={{ animationDuration: `${SLIDE_MS}ms` }}
                onAnimationEnd={() => !still && k === i && i < last && go(1)}
              />
            </button>
          ))}
        </div>
        <header className="top mono">
          <span className="logo" />
          Commit Wrapped
          <span className="year">{stats.year}</span>
          <ExitButton onExit={onExit} />
        </header>
        <div className="body" aria-live="polite">
          <AnimatePresence mode="wait" initial={true}>
            <motion.div key={`${s.id}${run}`} className="slide-wrap" initial="hidden" animate="show" exit="exit">
              <Fit>{s.render(stats)}</Fit>
            </motion.div>
          </AnimatePresence>
        </div>
        {i === 0 && (
          <motion.p className="mono scroll-hint" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 0.7, y: 0 }} transition={{ delay: 2 }}>
            Tap · or scroll ↓
          </motion.p>
        )}
        <p className="sr-only">
          Slide {i + 1} of {list.length}: {s.label}. Use the arrow keys to move, space to pause.
        </p>
      </motion.div>
      <button className="arrow right" aria-label="Next" onClick={() => go(1)} disabled={i === last}>
        →
      </button>
    </div>
  );
}

function ScrollMode({ list, stats, onScreen, onExit }: { list: Slide[]; stats: Stats; onScreen?: (id: string) => void; onExit?: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const press = useRef<{ t: number; y: number } | null>(null);
  const goTo = (n: number) => {
    const el = box.current;
    if (!el) return;
    const at = Math.round(el.scrollTop / el.clientHeight);
    const next = Math.max(0, Math.min(list.length - 1, at + n));
    el.children[next]?.scrollIntoView({ behavior: "smooth" });
  };
  useEffect(() => {
    const t = setTimeout(() => box.current?.children[1]?.scrollIntoView({ behavior: "smooth" }), 80);
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === " ") {
        e.preventDefault();
        goTo(1);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        goTo(-1);
      }
    };
    addEventListener("keydown", key);
    return () => {
      clearTimeout(t);
      removeEventListener("keydown", key);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div
      className="scroller"
      ref={box}
      onPointerDown={(e) => (press.current = { t: performance.now(), y: e.clientY })}
      onPointerUp={(e) => {
        const p = press.current;
        press.current = null;
        if (!p || performance.now() - p.t > 300 || Math.abs(e.clientY - p.y) > 10) return;
        if ((e.target as HTMLElement).closest("button, a, input, .lang, .tile")) return;
        goTo(e.clientX < innerWidth * 0.3 ? -1 : 1);
      }}
    >
      {list.map((s) => (
        <Section key={s.id} slide={s} stats={stats} onScreen={onScreen} onExit={onExit} />
      ))}
    </div>
  );
}

function Section({ slide: s, stats, onScreen, onExit }: { slide: Slide; stats: Stats; onScreen?: (id: string) => void; onExit?: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { amount: 0.55 });
  useEffect(() => {
    if (inView) onScreen?.(s.id);
  }, [inView, s.id, onScreen]);
  return (
    <motion.section
      ref={ref}
      className="snap"
      initial={false}
      animate={{ backgroundColor: s.bg, color: s.fg }}
      style={{ ["--accent" as string]: s.accent } as React.CSSProperties}
      aria-label={s.label}
    >
      <div className="card card-flat">
        <header className="top mono">
          <span className="logo" />
          Commit Wrapped
          <span className="year">{stats.year}</span>
          <ExitButton onExit={onExit} />
        </header>
        <div className="body">
          <AnimatePresence>
            {inView && (
              <motion.div key={s.id} className="slide-wrap" initial="hidden" animate="show" exit="exit">
                <Fit>{s.render(stats)}</Fit>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.section>
  );
}

function ExitButton({ onExit }: { onExit?: () => void }) {
  if (!onExit) return null;
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();
  return (
    <button
      className="exit"
      aria-label="Exit and go back to the homepage"
      title="Exit"
      onPointerDown={stop}
      onPointerUp={stop}
      onClick={(e) => {
        e.stopPropagation();
        onExit();
      }}
    >
      ×
    </button>
  );
}

function Fit({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const contentHeight = (sl: HTMLElement) => {
      let need = 0;
      const top = sl.getBoundingClientRect().top;
      for (const child of Array.from(sl.children)) {
        if (getComputedStyle(child).position === "absolute") continue;
        const end = child instanceof HTMLElement ? child.offsetTop + child.offsetHeight : child.getBoundingClientRect().bottom - top;
        if (Number.isFinite(end)) need = Math.max(need, end);
      }
      return need + (parseFloat(getComputedStyle(sl).paddingBottom) || 0);
    };
    const widthFit = (sl: HTMLElement) => {
      let wide = 1;
      for (const child of Array.from(sl.children)) {
        if (!(child instanceof HTMLElement) || getComputedStyle(child).position === "absolute") continue;
        if (child.scrollWidth > child.clientWidth + 1) wide = Math.min(wide, child.clientWidth / child.scrollWidth);
      }
      return wide;
    };
    const measure = () => {
      const sl = el.querySelector<HTMLElement>(".sl");
      if (!sl || sl.classList.contains("summary")) return;
      el.style.zoom = "1";
      el.style.height = "100%";
      const room = el.parentElement?.clientHeight || sl.clientHeight;
      let zoom = 1;
      for (let tries = 0; tries < 5; tries++) {
        const have = sl.clientHeight - 6;
        const step = Math.min(have / contentHeight(sl), widthFit(sl));
        if (step >= 1) break;
        zoom = Math.max(0.55, zoom * step * 0.99);
        el.style.zoom = String(zoom);
        el.style.height = `${room / zoom}px`;
        if (zoom <= 0.55) break;
      }
    };
    measure();
    const later = [setTimeout(measure, 700), setTimeout(measure, 1800), setTimeout(measure, 3500)];
    let live = true;
    document.fonts?.ready.then(() => live && measure());
    const watch = new ResizeObserver(() => requestAnimationFrame(measure));
    if (el.parentElement) watch.observe(el.parentElement);
    const sl = el.querySelector(".sl");
    if (sl) Array.from(sl.children).forEach((child) => watch.observe(child));
    return () => {
      live = false;
      later.forEach(clearTimeout);
      watch.disconnect();
    };
  }, []);
  return (
    <div className="fit" ref={box}>
      {children}
    </div>
  );
}

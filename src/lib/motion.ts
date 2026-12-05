import type { Transition, Variants } from "framer-motion";

export const spring: Transition = { type: "spring", stiffness: 150, damping: 18, mass: 0.9 };
export const bouncy: Transition = { type: "spring", stiffness: 260, damping: 13 };
export const soft: Transition = { type: "spring", stiffness: 70, damping: 14 };

export const slide: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.05 } },
  exit: { transition: { staggerChildren: 0.03, staggerDirection: -1 } },
};

export const up: Variants = {
  hidden: { opacity: 0, y: 48, filter: "blur(10px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { ...spring, filter: { duration: 0.45 }, opacity: { duration: 0.4 } } },
  exit: { opacity: 0, y: -28, filter: "blur(8px)", transition: { duration: 0.22, ease: "easeIn" } },
};

export const slam: Variants = {
  hidden: { opacity: 0, scale: 0.2, rotate: -14, y: 40 },
  show: { opacity: 1, scale: 1, rotate: 0, y: 0, transition: bouncy },
  exit: { opacity: 0, scale: 1.4, filter: "blur(10px)", transition: { duration: 0.22 } },
};

export const letters: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.045 } },
  exit: { transition: { staggerChildren: 0.015, staggerDirection: -1 } },
};
export const letter: Variants = {
  hidden: { y: "110%", rotate: 14, opacity: 0 },
  show: { y: "0%", rotate: 0, opacity: 1, transition: { type: "spring", stiffness: 260, damping: 18 } },
  exit: { y: "-110%", opacity: 0, transition: { duration: 0.18 } },
};

export const fromCorner = (rotate: number): Variants => ({
  hidden: { x: 260, y: 260, rotate: rotate + 40, opacity: 0 },
  show: { x: 0, y: 0, rotate, opacity: 1, transition: soft },
  exit: { x: 200, y: 120, rotate: rotate + 25, opacity: 0, transition: { duration: 0.3, ease: "easeIn" } },
});

export const row = (each = 0.06, wait = 0.1): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: each, delayChildren: wait } },
  exit: { transition: { staggerChildren: 0.01, staggerDirection: -1 } },
});
export const grow: Variants = {
  hidden: { scaleY: 0 },
  show: { scaleY: 1, transition: { type: "spring", stiffness: 120, damping: 14 } },
  exit: { scaleY: 0, transition: { duration: 0.2 } },
};
export const pop: Variants = {
  hidden: { scale: 0, rotate: -30, opacity: 0 },
  show: { scale: 1, rotate: 0, opacity: 1, transition: bouncy },
  exit: { scale: 0, opacity: 0, transition: { duration: 0.15 } },
};

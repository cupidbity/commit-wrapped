export const CARD_COLORS = [
  { id: "pink", name: "Pink", dark: "#ff6fb5", light: "#d63d8a", cells: { dark: ["#2e2620", "#5c2d48", "#a03f78", "#ff6fb5"], light: ["#ece0cc", "#f6bcd9", "#ee7fb6", "#d63d8a"] } },
  { id: "coral", name: "Coral", dark: "#ff7a59", light: "#c4401f" },
  { id: "butter", name: "Butter", dark: "#ffd45c", light: "#8a6100" },
  { id: "moss", name: "Moss", dark: "#6cc485", light: "#2b7a49" },
  { id: "sky", name: "Sky", dark: "#6cb8ff", light: "#1f64c4" },
  { id: "iris", name: "Iris", dark: "#a49cff", light: "#5a4fe0" },
] as const;

export type CardColor = (typeof CARD_COLORS)[number]["id"];

export const DEFAULT_CARD_COLOR: CardColor = "pink";

export function cardColor(id: string | null | undefined) {
  return CARD_COLORS.find((color) => color.id === id) || CARD_COLORS[0];
}

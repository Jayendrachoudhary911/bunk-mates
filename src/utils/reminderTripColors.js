// src/utils/reminderTripColors.js
/**
 * Dynamic event color palettes inspired by Trips.js and modern schedule Gantt designs.
 * Assigns a unique, deterministic, vibrant color to every reminder, note, and trip.
 */

export const EVENT_PALETTES = [
  {
    id: "cyan",
    hex: "#0284c7",
    border: "#38bdf8",
    glow: "rgba(56, 189, 248, 0.45)",
    text: "#ffffff",
    darkBg: "#0369a1",
    lightBg: "#e0f2fe",
    lightText: "#0369a1",
    lightBorder: "#7dd3fc",
  },
  {
    id: "purple",
    hex: "#9333ea",
    border: "#c084fc",
    glow: "rgba(192, 132, 252, 0.45)",
    text: "#ffffff",
    darkBg: "#7e22ce",
    lightBg: "#f3e8ff",
    lightText: "#7e22ce",
    lightBorder: "#d8b4fe",
  },
  {
    id: "emerald",
    hex: "#059669",
    border: "#34d399",
    glow: "rgba(52, 211, 153, 0.45)",
    text: "#ffffff",
    darkBg: "#047857",
    lightBg: "#d1fae5",
    lightText: "#047857",
    lightBorder: "#6ee7b7",
  },
  {
    id: "orange",
    hex: "#ea580c",
    border: "#fb923c",
    glow: "rgba(251, 146, 60, 0.45)",
    text: "#ffffff",
    darkBg: "#c2410c",
    lightBg: "#ffedd5",
    lightText: "#c2410c",
    lightBorder: "#fdba74",
  },
  {
    id: "indigo",
    hex: "#4f46e5",
    border: "#818cf8",
    glow: "rgba(129, 140, 248, 0.45)",
    text: "#ffffff",
    darkBg: "#3730a3",
    lightBg: "#e0e7ff",
    lightText: "#3730a3",
    lightBorder: "#a5b4fc",
  },
  {
    id: "pink",
    hex: "#db2777",
    border: "#f472b6",
    glow: "rgba(244, 114, 182, 0.45)",
    text: "#ffffff",
    darkBg: "#be185d",
    lightBg: "#fce7f3",
    lightText: "#be185d",
    lightBorder: "#f9a8d4",
  },
  {
    id: "amber",
    hex: "#d97706",
    border: "#fbbf24",
    glow: "rgba(251, 191, 36, 0.45)",
    text: "#ffffff",
    darkBg: "#b45309",
    lightBg: "#fef3c7",
    lightText: "#b45309",
    lightBorder: "#fde68a",
  },
  {
    id: "teal",
    hex: "#0d9488",
    border: "#2dd4bf",
    glow: "rgba(45, 212, 191, 0.45)",
    text: "#ffffff",
    darkBg: "#0f766e",
    lightBg: "#ccfbf1",
    lightText: "#0f766e",
    lightBorder: "#5eead4",
  },
  {
    id: "violet",
    hex: "#7c3aed",
    border: "#a78bfa",
    glow: "rgba(167, 139, 250, 0.45)",
    text: "#ffffff",
    darkBg: "#6d28d9",
    lightBg: "#ede9fe",
    lightText: "#6d28d9",
    lightBorder: "#c4b5fd",
  },
  {
    id: "rose",
    hex: "#e11d48",
    border: "#fb7185",
    glow: "rgba(251, 113, 133, 0.45)",
    text: "#ffffff",
    darkBg: "#be123c",
    lightBg: "#ffe4e6",
    lightText: "#be123c",
    lightBorder: "#fda4af",
  },
  {
    id: "blue",
    hex: "#2563eb",
    border: "#60a5fa",
    glow: "rgba(96, 165, 250, 0.45)",
    text: "#ffffff",
    darkBg: "#1d4ed8",
    lightBg: "#dbeafe",
    lightText: "#1d4ed8",
    lightBorder: "#93c5fd",
  },
  {
    id: "lime",
    hex: "#65a30d",
    border: "#a3e635",
    glow: "rgba(163, 230, 53, 0.45)",
    text: "#ffffff",
    darkBg: "#4d7c0f",
    lightBg: "#ecfccb",
    lightText: "#4d7c0f",
    lightBorder: "#bef264",
  },
];

export const BW_PALETTES = [
  {
    id: "bw-white",
    hex: "#ffffff",
    border: "rgba(255, 255, 255, 0.4)",
    glow: "rgba(255, 255, 255, 0.2)",
    text: "#000000",
    darkBg: "rgba(255, 255, 255, 0.12)",
    lightBg: "rgba(0, 0, 0, 0.08)",
    lightText: "#000000",
    lightBorder: "rgba(0, 0, 0, 0.2)",
  },
  {
    id: "bw-frost",
    hex: "#27272a",
    border: "rgba(255, 255, 255, 0.22)",
    glow: "rgba(255, 255, 255, 0.12)",
    text: "#ffffff",
    darkBg: "rgba(255, 255, 255, 0.08)",
    lightBg: "rgba(0, 0, 0, 0.05)",
    lightText: "#18181b",
    lightBorder: "rgba(0, 0, 0, 0.15)",
  },
  {
    id: "bw-charcoal",
    hex: "#18181b",
    border: "rgba(255, 255, 255, 0.18)",
    glow: "rgba(255, 255, 255, 0.1)",
    text: "#ffffff",
    darkBg: "rgba(255, 255, 255, 0.06)",
    lightBg: "rgba(0, 0, 0, 0.04)",
    lightText: "#27272a",
    lightBorder: "rgba(0, 0, 0, 0.12)",
  },
];

/**
 * Returns a stable, distinct color palette for any item by its ID or title.
 * Pass isBW = true for pure Black & White monochrome theme.
 */
export const getItemColor = (id = "", text = "", isBW = true) => {
  const seed = `${id || ""}-${text || ""}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  if (isBW) {
    return BW_PALETTES[Math.abs(hash) % BW_PALETTES.length];
  }
  return EVENT_PALETTES[Math.abs(hash) % EVENT_PALETTES.length];
};

/**
 * Returns trips-like frosted glass card styles matching Trips.js
 */
export const getTripsCardSx = (isDark = true, custom = {}) => ({
  borderRadius: { xs: "24px", sm: "28px", md: "32px" },
  backgroundColor: isDark ? "rgba(24, 25, 29, 0.75)" : "rgba(255, 255, 255, 0.75)",
  backdropFilter: "blur(20px)",
  WebkitBackdropFilter: "blur(20px)",
  border: `1px solid ${isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.08)"}`,
  boxShadow: isDark
    ? "inset 0 1px 1px rgba(255,255,255,0.22), inset 0 -1px 2px rgba(0,0,0,0.35)"
    : "inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 2px rgba(0,0,0,0.05)",
  transition: "transform 300ms cubic-bezier(0.16, 1, 0.3, 1), border-color 300ms ease, box-shadow 300ms ease",
  "&:hover": {
    transform: "scale(1.012)",
    borderColor: isDark ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.2)",
    boxShadow: isDark
      ? "0 14px 34px rgba(0,0,0,0.3), inset 0 1px 1px rgba(255,255,255,0.25)"
      : "0 14px 34px rgba(0,0,0,0.08), inset 0 1px 1px rgba(255,255,255,0.9)",
  },
  "&:active": {
    transform: "scale(0.988)",
  },
  ...custom,
});

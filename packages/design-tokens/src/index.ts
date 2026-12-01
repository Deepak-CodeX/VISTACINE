/**
 * VISTACINÉ Design Tokens
 * Brand: VISTACINÉ — CINEMAS & ENTERTAINMENT
 * Visual direction: International multiplex luxury with subtle Indian-global character.
 */

export const palette = {
  obsidian: "#101010",
  charcoal: "#1A1A1A",
  champagne: "#C9A96E",
  ivory: "#F4F0E8",
  mutedBronze: "#78634A",
  deepBurgundy: "#431F2A",
} as const;

export const semanticColors = {
  background: palette.obsidian,
  surface: palette.charcoal,
  surfaceElevated: "#242220",
  surfaceGlass: "rgba(26, 26, 26, 0.88)",
  accent: palette.champagne,
  accentHover: "#D9BC84",
  accentMuted: palette.mutedBronze,
  accentDeep: palette.deepBurgundy,
  textPrimary: palette.ivory,
  textSecondary: "#C5BEB2",
  textMuted: "#9A9184",
  borderSubtle: "rgba(201, 169, 110, 0.16)",
  borderStrong: "rgba(201, 169, 110, 0.45)",
  focusRing: "#E2C48A",
  danger: "#B84A4A",
} as const;

export const seatStateColors = {
  available: palette.ivory,
  held: palette.champagne,
  booked: "#3A3734",
  blocked: palette.deepBurgundy,
  unavailable: "#22201E",
} as const;

export const typography = {
  fontFamily: {
    display: "var(--font-display), Georgia, serif",
    sans: "var(--font-sans), system-ui, -apple-system, sans-serif",
    mono: "var(--font-mono), ui-monospace, SFMono-Regular, monospace",
  },
  headingScale: {
    hero: "clamp(2.5rem, 5vw, 4.75rem)",
    h1: "clamp(2rem, 3.6vw, 3.25rem)",
    h2: "clamp(1.5rem, 2.4vw, 2.25rem)",
    h3: "1.25rem",
    eyebrow: "0.75rem",
  },
  bodyScale: {
    lg: "1.125rem",
    md: "1rem",
    sm: "0.875rem",
    xs: "0.75rem",
  },
  numericVariant: "tabular-nums" as const,
} as const;

export const spacing = {
  sectionY: "clamp(3.5rem, 7vw, 6.5rem)",
  containerMax: "82rem",
  gutter: "clamp(1rem, 3vw, 2.5rem)",
  cardPad: "1.25rem",
} as const;

export const radii = {
  none: "0px",
  sm: "0.25rem",
  md: "0.5rem",
  lg: "0.75rem",
  xl: "1rem",
  pill: "9999px",
} as const;

export const elevation = {
  card: "0 12px 32px rgba(0, 0, 0, 0.36)",
  overlay: "0 24px 64px rgba(0, 0, 0, 0.65)",
  champagneGlow: "0 0 0 1px rgba(201, 169, 110, 0.28), 0 18px 42px rgba(0, 0, 0, 0.45)",
} as const;

export const breakpoints = {
  sm: "640px",
  md: "768px",
  lg: "1024px",
  xl: "1280px",
  "2xl": "1536px",
} as const;

export const interactiveStates = {
  hoverLift: "translateY(-2px)",
  activeScale: "scale(0.99)",
  focusOutline: `2px solid ${semanticColors.focusRing}`,
  focusOffset: "2px",
} as const;

export const motion = {
  duration: {
    fastMs: 150,
    normalMs: 280,
    slowMs: 450,
  },
  easing: {
    standard: "cubic-bezier(0.22, 1, 0.36, 1)",
    subtle: "cubic-bezier(0.4, 0, 0.2, 1)",
  },
} as const;

export const designTokens = {
  palette,
  semanticColors,
  seatStateColors,
  typography,
  spacing,
  radii,
  elevation,
  breakpoints,
  interactiveStates,
  motion,
} as const;

export type DesignTokens = typeof designTokens;

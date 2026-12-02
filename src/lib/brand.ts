/**
 * iZhinga brand palette for JavaScript (SVG art, the wheel, inline styles). Keep in step with the @theme block in
 * src/app/globals.css, which is the same palette for CSS and Tailwind (text-navy, bg-brand-blue ...).
 */
export const BRAND = {
  blue: "#1199FF",
  purple: "#7C5CFF",
  pink: "#FD29BA",
  aqua: "#2DD4CF",
  sky: "#6CC4FF",
  ink: "#0D0F12",
  navy: "#14185A",
  body: "#64748B",
  faint: "#94A3B8",
  surface: "#F8FAFC",
  line: "#E2E8F0",
  blueTint: "#EAF4FF",
  purpleTint: "#F1EEFF",
  pinkTint: "#FFEAF8",
  success: "#10B981",
  danger: "#F43F5E",
  dangerInk: "#BE123C",
  warn: "#F5B942",
  warnTint: "#FFF6E5",
  warnInk: "#7A4F00",
} as const;

/** Light-to-dark shades of one brand colour, for glossy 3D badges. */
export const BALLS = {
  blue: ["#7CC4FF", "#1199FF", "#0B6FC4"],
  purple: ["#B9A8FF", "#7C5CFF", "#5636D6"],
  pink: ["#FF9FDF", "#FD29BA", "#C5128F"],
} as const;

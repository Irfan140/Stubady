const lightPalette = {
  bg: "#F8F8FC",
  surface: "#FFFFFF",
  pool: "#F0F1F7",
  ink: "#1C1C32",
  body: "#43445D",
  muted: "#66677F",
  faint: "#75768B",
  line: "#E5E5EF",
  primary: "#6046DB",
  primaryDeep: "#4B32B6",
  primarySoft: "#EEEAFE",
  primaryInk: "#FFFFFF",
  accent: "#B15018",
  accentSoft: "#FFEAD8",
  feature: "#EAE5FF",
  success: "#137456",
  successSoft: "#DBF5EB",
  warning: "#905809",
  warningSoft: "#FFF2CC",
  danger: "#B9334D",
  dangerSoft: "#FDE9EE",
  dangerBorder: "#F8CED8",
  inputBg: "#FFFFFF",
  onPrimary: "#FFFFFF",
} as const;

export const darkPalette = {
  bg: "#11111B",
  surface: "#1D1E2C",
  pool: "#28293A",
  ink: "#F7F6FF",
  body: "#D4D4E4",
  muted: "#AEADC3",
  faint: "#9798B1",
  line: "#35364A",
  primary: "#BBAAFF",
  primaryDeep: "#D1C4FF",
  primarySoft: "#362D59",
  primaryInk: "#221642",
  accent: "#FFB47B",
  accentSoft: "#493128",
  feature: "#32295A",
  success: "#6FDDB8",
  successSoft: "#193C38",
  warning: "#FFD37C",
  warningSoft: "#45351D",
  danger: "#FF92A7",
  dangerSoft: "#432330",
  dangerBorder: "#673344",
  inputBg: "#191A28",
  onPrimary: "#221642",
} as const;

export type Palette = { [K in keyof typeof lightPalette]: string };
export type ColorSchemeName = "light" | "dark";

export const getPalette = (scheme: ColorSchemeName): Palette =>
  scheme === "dark" ? darkPalette : lightPalette;

export const radius = {
  sm: 10,
  md: 15,
  lg: 19,
  xl: 24,
  pill: 999,
} as const;

export const type = {
  display: { fontFamily: "DMSans_700Bold", fontSize: 32, letterSpacing: -1.2 },
  title: { fontFamily: "DMSans_700Bold", fontSize: 26, letterSpacing: -0.8 },
  h2: { fontFamily: "DMSans_700Bold", fontSize: 20, letterSpacing: -0.6 },
  h3: { fontFamily: "DMSans_700Bold", fontSize: 16, letterSpacing: -0.3 },
  body: { fontSize: 15, lineHeight: 22 },
  caption: { fontSize: 13, lineHeight: 19 },
} as const;

export const shadow = {
  raised: { boxShadow: "0 4px 10px rgba(37, 28, 81, 0.10)" },
} as const;

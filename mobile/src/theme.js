export const palettes = {
  dark: {
    background: "#1b1b18",
    surface: "#252522",
    raised: "#2e2e2a",
    border: "#363530",
    text: "#f5f2eb",
    muted: "#a6a08f",
    primary: "#c5a47e",
    primaryText: "#252522",
    primarySoft: "#2f2a22",
    accentText: "#c5a47e",
    brown: "#8d7359",
    info: "#536b85",
    success: "#70a37f",
    danger: "#d46a62",
    warning: "#cfa15a",
  },
  light: {
    background: "#f5f2eb",
    surface: "#fbf9f4",
    raised: "#ece7dc",
    border: "#ddd6c7",
    text: "#252522",
    muted: "#6c6659",
    primary: "#c5a47e",
    primaryText: "#252522",
    primarySoft: "#ebe2d2",
    accentText: "#7c6246",
    brown: "#8d7359",
    info: "#536b85",
    success: "#4c7a5a",
    danger: "#b44c44",
    warning: "#a8752c",
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
};

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
};

export const colors = { ...palettes.dark };

export function applyTheme(name) {
  Object.assign(colors, palettes[name] ?? palettes.dark);
}

import { createTheme } from "@mui/material/styles";

// Same palette as the Delux Enterprise website, set larger and in a plain
// font because this is read quickly on a phone inside the godown.
export const brand = {
  ink: "#1C2621",
  gold: "#D9BE7C",
  ivory: "#FAF8F3",
  line: "#DDD6C6",
  muted: "#555C56",
  in: "#1B6B3A",
  inSoft: "#E4F1E8",
  out: "#8A2B2F",
  outSoft: "#F8E8E7",
};

const theme = createTheme({
  palette: {
    primary: { main: brand.ink },
    success: { main: brand.in },
    error: { main: brand.out },
    background: { default: brand.ivory },
    text: { primary: "#1F2421", secondary: brand.muted },
    divider: brand.line,
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    fontSize: 15,
    h1: { fontSize: "1.5rem", fontWeight: 700 },
    h2: { fontSize: "1.15rem", fontWeight: 700 },
    button: { textTransform: "none", fontWeight: 600, fontSize: "1rem" },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { fontVariantNumeric: "tabular-nums lining-nums" },
        "@media print": { body: { background: "#fff" }, ".no-print": { display: "none !important" } },
      },
    },
    MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { minHeight: 46 } } },
    MuiPaper: { defaultProps: { elevation: 0 }, styleOverrides: { root: { backgroundImage: "none" } } },
  },
});

export default theme;

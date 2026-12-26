import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["selector", '[data-theme="dark"]'],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        paper: "var(--paper)",
        surface: "var(--surface)",
        raise: "var(--raise)",
        "card-hover": "var(--bg-card-hover)",
        ink: "var(--ink)",
        soft: "var(--soft)",
        faint: "var(--faint)",
        line: "var(--line)",
        "line-strong": "var(--line-strong)",
        hl: "var(--hl)",
        "hl-ink": "var(--hl-ink)",
        "hl-soft": "var(--hl-soft)",
        pen: "var(--pen)",
        "pen-deep": "var(--pen-deep)",
        "pen-soft": "var(--pen-soft)",
        red: "var(--red)",
        "red-ink": "var(--red-ink)",
        "red-soft": "var(--red-soft)",
        cyan: "var(--cyan)",
        "cyan-soft": "var(--cyan-soft)",
        green: "var(--green)",
        cream: "var(--cream)",
        "cream-ink": "var(--cream-ink)",
        "cream-soft": "var(--cream-soft)",
        "cream-line": "var(--cream-line)",
        "cream-red": "var(--cream-red)",
        n: {
          50: "var(--n-50)",
          100: "var(--n-100)",
          200: "var(--n-200)",
          300: "var(--n-300)",
          400: "var(--n-400)",
          500: "var(--n-500)",
          600: "var(--n-600)",
          700: "var(--n-700)",
          800: "var(--n-800)",
          900: "var(--n-900)",
          950: "var(--n-950)",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        body: ["var(--font-body)", "system-ui", "sans-serif"],
        hand: ["var(--font-hand)", "cursive"],
        mono: [
          "var(--font-mono)",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Consolas",
          "monospace",
        ],
      },
      fontSize: {
        // modular scale ~1.25, body floor 16px.
        // 2xs was 0.694rem (~11px) and carried real information - status
        // labels, counts, admin controls. Floor it at 12px.
        "2xs": ["0.75rem", { lineHeight: "1.45" }],
        xs: ["0.8rem", { lineHeight: "1.5" }],
        sm: ["0.875rem", { lineHeight: "1.55" }],
        // From the text up, each step is a variable: app/globals.css gives the
        // public site closer steps on a phone.
        base: ["var(--step-base)", { lineHeight: "var(--lead-base)" }],
        lg: ["var(--step-lg)", { lineHeight: "var(--lead-lg)" }],
        xl: ["var(--step-xl)", { lineHeight: "1.35" }],
        "2xl": ["var(--step-2xl)", { lineHeight: "1.25" }],
        "3xl": ["var(--step-3xl)", { lineHeight: "1.15" }],
        "4xl": ["var(--step-4xl)", { lineHeight: "1.08" }],
        "5xl": ["var(--step-5xl)", { lineHeight: "1.04" }],
        "6xl": ["var(--step-6xl)", { lineHeight: "0.98", letterSpacing: "-0.02em" }],
        "7xl": ["5.96rem", { lineHeight: "0.94", letterSpacing: "-0.025em" }],
      },
      borderRadius: {
        sm: "6px",
        DEFAULT: "10px",
        lg: "14px",
        xl: "20px",
      },
      boxShadow: {
        card: "var(--shadow-card)",
        lift: "var(--shadow-lift)",
        sticky: "var(--shadow-sticky)",
        glow: "var(--glow)",
      },
      transitionTimingFunction: {
        out: "cubic-bezier(0.22, 1, 0.36, 1)",
        spring: "cubic-bezier(0.34, 1.56, 0.64, 1)",
      },
      transitionDuration: {
        fast: "150ms",
        base: "250ms",
        slow: "400ms",
        // The motion tokens in app/globals.css, by name rather than by value.
        reveal: "var(--motion-reveal)",
        draw: "var(--motion-draw)",
      },
      maxWidth: {
        content: "72rem",
        wide: "84rem",
        prose: "42rem",
      },
      rotate: {
        "1.5": "1.5deg",
      },
    },
  },
  plugins: [],
};

export default config;

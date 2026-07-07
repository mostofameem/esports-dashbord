/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        // Slate canvas (formerly dark navy). Kept under the `navy` token so
        // existing `bg-navy-*` / `border-navy-*` references flip automatically
        // without touching component code. 950 is the soft slate-50 canvas,
        // 900 is pure white for cards so they pop, 800 is a faint hover tint,
        // 700/600/500 step down through progressively darker slate grays for
        // borders and dividers.
        navy: {
          950: "#f8fafc",
          900: "#ffffff",
          800: "#f1f5f9",
          700: "#e2e8f0",
          600: "#cbd5e1",
          500: "#94a3b8",
        },
        // Primary accent (electric blue)
        accent: {
          DEFAULT: "#00a8ff",
          foreground: "#ffffff",
          50: "#e6f6ff",
          100: "#b8e4ff",
          200: "#8ad3ff",
          300: "#5cc1ff",
          400: "#2eb0ff",
          500: "#00a8ff",
          600: "#0087cc",
          700: "#006699",
          800: "#004466",
          900: "#002233",
        },
        // Gold for champion / highlights
        gold: {
          DEFAULT: "#fbbf24",
          foreground: "#1a1300",
          50: "#fffbeb",
          100: "#fef3c7",
          200: "#fde68a",
          300: "#fcd34d",
          400: "#fbbf24",
          500: "#f59e0b",
          600: "#d97706",
          700: "#b45309",
          800: "#92400e",
          900: "#78350f",
        },
        // Status colors for qualification / match status
        status: {
          safe: "#22c55e",
          "safe-dark": "#15803d",
          race: "#eab308",
          "race-dark": "#a16207",
          eliminated: "#ef4444",
          "eliminated-dark": "#b91c1c",
          live: "#ef4444",
          upcoming: "#94a3b8",
          completed: "#22c55e",
          cancelled: "#6b7280",
        },
        // Neutral muted text — slate-500 restores hierarchy on the light theme
        muted: {
          DEFAULT: "#64748b",
          foreground: "#64748b",
          dark: "#475569",
        },
        // Surfaces
        surface: {
          DEFAULT: "#ffffff",
          light: "#f8fafc",
          lighter: "#f1f5f9",
        },
        border: "#e2e8f0",
        input: "#e2e8f0",
        ring: "#00a8ff",
        background: "#f8fafc",
        foreground: "#0f172a",
        primary: {
          DEFAULT: "#00a8ff",
          foreground: "#ffffff",
        },
        secondary: {
          DEFAULT: "#e2e8f0",
          foreground: "#0f172a",
        },
        destructive: {
          DEFAULT: "#ef4444",
          foreground: "#ffffff",
        },
        card: {
          DEFAULT: "#ffffff",
          foreground: "#0f172a",
        },
        popover: {
          DEFAULT: "#ffffff",
          foreground: "#0f172a",
        },
      },
      fontFamily: {
        display: ['"Rajdhani"', '"Oswald"', "system-ui", "sans-serif"],
        heading: ['"Oswald"', '"Rajdhani"', "system-ui", "sans-serif"],
        body: ['"Inter"', "system-ui", "sans-serif"],
        sans: ['"Inter"', "system-ui", "sans-serif"],
      },
      borderRadius: {
        lg: "0.5rem",
        md: "calc(0.5rem - 2px)",
        sm: "calc(0.5rem - 4px)",
      },
      backgroundImage: {
        // Soft accent wash at the top of the page on a white canvas — much
        // fainter than the dark-theme version since dark overlays would look
        // like dirt on white.
        spotlight: [
          "radial-gradient(ellipse 70% 55% at 50% -10%, rgba(0, 168, 255, 0.10), transparent 70%)",
          "radial-gradient(ellipse 50% 35% at 50% 0%, rgba(251, 191, 36, 0.05), transparent 60%)",
          "linear-gradient(180deg, #ffffff 0%, #ffffff 100%)",
        ].join(", "),
        "navy-gradient":
          "linear-gradient(180deg, #ffffff 0%, #fafafa 100%)",
      },
      boxShadow: {
        card: "0 1px 2px 0 rgba(0,0,0,0.05), 0 4px 12px -2px rgba(0,0,0,0.08)",
        "card-hover":
          "0 2px 4px 0 rgba(0,0,0,0.06), 0 12px 28px -6px rgba(0,0,0,0.12)",
        glow: "0 0 0 1px rgba(0,168,255,0.35), 0 0 24px -4px rgba(0,168,255,0.35)",
        gold: "0 0 0 1px rgba(251,191,36,0.35), 0 0 24px -4px rgba(251,191,36,0.35)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "fade-out": {
          from: { opacity: "1" },
          to: { opacity: "0" },
        },
        "pulse-glow": {
          "0%, 100%": { boxShadow: "0 0 0 0 rgba(239, 68, 68, 0.6)" },
          "50%": { boxShadow: "0 0 0 8px rgba(239, 68, 68, 0)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in": "fade-in 0.3s ease-out",
        "fade-out": "fade-out 0.3s ease-out",
        "pulse-glow": "pulse-glow 1.6s ease-in-out infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

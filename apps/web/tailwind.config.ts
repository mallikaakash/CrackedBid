import type { Config } from "tailwindcss";

/**
 * Neo-brutalist meme-sticker design system, lifted from the approved mockup.
 * Hard offset shadows (zero blur), thick black borders, loud flat panels.
 */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0B0A0F",
        paper: "#5C9A3F", // lime ground
        frame: "#E58C8C", // salmon frame
        monad: "#836EF9", // Monad brand purple
        hot: "#F5406E",
        gold: "#FFD23F",
        panel: {
          yellow: "#F5EC86",
          pink: "#E8A0AB",
          lav: "#B79BDC",
          mint: "#B9E0A6",
          cream: "#FBF7EE",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "Archivo Black", "system-ui", "sans-serif"],
        body: ["var(--font-body)", "Space Grotesk", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "Space Mono", "ui-monospace", "monospace"],
      },
      borderWidth: {
        3: "3px",
        "3.5": "3.5px",
      },
      boxShadow: {
        brutal: "6px 6px 0 #0B0A0F",
        "brutal-sm": "4px 4px 0 #0B0A0F",
        "brutal-lg": "10px 10px 0 #0B0A0F",
      },
      borderRadius: {
        chunk: "20px",
        "chunk-lg": "28px",
      },
      keyframes: {
        scroll: {
          from: { transform: "translateX(0)" },
          to: { transform: "translateX(-50%)" },
        },
        pop: {
          "0%": { transform: "scale(0.96)" },
          "60%": { transform: "scale(1.03)" },
          "100%": { transform: "scale(1)" },
        },
      },
      animation: {
        scroll: "scroll 22s linear infinite",
        pop: "pop 0.18s ease-out",
      },
    },
  },
  plugins: [],
};

export default config;

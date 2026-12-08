import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
    "./src/features/**/*.{ts,tsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "1.5rem",
      screens: { "2xl": "1280px" },
    },
    extend: {
      colors: {
        // Cor de marca Trajetto (lime das logos), tratada como cor unica.
        // Use trajetto-DEFAULT para o verde principal.
        // Verde de placa de rodovia: a cor de acao da marca.
        // O lime #9eff00 fica so no simbolo da logo (public/icone.svg).
        trajetto: {
          DEFAULT: "#0b6b3a",
          50: "#ebf4ee",
          100: "#d3e8da",
          200: "#a7d1b6",
          300: "#0e7d45",
          400: "#0b6b3a",
          500: "#08582f",
          600: "#074a28",
          700: "#063d21",
          800: "#05301a",
          900: "#032313",
        },
        // Ambar de sinalizacao rodoviaria, usado com parcimonia.
        rodovia: {
          DEFAULT: "#e8a317",
          300: "#f5c451",
          400: "#e8a317",
          500: "#c98a0c",
        },
        // Grafite (texto e areas escuras pontuais)
        carbon: {
          DEFAULT: "#1f2421",
          50: "#f4f2ec",
          100: "#e6e3da",
          200: "#cfcbc0",
          300: "#a9a69c",
          400: "#7d7d76",
          500: "#5f655f",
          600: "#474c48",
          700: "#353a36",
          800: "#2a2f2b",
          900: "#1f2421",
          950: "#161a17",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      fontFamily: {
        display: ["var(--font-display)", "var(--font-sans)", "sans-serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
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
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in": "fade-in 0.4s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;

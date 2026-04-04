import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./features/**/*.{js,ts,jsx,tsx,mdx}",
    "*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      maxWidth: {
        "6xl": "1192px",
        "3xl": "808px",
      },
      screens: {
        "3xl": "1920px",
      },
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        // accent: {
        //   DEFAULT: "hsl(var(--accent))",
        //   foreground: "hsl(var(--accent-foreground))",
        // },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        "border-error": "hsl(var(--border-error))",
        "border-success": "hsl(var(--border-success))",
        "border-warning": "hsl(var(--border-warning))",
        chart: {
          "1": "hsl(var(--chart-1))",
          "2": "hsl(var(--chart-2))",
          "3": "hsl(var(--chart-3))",
          "4": "hsl(var(--chart-4))",
          "5": "hsl(var(--chart-5))",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
        // accent: {
        //   primary: "#E6F3FF",
        //   secondary: "#C5E3FE",
        //   tertiary: "#4A7FAF",
        //   quaternary: "#1C374F",
        //   brand: "#FF8080",
        // },
        // "green-text": "#BFE5C9",
        // "green-bg": "#85CFA11F",
        // "red-text": "#f87168",
        // "yellow-text": "#f5cd47",
        // dark: {
        //   primary: "#000000",
        //   secondary: "#0A0A0A",
        //   tertiary: "#141414",
        //   quaternary: "#1F1F1F",
        //   "alpha-secondary": "#FFFFFF0A",
        //   "alpha-tertiary": "#FFFFFF14",
        //   "alpha-quaternary": "#FFFFFF33",
        // },
        // light: {
        //   primary: "#FFFFFF",
        //   secondary: "#E0E0E0",
        //   tertiary: "#AFAFAF",
        //   quaternary: "#7F7F7F",
        //   "alpha-secondary": "#FFFFFFCC",
        //   "alpha-tertiary": "#FFFFFF99",
        //   "alpha-quaternary": "#FFFFFF66",
        // },

        accent: {
          primary: "var(--accent-primary)",
          secondary: "var(--accent-secondary)",
          tertiary: "var(--accent-tertiary)",
          quaternary: "var(--accent-quaternary)",
          brand: "var(--red)",
        },
        "green-text": "var(--green)",
        // "green-bg": "var(--green)",
        "red-text": "var(--red)",
        "yellow-text": "var(--yellow)",
        dark: {
          primary: "var(--primary-text)",
          secondary: "var(--secondary-text)",
          tertiary: "var(--tertiary-text)",
          quaternary: "var(--dark-border)",
        },
        light: {
          primary: "var(--background)",
          secondary: "var(--default-fill)",
          tertiary: "var(--disabled-fill)",
          quaternary: "var(--subtle-border)",
        },

        // New theme colors using CSS variables
        "primary-text": "var(--primary-text)",
        "secondary-text": "var(--secondary-text)",
        "tertiary-text": "var(--tertiary-text)",
        "disabled-text": "var(--disabled-text)",
        "inverse-text": "var(--inverse-text)",

        "primary-bg": "var(--primary-bg)",
        "secondary-bg": "var(--secondary-bg)",
        "tertiary-bg": "var(--tertiary-bg)",
        "surface-secondary-bg": "var(--surface-secondary-bg)",
        "subtle-bg": "var(--subtle-bg)",

        "primary-border": "var(--primary-border)",
        "subtle-border": "var(--subtle-border)",
        "neutral-border": "var(--neutral-border)",
        "card-border": "var(--card-border)",

        "primary-card": "var(--primary-card)",
        "tinted-card": "var(--tinted-card)",
        "secondary-card": "var(--secondary-card)",

        green: "var(--green)",
        blue: "var(--blue)",
        red: "var(--red)",
        yellow: "var(--yellow)",
        "logo-wordmark": "var(--logo-wordmark)",

        "dark-red": "var(--dark-red)",

        "green-bg": "var(--green-bg)",
        "blue-bg": "var(--blue-bg)",
        "red-bg": "var(--red-bg)",
        "yellow-bg": "var(--yellow-bg)",
        "disabled-bg": "var(--disabled-bg)",

        "sidebar-bg": "var(--sidebar-bg)",
        "surface-glass": "var(--surface-glass)",

        "table-surface": "var(--table-surface)",
        "table-header-bg": "var(--table-header-bg)",
        "table-row-border": "var(--table-row-border)",
        "table-header-text": "var(--table-header-text)",
        "table-body-text": "var(--table-body-text)",
        "table-muted-text": "var(--table-muted-text)",
        "table-row-hover": "var(--table-row-hover)",
        "table-chip-bg": "var(--table-chip-bg)",
        "table-chip-border": "var(--table-chip-border)",

        "overlay-scrim": "var(--overlay-scrim)",
        "overlay-scrim-soft": "var(--overlay-scrim-soft)",
        "floating-surface-bg": "var(--floating-surface-bg)",
        "floating-surface-soft-bg": "var(--floating-surface-soft-bg)",
        "floating-surface-border": "var(--floating-surface-border)",
      },

      "borderWidth": {
        "1/2": "0.5px",
      },

      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      fontSize: {
        "2xs": "10px",     
        xs: ["11px", { lineHeight: "16px" }],
        sm: ["13px", { lineHeight: "18px" }],
        base: ["15px", { lineHeight: "22px" }],
        lg: ["17px", { lineHeight: "24px" }],
        xl: ["20px", { lineHeight: "28px" }],
        "2xl": ["24px", { lineHeight: "32px" }],
        "3xl": ["32px", { lineHeight: "40px" }],
        "4xl": ["40px", { lineHeight: "48px" }],
        "5xl": ["56px", { lineHeight: "64px" }],
      },
      keyframes: {
        "accordion-down": {
          from: {
            height: "0",
          },
          to: {
            height: "var(--radix-accordion-content-height)",
          },
        },
        "accordion-up": {
          from: {
            height: "var(--radix-accordion-content-height)",
          },
          to: {
            height: "0",
          },
        },
        "collapsible-down": {
          from: {
            height: "0",
          },
          to: {
            height: "var(--radix-collapsible-content-height)",
          },
        },
        "collapsible-up": {
          from: {
            height: "var(--radix-collapsible-content-height)",
          },
          to: {
            height: "0",
          },
        },
      },
      transitionDuration: {
        "350": "350ms",
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "collapsible-down": "collapsible-down 0.2s ease-out",
        "collapsible-up": "collapsible-up 0.2s ease-out",
      },
      fontFamily: {
        heading: ['"SeasonMix"', '"SeasonVariable"', 'system-ui', 'sans-serif'],
        body: ['"SeasonSans"', '"SeasonVariable"', 'system-ui', 'sans-serif'],
        sans: ['"SeasonSans"', '"SeasonVariable"', 'system-ui', 'sans-serif'],
        // Legacy aliases
        seasonVF: ['"SeasonVariable"'],
        seasonMix: ['"SeasonMix"'],
        seasonSansMedium: ['"SeasonSans"'],
        seasonSansSemiBold: ['"SeasonSans"'],
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
export default config;

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#EEF6FB",
          100: "#D3E8F6",
          200: "#A7D1ED",
          500: "#2B7BB9",
          600: "#1E5F94",
          700: "#154670",
          800: "#0D2E4B",
          900: "#071A2C",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};

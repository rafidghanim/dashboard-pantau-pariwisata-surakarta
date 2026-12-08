/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#16334a",
        teal: {
          50: "#edf9f7",
          100: "#d5f1ed",
          500: "#008d85",
          600: "#00736c",
          700: "#075e5a",
        },
      },
    },
  },
  plugins: [],
};

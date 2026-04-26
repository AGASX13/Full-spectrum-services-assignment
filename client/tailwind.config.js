/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#14161a",
        field: "#0f5132",
        chalk: "#f7f5ef",
        gold: "#c99735"
      }
    }
  },
  plugins: []
};

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#17365d',
          dark: '#102643',
          light: '#254a7c'
        },
        blue: {
          DEFAULT: '#2f75b5',
          light: '#4d8cc7',
          dark: '#215687'
        },
        brand: {
          bg: '#f5f7fa',
          line: '#dbe3ec',
          muted: '#64748b',
          ink: '#1f2937'
        }
      }
    },
  },
  plugins: [],
}

// Los colores del tema son var(--...): Tailwind no puede aplicarles opacidad (bg-gray-800/50)
// por sí solo y omitía esas clases. color-mix() mezcla la variable con transparente.
const themeColor = (name) => ({ opacityValue }) =>
  opacityValue === undefined
    ? `var(${name})`
    : `color-mix(in srgb, var(${name}) calc(${opacityValue} * 100%), transparent)`;

module.exports = {
  content: [
    "./controlpagos/templates/**/*.html",
    "./controlpagos/static/js/**/*.js",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Segoe UI Variable"', '"SF Pro Text"', "-apple-system", "BlinkMacSystemFont", '"Segoe UI"', "Roboto", "system-ui", "sans-serif"],
      },
      colors: {
        // "Blanco" y los verdes/rojos de los montos también siguen al tema: los temas apagados
        // usan hueso y tonos suaves en lugar de #fff y verde/rojo vivos.
        white: themeColor("--theme-strong"),
        emerald: { 400: themeColor("--theme-positive") },
        // Toda la familia rose (deudas, errores y eliminar) sigue al tema: rojo ladrillo apagado, no carmín.
        rose: {
          300: themeColor("--theme-negative"),
          400: themeColor("--theme-negative"),
          500: themeColor("--theme-negative"),
          // Fondos de botón con texto "blanco" del tema: siempre ≥ 4.5:1.
          600: themeColor("--theme-danger"),
          700: themeColor("--theme-danger-hover"),
        },
        gray: {
          900: themeColor("--theme-bg-900"),
          800: themeColor("--theme-bg-800"),
          700: themeColor("--theme-bg-700"),
          600: themeColor("--theme-accent"),
          500: themeColor("--theme-muted"),
          400: themeColor("--theme-text-muted"),
          300: themeColor("--theme-text"),
          200: themeColor("--theme-text"),
          100: themeColor("--theme-text"),
        },
        brand: {
          400: themeColor("--theme-accent-soft"),
          500: themeColor("--theme-accent"),
          // Fondos de botón con texto blanco: siempre ≥ 4.5:1.
          600: themeColor("--theme-action"),
          700: themeColor("--theme-action-hover"),
        },
      },
    },
  },
  plugins: [],
};

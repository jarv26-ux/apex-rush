import { defineConfig } from "vitest/config";

// Configuración de Vite: servidor de desarrollo y build de producción en /dist.
// Mantener el build simple; la optimización fina se hace en src/graphics y src/core.
export default defineConfig({
  base: "./",
  server: {
    port: 5173,
    open: false,
  },
  build: {
    outDir: "dist",
    target: "es2022",
    sourcemap: false,
    chunkSizeWarningLimit: 2000,
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});

import { defineConfig } from "vite";

export default defineConfig({
  root: ".",
  build: {
    outDir: "dist",
    sourcemap: true,
  },
  server: {
    port: 3000,
    open: false, // Required for agent browsers - prevents unwanted browser windows
    strictPort: true, // Required: fail fast if port occupied
  },
  resolve: {
    alias: {
      "@": "/src",
    },
  },
});
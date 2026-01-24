import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
  server: {
    port: 3000,
    open: false, // Required for agent browsers to prevent automatic browser opening
    strictPort: true, // Fail fast if port occupied, prevents port hunting
  },
  resolve: {
    alias: {
      '@': '/src',
    },
  },
});
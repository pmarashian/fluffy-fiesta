import { defineConfig } from 'vite';
export default defineConfig({
    // Phaser games need to serve assets
    publicDir: 'public',
    // Configure build output
    build: {
        // Target modern browsers that support ES modules
        target: 'esnext',
        // Optimize for better performance
        minify: 'terser',
    },
    // Configure dev server
    server: {
        // Enable hot reload for development
        hmr: true,
    },
});
//# sourceMappingURL=vite.config.js.map
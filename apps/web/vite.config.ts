import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:3001' },
  },
  build: {
    target: 'es2022',
    cssCodeSplit: true,
    // three.js is ~220 KB gzip but lazy-loaded; the critical path stays small.
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        // Keep three.js out of the critical path: it only loads with the 3D centrepiece.
        manualChunks: (id) => {
          if (id.includes('node_modules/three') || id.includes('@react-three')) return 'three';
          if (id.includes('node_modules/react-dom') || id.includes('node_modules/react/')) return 'react';
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
});
